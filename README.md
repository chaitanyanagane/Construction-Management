# Stone Crusher Management System (Production-Ready)

A full-stack, enterprise-grade Stone Crusher & M-Sand Plant Management ERP built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, and **PostgreSQL (Prisma ORM)**.

---

## 🏗️ Architecture & Modules

### 1. Operations & Dispatch Billing
- **Dynamic GST / Non-GST Tax Invoices:** Auto-calculates intra-state CGST (50%) + SGST (50%) and inter-state IGST (100%), with rupee round-off.
- **Snapshot Invariance:** When an invoice is issued, rates, units, and tax details are permanently snapshotted in `InvoiceItem`. Later material rate changes never alter historical invoices.
- **Official PDF Generation:** Instant vector-crisp A4 tax invoices with business header, customer GSTIN, and tax breakdowns via `jspdf` & `jspdf-autotable`.

### 2. Products & Rate Management
- **Catalog Management:** 10mm, 20mm, 40mm, GSB (Granular Sub Base), M-Sand, and Crusher Dust with units of measure (Brass, MT, CFT).
- **Authorized Rate Revisions:** Audited rate changes with non-overlapping effective dates.

### 3. Diesel Inventory & Equipment Accounting
- **No Double-Counting:** Strictly separates bulk tanker stock (`FUEL_PURCHASE`), vehicle dispatch tippers (`FUEL_ISSUED_VEHICLE`), and plant machinery/generators (`FUEL_ISSUED_PLANT`).
- **Reports:** Real-time Daily Diesel and 30-Day Monthly Diesel equipment consumption registers.

### 4. Payments, Ledgers & Reversals
- **Multi-channel Receipts:** Cash counter, UPI, NEFT/RTGS, and Cheques.
- **Audited Reversals:** Accidental or bounced receipts can be reversed with a mandatory reason, keeping full audit logs.

### 5. Multi-Tenant Role-Based Access Control (RBAC)
- **Roles:** `OWNER`, `MANAGER`, `ACCOUNTANT`, `OPERATOR`.
- Centralized permission evaluation checked server-side for every operation.

### 6. WhatsApp Integration
- Click-to-chat sharing (`https://wa.me/`) with phone number sanitization (Indian 10-digit / +91 validation) for invoices, rate cards, and payment reminders with preview before dispatch.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js >= 20.x
- npm >= 10.x
- PostgreSQL instance (Local or hosted like Supabase / Neon / AWS RDS)

### 2. Environment Setup
Copy the template environment file:
```bash
cp .env.example .env
```
Set `DATABASE_URL` and `DATABASE_URL_UNPOOLED` for the same PostgreSQL database. Generate a separate random `AUTH_SECRET` for each deployment with `openssl rand -hex 32`. Keep it out of version control.

### 3. Database migration and staff access

Run `npx prisma generate` and review `npx prisma migrate status`. On a new database apply the reviewed migrations with `npx prisma migrate deploy`. This command applies **all** pending migrations. For an existing installation check the pending list before deploying. Keep an empty installation private until the owner completes setup.

- The account security migration adds a separate table for link digests, expiry and verified addresses. Restart the server after regenerating Prisma. Existing sessions issued before this release require a fresh sign-in.
- Set `NEXT_PUBLIC_APP_URL` to the trusted HTTPS origin before building. Configure `RESEND_API_KEY` and `AUTH_EMAIL_FROM` using a verified sender. Disable email link rewriting and test delivery to a controlled inbox before inviting users. Never log or share recovery URLs.
- Use **User menu → Account security** to change a password or verify an email. Verification is optional for existing staff. Reset links last 30 minutes and verification links last 60 minutes. Only the latest link of each type works. Changing a password invalidates previous links and sessions.
- When troubleshooting, use the incident reference in server logs. Rate limits are per server process. Use a shared limiter before scaling to multiple instances.
- Keep `DEMO_MODE=false` for real staff. For disposable local data use a separate checkout, database, origin, signing secret and explicitly set `DEMO_MODE=true`, `DEFAULT_OWNER_EMAIL` and `DEFAULT_OWNER_PASSWORD` before running `npm run db:seed`. Never seed the staff database. Port numbers alone do not isolate cookies.

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Testing & Verification

Run the comprehensive automated test suite (Tax Engine, RBAC permissions, formatting, WhatsApp URLs):
```bash
npm run test
```

Run TypeScript compilation check:
```bash
npm run typecheck
```

Build production bundle:
```bash
npm run build
```

---

## 💾 Database Backup & Disaster Recovery

### Backup Database
```bash
pg_dump -U postgres -d stone_crusher_db -F c -b -v -f stone_crusher_backup.dump
```

### Restore Database
```bash
pg_restore -U postgres -d stone_crusher_db -v -c stone_crusher_backup.dump
```

## Plant rollout and daily use

1. Back up the target database. Deploy the stock and challan migration with the application using the existing Vercel build. Existing trips keep their registrations and have no quoted rate or vehicle source until new trips are entered.
2. As owner, open **Materials → Salunkhe price list**. Check the prices per Brass before choosing **Apply price list**. Applying again revises matching active rates to the displayed prices. Disabled products remain disabled. Add prices for Plaster Sand and 20 mm VSI with **Edit** when agreed.
3. Open **Production & stock**. Opening stock means the quantity before all activity recorded in the ERP. If historical invoices already exist and only today's physical count is known, record an adjustment equal to the physical count minus the displayed balance. For example, if the screen shows −3 Brass and the yard contains 17 Brass, enter +20 Brass and note the count. Do this once per material. Record new manufacturing as Production.
4. Choose a registered vehicle and its source on each trip. Enter a quoted unit rate or leave it blank to use the billing rate. Use **Bill this delivery** to link the invoice. Creating an unrelated invoice for the same trip counts two separate outflows.
5. Remaining stock includes unbilled loads that have left the yard. Cancellation of a bill does not return a delivered load to stock. Record confirmed physical returns as adjustments with a reason. Investigate negative balances.
6. **Reports** filters sales and expenses by the selected calendar day, month or year. Customer balances are current for invoices dated in that period. Use **Disabled** in Materials or **Show removed vehicles** in Vehicles to restore records.
