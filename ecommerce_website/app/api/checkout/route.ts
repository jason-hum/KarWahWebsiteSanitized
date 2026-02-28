import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getAuth } from "@/lib/auth/auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { TAX_RATE_BPS } from "@/lib/const";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import {
  buildOrderConfirmationEmail,
  buildOrderNotificationEmail,
} from "@/lib/emails";
import { type OrderEmailItem } from "@/lib/emails/order";
import { formatSenderAddress } from "@/lib/emails/format";

async function getErrorMessages() {
  const headerList = await headers();
  const raw =
    headerList.get("x-locale") ??
    headerList.get("x-current-locale") ??
    headerList.get("accept-language");

  const locale = raw?.split(",")[0]?.split("-")[0] || "en";
  return getTranslations({ locale, namespace: "errors" });
}

type CartItemRecord = {
  qty: number;
  unitPriceSnapshotCents: number | null;
  item_number: string;
  item_description_snap?: string | null;
  uom_snap?: string | null;
  item: {
    item_number: string;
    selling_price?: Prisma.Decimal | number | string | null;
    base_price?: Prisma.Decimal | number | string | null;
    desc_en?: string | null;
    desc_fr?: string | null;
    desc_zh?: string | null;
    tax_status?: string | null;
  } | null;
};

function snapshotUnitCents(item: CartItemRecord) {
  const raw =
    item.unitPriceSnapshotCents ??
    (item.item ? Number(item.item.selling_price ?? item.item.base_price ?? 0) * 100 : 0);
  return Math.max(0, Math.round(raw));
}

function computeSubtotal(items: CartItemRecord[]) {
  return items.reduce((acc, it) => {
    const line = snapshotUnitCents(it) * (it.qty ?? 0);
    return acc + line;
  }, 0);
}

function computeTaxableSubtotal(items: CartItemRecord[]) {
  return items.reduce((acc, it) => {
    const taxStatus = it.item?.tax_status;
    const isTaxable =
      taxStatus !== null &&
      taxStatus !== undefined &&
      String(taxStatus).trim() === "1";
    if (!isTaxable) return acc;
    const line = snapshotUnitCents(it) * (it.qty ?? 0);
    return acc + line;
  }, 0);
}

function computeTotals(items: CartItemRecord[], promoDiscountCents = 0) {
  const subtotalCents = computeSubtotal(items);
  const taxableSubtotalCents = computeTaxableSubtotal(items);
  const discountCents = Math.min(Math.max(promoDiscountCents, 0), subtotalCents);
  const discountedSubtotalCents = subtotalCents - discountCents;
  const taxableDiscountCents =
    subtotalCents > 0
      ? Math.min(taxableSubtotalCents, Math.round((taxableSubtotalCents / subtotalCents) * discountCents))
      : 0;
  const discountedTaxableSubtotalCents = Math.max(0, taxableSubtotalCents - taxableDiscountCents);
  const taxCents = Math.round((discountedTaxableSubtotalCents * TAX_RATE_BPS) / 10000);
  const totalCents = discountedSubtotalCents + taxCents;

  return {
    subtotalCents,
    discountCents,
    discountedSubtotalCents,
    taxCents,
    totalCents,
    totalAfterDiscount: totalCents,
  };
}

async function validateAndCalculatePromo(
  promoCode: string,
  items: CartItemRecord[],
  customerId: string,
  userId: string,
  priceGroupCode: string | null,
  hasPreviousOrders: boolean
) {
  const now = new Date();

  const promo = await prisma.promo.findUnique({
    where: { code: promoCode.toUpperCase() },
    include: { products: true },
  });

  if (!promo) {
    throw new Error("promo.invalid_code");
  }

  if (!promo.isActive) {
    throw new Error("promo.inactive");
  }

  if (promo.startsAt && promo.startsAt > now) {
    throw new Error("promo.not_started");
  }

  if (promo.endsAt && promo.endsAt < now) {
    throw new Error("promo.expired");
  }

  if (promo.customerId && promo.customerId !== customerId) {
    throw new Error("promo.not_eligible");
  }

  if (promo.allowedCustomerId && promo.allowedCustomerId !== customerId) {
    throw new Error("promo.not_eligible");
  }

  if (promo.allowedPriceGroupCode && promo.allowedPriceGroupCode !== priceGroupCode) {
    throw new Error("promo.not_eligible");
  }

  if (promo.firstOrderOnly && hasPreviousOrders) {
    throw new Error("promo.first_order_only");
  }

  const [totalRedemptions, userRedemptions] = await Promise.all([
    promo.maxRedemptions
      ? prisma.promoRedemption.count({ where: { promoId: promo.id } })
      : Promise.resolve(0),
    promo.maxRedemptionsPerCustomer
      ? prisma.promoRedemption.count({
          where: {
            promoId: promo.id,
            order: { userId },
          },
        })
      : Promise.resolve(0),
  ]);

  if (promo.maxRedemptions && totalRedemptions >= promo.maxRedemptions) {
    throw new Error("promo.max_redeemed");
  }

  if (promo.maxRedemptionsPerCustomer && userRedemptions >= promo.maxRedemptionsPerCustomer) {
    throw new Error("promo.max_per_customer_reached");
  }

  const cartSubtotalCents = computeSubtotal(items);

  if (promo.minSubtotalCents && cartSubtotalCents < promo.minSubtotalCents) {
    throw new Error("promo.minimum_not_met");
  }

  type PromoProductEntry = { productId: string; fixedPriceCents?: number | null };
  const promoProducts = promo.products as PromoProductEntry[] | undefined;
  const targetedProductIds = promoProducts?.map((p) => p.productId) ?? [];
  const fixedPriceMap = new Map(
    promoProducts?.map((p) => [p.productId, p.fixedPriceCents ?? null]) ?? []
  );
  if (promo.type === "FIXED_PRICE" && targetedProductIds.length === 0) {
    throw new Error("promo.fixed_price_requires_products");
  }
  const eligibleItems = targetedProductIds.length
    ? items.filter((it) => targetedProductIds.includes(it.item_number))
    : items;

  if (targetedProductIds.length && !eligibleItems.length) {
    throw new Error("promo.no_matching_products");
  }

  const eligibleSubtotalCents = computeSubtotal(eligibleItems);

  let discountCents = 0;

  if (promo.type === "PERCENT_OFF") {
    discountCents = Math.round((eligibleSubtotalCents * promo.value) / 100);
  } else if (promo.type === "FIXED_OFF") {
    discountCents = promo.value;
  } else if (promo.type === "FIXED_PRICE") {
    for (const entry of fixedPriceMap.values()) {
      if (entry === null) {
        throw new Error("promo.fixed_price_missing");
      }
    }
    discountCents = eligibleItems.reduce((acc, item) => {
      const fixedPriceCents = fixedPriceMap.get(item.item_number);
      if (fixedPriceCents === null || fixedPriceCents === undefined) {
        return acc;
      }
      const unitPriceCents = snapshotUnitCents(item);
      const lineDiscount = Math.max(0, unitPriceCents - fixedPriceCents) * (item.qty ?? 0);
      return acc + lineDiscount;
    }, 0);
  }

  if (promo.maxDiscountCents && discountCents > promo.maxDiscountCents) {
    discountCents = promo.maxDiscountCents;
  }

  return {
    promoId: promo.id,
    promoCode: promo.code,
    discountCents: Math.min(discountCents, eligibleSubtotalCents),
  };
}

export async function POST(req: Request) {
  const auth = await getAuth();
  const tErrors = await getErrorMessages();

  if (!auth || auth.role !== "BUYER") {
    return NextResponse.json({ error: tErrors("unauthorized") }, { status: 401 });
  }

  if (!auth.customerId) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }
  const customerId = auth.customerId;
  const userRecord = await prisma.user.findUnique({
    where: { id: auth.id },
    select: { email: true },
  });

  const { contactName, contactEmail, contactPhone, billingAddress, notes } = await req.json();
  const normalizedContactEmail =
    typeof contactEmail === "string" ? contactEmail.trim() || undefined : undefined;

  if (!contactName || !contactPhone) {
    return NextResponse.json({ error: tErrors("general") }, { status: 400 });
  }

  const cart = await prisma.cart.findFirst({
    where: { userId: auth.id, customerId, status: "ACTIVE" },
    include: {
      items: { include: { item: true } },
      customer: { select: { priceGroupCode: true } },
    },
  });

  if (!cart) {
    return NextResponse.json({ error: tErrors("cart_not_found") }, { status: 404 });
  }

  if (!cart.items.length) {
    return NextResponse.json({ error: tErrors("cart_empty") }, { status: 400 });
  }

  if (cart.expiresAt && cart.expiresAt < new Date()) {
    await prisma.cart.update({
      where: { id: cart.id },
      data: { status: "ABANDONED", abandonedAt: new Date() },
    });
    return NextResponse.json({ error: tErrors("cart_expired") }, { status: 400 });
  }

  const hasPreviousOrders = (await prisma.order.count({ where: { userId: auth.id } })) > 0;

  let promoResult:
    | { promoId: string; promoCode: string; discountCents: number }
    | null = null;

  const cartItems = cart.items as unknown as CartItemRecord[];

  if (cart.promoCode) {
    promoResult = await validateAndCalculatePromo(
      cart.promoCode,
      cartItems,
      customerId,
      auth.id,
      cart.customer?.priceGroupCode ?? null,
      hasPreviousOrders
    );
  }

  const discountCents = promoResult?.discountCents ?? cart.promoDiscountCents ?? 0;
  const totals = computeTotals(cartItems, discountCents);
  const currency = cart.currency || "CAD";

  const orderItems = cartItems.map((it) => ({
    orderId: "", // placeholder filled in tx
    productId: it.item_number,
    qty: it.qty,
    unitPrice: snapshotUnitCents(it),
    sku: it.item_number,
    name_en: it.item?.desc_en ?? it.item_description_snap ?? it.item_number,
    name_fr: it.item?.desc_fr ?? it.item_description_snap ?? it.item_number,
    name_zh: it.item?.desc_zh ?? it.item_description_snap ?? it.item_number,
  }));

  try {
    const created = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          customerId,
          userId: auth.id,
          status: "PENDING",
          currency,
          subtotal: totals.subtotalCents,
          tax: totals.taxCents,
          discount: totals.discountCents,
          total: totals.totalCents,
          paymentMethod: "COD",
          contactName,
          contactEmail: normalizedContactEmail,
          contactPhone,
          billingAddress,
          notes,
        },
      });

      await tx.orderItem.createMany({
        data: orderItems.map((it) => ({ ...it, orderId: order.id })),
      });

      if (promoResult) {
        await tx.promoRedemption.create({
          data: {
            promoId: promoResult.promoId,
            orderId: order.id,
            discountCents: promoResult.discountCents,
          },
        });
      }

      await tx.cart.update({
        where: { id: cart.id },
        data: {
          status: "CONVERTED",
          convertedAt: new Date(),
          orderId: order.id,
          promoCode: promoResult?.promoCode ?? cart.promoCode,
          promoDiscountCents: promoResult?.discountCents ?? discountCents,
        },
      });

      return order;
    });

    const recipientEmails = [userRecord?.email, normalizedContactEmail].filter(Boolean) as string[];
    const fromEmail = process.env.NOREPLY_EMAIL;
    const opsRecipients = parseEmailList(process.env.OPS_EMAIL);

    if (fromEmail) {
      try {
        await sendOrderEmails({
          recipients: recipientEmails,
          opsRecipients,
          fromEmail,
          orderId: created.id,
          contactName,
          contactEmail: normalizedContactEmail,
          contactPhone,
          billingAddress,
          notes,
          items: cartItems,
          totals,
          currency,
        });
      } catch (error) {
        console.error("Failed to send order emails:", error);
      }
    } else {
      console.error("checkout: NOREPLY_EMAIL not set");
    }

    return NextResponse.json({
      orderId: created.id,
      status: created.status,
      currency,
      totals,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "general";
    return NextResponse.json({ error: tErrors(message) }, { status: 400 });
  }
}

type OrderEmailOptions = {
  recipients: string[];
  opsRecipients: string[];
  fromEmail: string;
  orderId: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  billingAddress?: string | null;
  notes?: string | null;
  items: CartItemRecord[];
  totals: ReturnType<typeof computeTotals>;
  currency: string;
};

function parseEmailList(value?: string | null) {
  if (!value) return [];
  return value
    .split(/[;,]/)
    .map((email) => email.trim())
    .filter(Boolean);
}

async function sendOrderEmails(options: OrderEmailOptions) {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) {
    return;
  }

  const recipients = Array.from(new Set(options.recipients.map((email) => email.trim()).filter(Boolean)));
  const opsRecipients = Array.from(
    new Set(options.opsRecipients.map((email) => email.trim()).filter(Boolean))
  );

  if (!recipients.length && !opsRecipients.length) {
    return;
  }

  const baseUrl = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  const confirmationLink = `${baseUrl}/checkout/confirmation?order=${encodeURIComponent(
    options.orderId
  )}`;

  const emailItems: OrderEmailItem[] = options.items.map((item) => {
    const label =
      item.item?.desc_en ??
      item.item?.desc_fr ??
      item.item?.desc_zh ??
      item.item_description_snap ??
      item.item_number;
    const qty = item.qty ?? 0;
    const unitPriceCents = snapshotUnitCents(item);
    return {
      label,
      sku: item.item_number,
      qty,
      unitPriceCents,
      lineTotalCents: unitPriceCents * qty,
    };
  });

  const baseTemplate = {
    orderId: options.orderId,
    contactName: options.contactName,
    contactEmail: options.contactEmail,
    contactPhone: options.contactPhone,
    billingAddress: options.billingAddress,
    notes: options.notes,
    items: emailItems,
    totals: options.totals,
    currency: options.currency,
    confirmationLink,
  };

  const fromAddress = formatSenderAddress(options.fromEmail, "noreply");
  const resend = new Resend(resendKey);
  const sends = [];

  if (recipients.length) {
    const confirmationEmail = buildOrderConfirmationEmail(baseTemplate);
    sends.push(
        resend.emails.send({
          from: fromAddress,
        to: recipients,
        subject: confirmationEmail.subject,
        html: confirmationEmail.html,
      })
    );
  }

  if (opsRecipients.length) {
    const notificationEmail = buildOrderNotificationEmail(baseTemplate);
    const replyTo = options.contactEmail || recipients[0];
    sends.push(
        resend.emails.send({
          from: fromAddress,
        to: opsRecipients,
        subject: notificationEmail.subject,
        html: notificationEmail.html,
        ...(replyTo ? { replyTo } : {}),
      })
    );
  }

  const results = await Promise.allSettled(sends);
  for (const result of results) {
    if (result.status === "rejected") {
      console.error("order-confirmation: resend failed", result.reason);
    }
  }
}
