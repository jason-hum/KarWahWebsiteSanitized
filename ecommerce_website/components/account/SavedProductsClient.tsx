"use client";

import { useCallback, useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import ProductCard from "@/components/ui/ProductCard";
import type { ProductClient } from "@/types/client-product";
import { useTranslations } from "next-intl";

interface SavedProductsClientProps {
  initialProducts: ProductClient[];
}

export default function SavedProductsClient({
  initialProducts,
}: SavedProductsClientProps) {
  const t = useTranslations("client");
  const [products, setProducts] = useState(initialProducts);
  const [removing, setRemoving] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [isAddingAll, setIsAddingAll] = useState(false);

  const handleRemove = useCallback(
    async (productId: string) => {
      setRemoving((prev) => ({ ...prev, [productId]: true }));
      setActionError(null);
      try {
        const response = await fetch(`/api/favorites/${encodeURIComponent(productId)}`, {
          method: "DELETE",
        });
        if (!response.ok) {
          throw new Error("Unable to remove favorite.");
        }

        setProducts((prev) => prev.filter((product) => product.item_number !== productId));
      } catch {
        setActionError(t("saved.remove_error"));
      } finally {
        setRemoving((prev) => {
          const next = { ...prev };
          delete next[productId];
          return next;
        });
      }
    },
    [t]
  );

  const handleAddAllToCart = useCallback(async () => {
    if (products.length === 0) return;
    setIsAddingAll(true);
    setActionError(null);
    try {
      for (const product of products) {
        const response = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item_number: product.item_number, qty: 1 }),
        });
        if (!response.ok) {
          throw new Error("Cart update failed");
        }
      }
      window.alert(t("saved.add_all_success"));
    } catch {
      setActionError(t("saved.add_all_error"));
    } finally {
      setIsAddingAll(false);
    }
  }, [products, t]);

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
          flexWrap: "wrap",
          mb: 2,
        }}
      >
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          {t("saved.title")}
        </Typography>
        {products.length > 0 && (
          <Button
            variant="outlined"
            size="small"
            onClick={handleAddAllToCart}
            disabled={isAddingAll}
          >
            {t("saved.add_all")}
          </Button>
        )}
      </Box>

      {actionError && (
        <Typography color="error" sx={{ mb: 2 }}>
          {actionError}
        </Typography>
      )}

      {products.length === 0 ? (
        <Box sx={{ textAlign: "center", py: 6 }}>
          <Typography variant="body1" sx={{ fontWeight: 600 }}>
            {t("saved.empty")}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t("saved.empty_subtitle")}
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={2}>
          {products.map((product) => (
            <Grid key={product.item_number} size={{ xs: 12, md: 6 }}>
              <ProductCard
                product={product}
                isAuth
                isSaved
                isSaving={Boolean(removing[product.item_number])}
                showSavedButton
                savedButtonVariant="remove"
                savedRemoveLabel={t("saved.remove")}
                showAddToCart
                addToCartLabel={t("saved.add_to_cart")}
                selectOptionsLabel={t("saved.select_options")}
                addedLabel={t("saved.added")}
                addErrorLabel={t("saved.add_error")}
                onSavedToggle={() => handleRemove(product.item_number)}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
}
