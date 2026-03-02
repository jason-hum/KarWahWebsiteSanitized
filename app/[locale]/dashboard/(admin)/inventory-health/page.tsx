import InventoryHealthClient from "@/components/admin/InventoryHealthClient";

export default function InventoryHealthPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Inventory health</h1>
        <p className="text-muted-foreground">
          Snapshot-based stockout risk, slow movers, and top affected customers.
        </p>
      </div>
      <InventoryHealthClient />
    </div>
  );
}
