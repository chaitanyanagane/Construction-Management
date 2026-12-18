-- AlterTable
ALTER TABLE "dispatch_trips" ADD COLUMN     "rate" DECIMAL(10,2),
ADD COLUMN     "vehicleSource" TEXT;

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,
    "note" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stock_movements_materialId_day_idx" ON "stock_movements"("materialId", "day");

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE UNIQUE INDEX "one_opening_per_material" ON "stock_movements" ("materialId") WHERE "kind"='Opening';
ALTER TABLE "stock_movements" ADD CONSTRAINT "valid_movement" CHECK (
  ("kind"='Opening' AND "quantity">=0) OR ("kind"='Production' AND "quantity">0) OR ("kind"='Adjustment' AND "quantity"<>0)
);
