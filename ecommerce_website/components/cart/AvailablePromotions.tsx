"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  Stack,
  Button,
  Collapse,
  Alert,
} from "@mui/material";
import {
  LocalOffer,
  ExpandMore,
  ExpandLess,
  InfoOutlined,
  Percent,
  AttachMoney,
} from "@mui/icons-material";
import { useTranslations } from "next-intl";

type PromoProduct = {
  item_number: string;
  fixedPriceCents?: number | null;
};

type Promotion = {
  id: string;
  code: string;
  type: "PERCENT_OFF" | "FIXED_OFF" | "FIXED_PRICE";
  value: number;
  notes?: string | null;
  endsAt?: string | null;
  minSubtotalCents?: number | null;
  maxDiscountCents?: number | null;
  firstOrderOnly?: boolean;
  hasProductRestrictions: boolean;
  products: PromoProduct[];
};

type AvailablePromotionsProps = {
  cartItemNumbers: string[];
  subtotalCents: number;
  appliedPromo: string | null;
  onApplyPromo: (code: string) => void;
};

export default function AvailablePromotions({
  cartItemNumbers,
  subtotalCents,
  appliedPromo,
  onApplyPromo,
}: AvailablePromotionsProps) {
  const t = useTranslations("cart");
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    async function fetchPromotions() {
      try {
        const res = await fetch("/api/promotions");
        if (!res.ok) throw new Error("Failed to fetch");
        const data = await res.json();
        setPromotions(data.promotions || []);
      } catch (error) {
        console.error("Failed to fetch promotions:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPromotions();
  }, []);

  // Filter promotions that are applicable to current cart
  const applicablePromotions = promotions.filter((promo) => {
    // Skip if already applied
    if (promo.code === appliedPromo) return false;

    // Order-wide promos are always applicable (subject to min subtotal)
    if (!promo.hasProductRestrictions) {
      // Check min subtotal if specified
      if (promo.minSubtotalCents && subtotalCents < promo.minSubtotalCents) {
        return false;
      }
      return true;
    }

    // Product-specific promos: check if cart has any eligible products
    const eligibleProductIds = promo.products.map((p) => p.item_number);
    const hasEligibleProduct = cartItemNumbers.some((itemNumber) =>
      eligibleProductIds.includes(itemNumber)
    );

    return hasEligibleProduct;
  });

  // Calculate potential savings for each promo
  const getPromoSavings = (promo: Promotion): number | null => {
    if (promo.type === "PERCENT_OFF") {
      const percentOff = promo.value / 100;
      const savingsCents = Math.round(subtotalCents * percentOff);
      return Math.min(
        savingsCents,
        promo.maxDiscountCents || Number.MAX_SAFE_INTEGER
      );
    }

    if (promo.type === "FIXED_OFF") {
      return Math.min(promo.value, subtotalCents);
    }

    if (promo.type === "FIXED_PRICE") {
      // Can't accurately calculate without cart quantities, just show it as available
      return null;
    }

    return null;
  };

  const formatSavings = (cents: number | null): string => {
    if (cents === null) return "";
    return new Intl.NumberFormat("en-CA", {
      style: "currency",
      currency: "CAD",
    }).format(cents / 100);
  };

  const formatDiscount = (promo: Promotion): string => {
    if (promo.type === "PERCENT_OFF") {
      return `${promo.value}%`;
    }
    if (promo.type === "FIXED_OFF") {
      return formatSavings(promo.value);
    }
    if (promo.type === "FIXED_PRICE") {
      return t("available_promos.fixed_price");
    }
    return "";
  };

  if (loading || applicablePromotions.length === 0) {
    return null;
  }

  return (
    <Card variant="outlined">
      <CardContent sx={{ p: 2 }}>
        <Box
          onClick={() => setExpanded(!expanded)}
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            cursor: "pointer",
            "&:hover": {
              "& .expand-icon": {
                color: "primary.main",
              },
            },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <LocalOffer fontSize="small" color="success" />
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {t("available_promos.title", {
                count: applicablePromotions.length,
              })}
            </Typography>
            <Chip
              size="small"
              label={applicablePromotions.length}
              sx={{
                height: 20,
                bgcolor: "success.light",
                color: "success.dark",
                fontWeight: 700,
              }}
            />
          </Box>
          {expanded ? (
            <ExpandLess className="expand-icon" />
          ) : (
            <ExpandMore className="expand-icon" />
          )}
        </Box>

        <Collapse in={expanded}>
          <Box sx={{ mt: 2 }}>
            <Stack spacing={1.5}>
              {applicablePromotions.map((promo) => {
                const savings = getPromoSavings(promo);
                const meetsMinimum = !promo.minSubtotalCents || subtotalCents >= promo.minSubtotalCents;

                return (
                  <Box
                    key={promo.id}
                    sx={{
                      p: 2,
                      border: "1px solid",
                      borderColor: "divider",
                      borderRadius: 2,
                      bgcolor: "background.paper",
                      transition: "all 0.2s",
                      "&:hover": {
                        borderColor: "success.main",
                        bgcolor: "success.50",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "start",
                        gap: 2,
                        flexWrap: "wrap",
                      }}
                    >
                      <Box sx={{ flex: 1, minWidth: 200 }}>
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            mb: 0.5,
                          }}
                        >
                          <Typography
                            variant="body1"
                            sx={{
                              fontFamily: "monospace",
                              fontWeight: 700,
                              color: "primary.main",
                            }}
                          >
                            {promo.code}
                          </Typography>
                          <Chip
                            size="small"
                            icon={
                              promo.type === "PERCENT_OFF" ? (
                                <Percent sx={{ fontSize: 12 }} />
                              ) : (
                                <AttachMoney sx={{ fontSize: 12 }} />
                              )
                            }
                            label={formatDiscount(promo)}
                            sx={{
                              height: 20,
                              bgcolor: "success.main",
                              color: "white",
                              fontWeight: 600,
                              fontSize: 11,
                              "& .MuiChip-icon": {
                                color: "white",
                              },
                            }}
                          />
                        </Box>

                        {promo.notes && (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: "block", mb: 1 }}
                          >
                            {promo.notes}
                          </Typography>
                        )}

                        {savings !== null && (
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              color: "success.dark",
                            }}
                          >
                            {t("available_promos.save", {
                              amount: formatSavings(savings),
                            })}
                          </Typography>
                        )}

                        {!meetsMinimum && promo.minSubtotalCents && (
                          <Alert
                            severity="info"
                            icon={<InfoOutlined />}
                            sx={{ mt: 1, py: 0.5 }}
                          >
                            <Typography variant="caption">
                              {t("available_promos.min_not_met", {
                                amount: formatSavings(promo.minSubtotalCents),
                              })}
                            </Typography>
                          </Alert>
                        )}
                      </Box>

                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => onApplyPromo(promo.code)}
                        disabled={!meetsMinimum}
                        sx={{
                          minWidth: 80,
                          textTransform: "none",
                        }}
                      >
                        {t("available_promos.apply")}
                      </Button>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          </Box>
        </Collapse>
      </CardContent>
    </Card>
  );
}
