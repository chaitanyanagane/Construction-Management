import { PrismaClient, Role, InvoiceStatus, InvoiceType, PaymentMethod, DieselEntryType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting Stone Crusher Database Seed...");

  const email = process.env.DEFAULT_OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.DEFAULT_OWNER_PASSWORD;
  const local = ["127.0.0.1", "localhost"].includes(new URL(process.env.DATABASE_URL!).hostname);
  if (!local || process.env.DEMO_MODE !== "true" || !email || !password || password.length < 15 || Buffer.byteLength(password)>72) {
    throw new Error("Demo seed requires a local database, DEMO_MODE=true and explicit owner credentials.");
  }

  // 1. Upsert Organization
  const org = await prisma.organization.upsert({
    where: { slug: "salunkhe-crusher" },
    update: {},
    create: {
      name: "Salunkhe Stone Crusher & M-Sand Plant",
      slug: "salunkhe-crusher",
      address: "Gat No. 142/B, Industrial Zone, Pune-Satara Road, Maharashtra - 415501",
      phone: "+91 98220 12345",
      email: "contact@salunkhecrusher.com",
      gstin: "27AABCS1429K1Z5",
      stateCode: "27",
      currency: "INR",
      timezone: "Asia/Kolkata",
    },
  });
  console.log(`✓ Organization ready: ${org.name} (${org.id})`);

  // 2. Upsert Owner (Mayuresh Salunkhe)
  const passwordHash = await bcrypt.hash(password, 12);
  const ownerUser = await prisma.user.upsert({
    where: { email },
    update: { name: "Mayuresh Salunkhe" },
    create: {
      name: "Mayuresh Salunkhe",
      email,
      passwordHash,
      isActive: true,
    },
  });

  // Assign OWNER membership
  await prisma.membership.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: ownerUser.id,
      },
    },
    update: { role: Role.OWNER },
    create: {
      organizationId: org.id,
      userId: ownerUser.id,
      role: Role.OWNER,
      isActive: true,
    },
  });
  console.log(`✓ Owner ready: ${ownerUser.name} (${ownerUser.email})`);

  // 3. Upsert Materials & Active Selling Rates
  const materialsData = [
    { name: "10mm Basalt Aggregate", code: "AGG-10", unit: "Brass", rate: 2400, taxRate: 5 },
    { name: "20mm Basalt Aggregate", code: "AGG-20", unit: "Brass", rate: 2200, taxRate: 5 },
    { name: "40mm Basalt Aggregate", code: "AGG-40", unit: "Brass", rate: 1950, taxRate: 5 },
    { name: "GSB (Granular Sub Base)", code: "GSB-01", unit: "Brass", rate: 1400, taxRate: 5 },
    { name: "M-Sand (Manufactured Sand)", code: "MSAND", unit: "Brass", rate: 2800, taxRate: 5 },
    { name: "Crusher Dust", code: "DUST", unit: "Brass", rate: 1100, taxRate: 5 },
  ];

  for (const m of materialsData) {
    const mat = await prisma.material.upsert({
      where: {
        organizationId_code: {
          organizationId: org.id,
          code: m.code,
        },
      },
      update: {
        name: m.name,
        unit: m.unit,
        defaultTaxRate: m.taxRate,
      },
      create: {
        organizationId: org.id,
        name: m.name,
        code: m.code,
        unit: m.unit,
        defaultTaxRate: m.taxRate,
        isActive: true,
      },
    });

    // Check if active rate exists, else create one
    const existingRate = await prisma.materialRate.findFirst({
      where: {
        organizationId: org.id,
        materialId: mat.id,
        effectiveTo: null,
      },
    });

    if (!existingRate) {
      await prisma.materialRate.create({
        data: {
          organizationId: org.id,
          materialId: mat.id,
          rate: m.rate,
          effectiveFrom: new Date("2026-10-01T00:00:00Z"),
          createdBy: ownerUser.name,
        },
      });
    }
  }
  console.log("✓ Product catalog & rates seeded");

  // 4. Upsert Commercial Customers / Contractors
  const customersData = [
    {
      name: "Patil Road Infrastructure Ltd",
      phone: "9822011223",
      email: "patil.infra@gmail.com",
      gstin: "27AAACP9981K1Z2",
      billingAddress: "Site Office, Khandala Bypass Section, Satara",
      shippingAddress: "KM 42 Highway Flyover Pier 8-14",
    },
    {
      name: "Shinde Developers & Builders",
      phone: "9823144556",
      email: "accounts@shindedevelopers.in",
      gstin: "27AAYCS3412B1Z8",
      billingAddress: "Opp. City Mall, Karad Road, Satara",
      shippingAddress: "Emerald Heights Tower Site",
    },
    {
      name: "National Highway Project PKG-4",
      phone: "9422077889",
      email: "nhai.pkg4@infraproject.gov.in",
      gstin: "27AAACN5541P1Z9",
      billingAddress: "NHAI Project Camp, Shirwal",
      shippingAddress: "Bridge Abutment Zone 3",
    },
  ];

  for (const c of customersData) {
    const existingCust = await prisma.customer.findFirst({
      where: {
        organizationId: org.id,
        phone: c.phone,
      },
    });

    if (!existingCust) {
      await prisma.customer.create({
        data: {
          organizationId: org.id,
          name: c.name,
          phone: c.phone,
          email: c.email,
          gstin: c.gstin,
          billingAddress: c.billingAddress,
          shippingAddress: c.shippingAddress,
          stateCode: "27",
          isActive: true,
        },
      });
    }
  }
  console.log("✓ Contractor accounts seeded");

  // 5. Upsert Transport Vehicles
  const vehiclesData = [
    { registrationNumber: "MH-12-RN-8899", vehicleType: "10-Wheeler Tipper", ownerOrDriver: "Suresh Shinde" },
    { registrationNumber: "MH-14-DT-4521", vehicleType: "6-Wheeler Dumper", ownerOrDriver: "Ganesh Jadhav" },
    { registrationNumber: "CAT-LOADER-950H", vehicleType: "Heavy Wheel Loader", ownerOrDriver: "Crusher Plant Internal" },
  ];

  for (const v of vehiclesData) {
    await prisma.vehicle.upsert({
      where: {
        organizationId_registrationNumber: {
          organizationId: org.id,
          registrationNumber: v.registrationNumber,
        },
      },
      update: {},
      create: {
        organizationId: org.id,
        registrationNumber: v.registrationNumber,
        vehicleType: v.vehicleType,
        ownerOrDriver: v.ownerOrDriver,
        isActive: true,
      },
    });
  }
  console.log("✓ Fleet and loaders seeded");

  console.log("🎉 Seed finished successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
