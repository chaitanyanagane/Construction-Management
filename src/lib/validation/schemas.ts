import { z } from "zod";

const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const phoneRegex = /^(\+91[\s-]?)?[6-9]\d{9}$/;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const setupOwnerSchema = z.object({
  orgName: z.string().trim().min(3, "Business name is required"),
  gstin: z.string().trim().toUpperCase().regex(gstinRegex, "Invalid 15-character GSTIN format"),
  address: z.string().trim().min(5, "Business address is required"),
  phone: z.string().trim().min(10, "Valid contact phone is required"),
  orgEmail: z.string().trim().email("Valid business email is required"),
  ownerName: z.string().trim().min(2, "Owner name is required"),
  ownerEmail: z.string().trim().email("Valid owner email is required"),
  ownerPassword: z.string().min(10, "Owner password must be at least 10 characters"),
});

export const materialSchema = z.object({
  name: z.string().trim().min(2, "Material name is required").max(120),
  code: z.string().trim().toUpperCase().min(2, "Code is required").max(24),
  unit: z.string().trim().min(1).max(20),
  description: z.string().trim().max(300).optional(),
  defaultTaxRate: z.coerce.number().min(0).max(28),
  initialRate: z.coerce.number().positive("Initial rate must be positive"),
});

export const rateUpdateSchema = z.object({
  materialId: z.string().uuid("Invalid material ID"),
  newRate: z.coerce.number().positive("Rate must be greater than zero"),
  effectiveFrom: z.string().optional(),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Customer name is required").max(160),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().email().optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(gstinRegex, "Invalid 15-character GSTIN")
    .optional()
    .or(z.literal("")),
  billingAddress: z.string().trim().min(5, "Billing address is required"),
  shippingAddress: z.string().trim().optional().or(z.literal("")),
  stateCode: z.string().trim().length(2).default("27"),
});

export const invoiceItemInputSchema = z.object({
  materialId: z.string().uuid().optional().nullable(),
  description: z.string().trim().min(1).max(200),
  quantity: z.coerce.number().positive("Quantity must be positive"),
  unit: z.string().trim().min(1),
  rate: z.coerce.number().positive(),
  override: z.boolean().default(false),
  discount: z.coerce.number().nonnegative().default(0),
  taxRate: z.coerce.number().min(0).max(28),
});

export const createInvoiceSchema = z.object({
  tripId: z.string().uuid().optional(),
  customerId: z.string().uuid("Invalid customer ID"),
  invoiceDate: z.string().date(),
  invoiceType: z.enum(["TAX_INVOICE", "NON_GST_BILL"]),
  placeOfSupply: z.string().trim().min(2),
  status: z.enum(["DRAFT", "ISSUED"]).default("ISSUED"),
  notes: z.string().trim().max(500).optional(),
  idempotencyKey: z.string().trim().max(80).optional(),
  items: z.array(invoiceItemInputSchema).min(1, "At least one item is required"),
});

export const recordPaymentSchema = z.object({
  invoiceId: z.string().uuid("Invalid invoice ID"),
  amount: z.coerce.number().positive("Payment amount must be greater than zero"),
  method: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE"]),
  referenceNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(300).optional(),
  idempotencyKey: z.string().trim().max(80).optional(),
});

export const reversePaymentSchema = z.object({
  paymentId: z.string().uuid("Invalid payment ID"),
  reversalReason: z.string().trim().min(5, "Provide a clear audit reason (min 5 characters)").max(300),
});

export const vehicleSchema = z.object({
  registrationNumber: z.string().trim().toUpperCase().min(4, "Registration number is required").max(30),
  vehicleType: z.string().trim().min(2, "Vehicle type is required").max(80),
  ownerOrDriver: z.string().trim().min(2, "Driver/owner name is required").max(100),
});

export const dieselEntrySchema = z.object({
  vehicleId: z.string().uuid().optional().nullable(),
  date: z.string().optional(),
  litres: z.coerce.number().positive("Litres must be positive"),
  ratePerLitre: z.coerce.number().positive("Rate per litre must be positive"),
  entryType: z.enum(["FUEL_PURCHASE", "FUEL_ISSUED_VEHICLE", "FUEL_ISSUED_PLANT"]),
  odometer: z.coerce.number().int().nonnegative().optional().nullable(),
  notes: z.string().trim().max(300).optional(),
});

export const expenseSchema = z.object({
  date: z.string().optional(),
  category: z.string().trim().min(2).max(60),
  amount: z.coerce.number().positive("Amount must be positive"),
  paymentMethod: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE"]),
  reference: z.string().trim().max(100).optional(),
  notes: z.string().trim().min(2, "Description is required").max(300),
});

export const staffInviteSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  role: z.enum(["OWNER", "MANAGER", "ACCOUNTANT", "OPERATOR"]),
  temporaryPassword: z.string().min(8, "Initial password must be at least 8 characters"),
});

export const orgSettingsSchema = z.object({
  name: z.string().trim().min(2).max(160),
  logoUrl: z
    .string()
    .trim()
    .max(700_000, "Logo image exceeds maximum 500 KB encoded size")
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
      "Logo must be a valid HTTPS URL or PNG/JPEG/WEBP image",
    )
    .optional()
    .nullable(),
  address: z.string().trim().min(5).max(300),
  phone: z.string().trim().min(8).max(30),
  email: z.string().trim().email(),
  gstin: z.string().trim().toUpperCase().regex(gstinRegex, "Invalid 15-character GSTIN"),
  stateCode: z.string().trim().length(2),
  timezone: z.string().trim().min(2),
  currency: z.string().trim().length(3),
  invoicePrefix: z.string().trim().toUpperCase().min(1).max(10),
  defaultDieselRate: z.coerce.number().positive(),
});
