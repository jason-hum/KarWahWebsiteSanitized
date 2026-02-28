import { Box, Typography } from "@mui/material";
import { getProductListWithMeta } from "@/lib/products";
import { serializeProducts } from "@/types/client-product";
import { getLocale, getTranslations } from "next-intl/server";

import PurchaseOrdersFormClient from "./PurchaseOrdersFormClient";

export default async function PurchaseOrdersPage() {
  const locale = await getLocale();
  const t = await getTranslations("client");
  const { items } = await getProductListWithMeta({ locale, pageSize: 120 });
  const products = serializeProducts(items);

  return (
    <Box sx={{ maxWidth: 1200, mx: "auto", mt: 4, px: { xs: 2, sm: 3 } }}>
      <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
        {t("purchaseOrders.title")}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {t("purchaseOrders.subtitle")}
      </Typography>
      <PurchaseOrdersFormClient products={products} />
    </Box>
  );
}
