CREATE TABLE "InventoryHealthSnapshot" (
    "productId" VARCHAR(64) NOT NULL,
    "onHandQty" INTEGER NOT NULL,
    "avgDailySales" DOUBLE PRECISION NOT NULL,
    "avgDailySalesSource" TEXT NOT NULL,
    "daysRemaining" DOUBLE PRECISION,
    "stockoutAt" TIMESTAMP(3),
    "unitsSold30d" INTEGER NOT NULL,
    "unitsSold60d" INTEGER NOT NULL,
    "unitsSold90d" INTEGER NOT NULL,
    "lastSoldAt" TIMESTAMP(3),
    "deadStockFlag" BOOLEAN NOT NULL,
    "slowMoverFlag" BOOLEAN NOT NULL,
    "topCustomers90dJson" JSONB NOT NULL,
    "generatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InventoryHealthSnapshot_pkey" PRIMARY KEY ("productId")
);

ALTER TABLE "InventoryHealthSnapshot" ADD CONSTRAINT "InventoryHealthSnapshot_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("item_number") ON DELETE CASCADE ON UPDATE CASCADE;
