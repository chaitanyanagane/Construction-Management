-- CreateTable
CREATE TABLE "daily_counts" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "measured" DECIMAL(14,2) NOT NULL,
    "opening" DECIMAL(14,2),
    "notes" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_counts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contract_prices" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "rate" DECIMAL(10,2),
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "contract_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispatch_trips" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "invoiceId" TEXT,
    "number" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "driver" TEXT NOT NULL,
    "registration" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "materialName" TEXT NOT NULL,
    "quantity" DECIMAL(12,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Dispatched',
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "dispatch_trips_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "daily_counts_organizationId_kind_day_createdAt_idx" ON "daily_counts"("organizationId", "kind", "day", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "contract_prices_organizationId_customerId_materialId_day_key" ON "contract_prices"("organizationId", "customerId", "materialId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_trips_invoiceId_key" ON "dispatch_trips"("invoiceId");

-- CreateIndex
CREATE INDEX "dispatch_trips_organizationId_day_idx" ON "dispatch_trips"("organizationId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "dispatch_trips_organizationId_number_key" ON "dispatch_trips"("organizationId", "number");

-- AddForeignKey
ALTER TABLE "daily_counts" ADD CONSTRAINT "daily_counts_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_prices" ADD CONSTRAINT "contract_prices_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_prices" ADD CONSTRAINT "contract_prices_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_prices" ADD CONSTRAINT "contract_prices_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_trips" ADD CONSTRAINT "dispatch_trips_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_trips" ADD CONSTRAINT "dispatch_trips_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_trips" ADD CONSTRAINT "dispatch_trips_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_trips" ADD CONSTRAINT "dispatch_trips_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "vehicles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_trips" ADD CONSTRAINT "dispatch_trips_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "invoices"("id") ON DELETE SET NULL ON UPDATE CASCADE;

