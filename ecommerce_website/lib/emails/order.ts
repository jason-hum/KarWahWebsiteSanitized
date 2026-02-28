import "server-only";

import { renderHtmlFooter } from "./format";

export type OrderEmailItem = {
  label: string;
  sku: string;
  qty: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type OrderEmailTotals = {
  taxCents: number;
  discountCents?: number | null;
  totalCents: number;
  totalAfterDiscount?: number | null;
};

type OrderEmailBase = {
  orderId: string;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  billingAddress?: string | null;
  notes?: string | null;
  items: OrderEmailItem[];
  totals: OrderEmailTotals;
  currency: string;
  confirmationLink: string;
};

type OrderEmailRenderOptions = OrderEmailBase & {
  headline: string;
  intro: string;
  showCta?: boolean;
};

function formatCurrency(valueCents: number, currency: string) {
  const formatter = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: currency || "CAD",
  });
  return formatter.format(valueCents / 100);
}

function formatMultiline(value?: string | null, fallback = "Not provided") {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.replace(/\r?\n/g, "<br />");
}

function renderOrderEmail(options: OrderEmailRenderOptions) {
  const currency = options.currency || "CAD";
  const itemsHtml = options.items
    .map((item) => {
      return `
        <tr>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${item.label}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.sku}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${item.qty}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(
            item.unitPriceCents,
            currency
          )}</td>
          <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">${formatCurrency(
            item.lineTotalCents,
            currency
          )}</td>
        </tr>
      `;
    })
    .join("");

  const discountCents = options.totals.discountCents ?? 0;
  const discountLine = discountCents
    ? `<tr>
        <td colspan="4" style="padding:8px;text-align:right;font-weight:600;border-top:1px solid #e5e7eb;">Discount</td>
        <td style="padding:8px;text-align:right;border-top:1px solid #e5e7eb;color:#16a34a;">-${formatCurrency(
          discountCents,
          currency
        )}</td>
      </tr>`
    : "";

  const totalAfterDiscount =
    options.totals.totalAfterDiscount ?? options.totals.totalCents ?? 0;

  const contactName = options.contactName ?? "Valued Customer";
  const contactEmail = options.contactEmail ?? "Not provided";
  const contactPhone = options.contactPhone ?? "Not provided";
  const billingAddressHtml = formatMultiline(options.billingAddress, "Not provided");
  const notesHtml = formatMultiline(options.notes, "None");

  const ctaHtml = options.showCta
    ? `
                <p style="margin:0 0 24px 0;">
                  <a href="${options.confirmationLink}" style="display:inline-block;padding:12px 20px;border-radius:6px;background-color:#111827;color:#ffffff;text-decoration:none;font-weight:600;">
                    View confirmation
                  </a>
                </p>
    `
    : "";

  return `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Order Confirmation</title>
  </head>
  <body style="margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background-color:#f5f5f5;">
    <table width="100%" align="center" cellpadding="0" cellspacing="0" style="background-color:#f5f5f5;padding:24px 0;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:640px;background-color:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 16px 0;font-size:18px;font-weight:600;">${options.headline}</p>
                <p style="margin:0 0 16px 0;">${options.intro}</p>
                ${ctaHtml}

                <h3 style="margin-bottom:12px;">Order summary</h3>
                <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
                  <thead>
                    <tr>
                      <th align="left" style="padding:8px 8px 4px 8px;font-weight:600;">Product</th>
                      <th align="center" style="padding:8px 8px 4px 8px;font-weight:600;">SKU</th>
                      <th align="center" style="padding:8px 8px 4px 8px;font-weight:600;">Qty</th>
                      <th align="right" style="padding:8px 8px 4px 8px;font-weight:600;">Unit</th>
                      <th align="right" style="padding:8px 8px 4px 8px;font-weight:600;">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${itemsHtml}
                    <tr>
                      <td colspan="3"></td>
                      <td style="padding:8px;text-align:right;font-weight:600;">Tax</td>
                      <td style="padding:8px;text-align:right;">${formatCurrency(
                        options.totals.taxCents,
                        currency
                      )}</td>
                    </tr>
                    ${discountLine}
                    <tr>
                      <td colspan="3"></td>
                      <td style="padding:8px;text-align:right;font-weight:600;">Total</td>
                      <td style="padding:8px;text-align:right;font-weight:700;">${formatCurrency(
                        totalAfterDiscount,
                        currency
                      )}</td>
                    </tr>
                  </tbody>
                </table>

                <h3 style="margin:24px 0 12px;">Contact</h3>
                <p style="margin:0 0 4px;">Name: ${contactName}</p>
                <p style="margin:0 0 4px;">Email: ${contactEmail}</p>
                <p style="margin:0 0 4px;">Phone: ${contactPhone}</p>

                <h3 style="margin:24px 0 12px;">Billing address</h3>
                <p style="margin:0 0 4px;line-height:1.5;">${billingAddressHtml}</p>

                <h3 style="margin:24px 0 12px;">Notes</h3>
                <p style="margin:0 0 4px;line-height:1.5;">${notesHtml}</p>
              </td>
            </tr>
          </table>

          ${renderHtmlFooter()}
        </td>
      </tr>
    </table>
  </body>
</html>
  `;
}

export function buildOrderConfirmationEmail(options: OrderEmailBase) {
  const contactName = options.contactName ?? "Valued Customer";
  return {
    subject: `Order Received - ${options.orderId}`,
    html: renderOrderEmail({
      ...options,
      headline: `Thanks for your order, ${contactName}.`,
      intro: `We recorded your order #${options.orderId}. We will notify you once it ships.`,
      showCta: true,
    }),
  };
}

export function buildOrderNotificationEmail(options: OrderEmailBase) {
  return {
    subject: `New order received - ${options.orderId}`,
    html: renderOrderEmail({
      ...options,
      headline: "New order received.",
      intro: `Order #${options.orderId} has been placed.`,
      showCta: true,
    }),
  };
}
