import { getAuth } from "@/lib/auth/auth";
import { redirect } from "next/navigation";
import AdminProductsClient from "@/components/admin/AdminProductsClient";

export default async function AdminProductsPage() {
  const auth = await getAuth();

  if (!auth || auth.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Product Management</h1>
        <p className="text-muted-foreground">
          View, edit, add, and delete products from your catalog
        </p>
      </div>
      <AdminProductsClient />
    </div>
  );
}
