import Container from "@mui/material/Container";
import SavedProductsClient from "@/components/account/SavedProductsClient";
import SavedProductsGuestState from "@/components/account/SavedProductsGuestState";
import { getAuth } from "@/lib/auth/auth";
import { serializeProducts } from "@/types/client-product";
import { getSavedProductsForUser } from "@/lib/products";
import { getFixedPricePromoMap } from "@/lib/promotions";

export const dynamic = "force-dynamic";

export default async function SavedProductsPage() {
  const auth = await getAuth();
  
  // If not logged in, show guest empty state
  if (!auth || auth.role !== "BUYER") {
    return (
      <Container maxWidth="lg" sx={{ py: 4, px: 0 }}>
        <SavedProductsGuestState />
      </Container>
    );
  }

  const [products, promoMap] = await Promise.all([
    getSavedProductsForUser(auth.id),
    getFixedPricePromoMap(),
  ]);
  const serializedProducts = serializeProducts(products, promoMap);

  return (
    <Container maxWidth="lg" sx={{ py: 4, px: 0 }}>
      <SavedProductsClient
        initialProducts={serializedProducts}
      />
    </Container>
  );
}
