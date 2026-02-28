import Container from "@mui/material/Container";
import OrdersGuestState from "@/components/orders/OrdersGuestState";
import OrdersClient from "@/components/orders/OrdersClient";
import { getAuth } from "@/lib/auth/auth";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const auth = await getAuth();

  // If not logged in, show guest empty state (fast server render)
  if (!auth || auth.role !== "BUYER") {
    return (
      <Container maxWidth="lg" sx={{ py: 4, px: 0 }}>
        <OrdersGuestState />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4, px: 0 }}>
      <OrdersClient />
    </Container>
  );
}
