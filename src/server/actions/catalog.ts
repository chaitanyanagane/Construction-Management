"use server";
import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db/client";
import { catalog, catalogKey } from "@/lib/catalog";
import { effectiveAt } from "@/lib/formatting/rates";
import { reviseRate } from "../services/rateService";
import { ServiceError } from "../services/types";
import { handleActionError } from "./actionResult";
import { revalidatePath } from "next/cache";

/** Apply the approved price sheet atomically without re-enabling removed products. */
export async function importCatalog() {
  try {
    const session = await requirePermission("materials:create");
    if (session.role !== "OWNER") return "Owner access required.";
    const { organizationId, id: userId } = session;
    await prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const rows = await tx.material.findMany({
          where: { organizationId },
          include: { rates: { where: effectiveAt(now) } },
        });
        const matched = new Set<string>();
        for (const [code, name, rate] of catalog) {
          const keys = [catalogKey(name), catalogKey(code)];
          const matches = rows.filter(
            (m) => keys.includes(catalogKey(m.name)) || keys.includes(catalogKey(m.code)),
          );
          const m = matches[0];
          if (matches.length > 1 || (m && matched.has(m.id)))
            throw new ServiceError("CONFLICT", "Resolve duplicate catalog entries for " + name + " first.");
          if (m) matched.add(m.id);
          if (m && !m.isActive) continue;
          if (m && m.unit.toLowerCase() !== "brass")
            throw new ServiceError("CONFLICT", "Check unit for " + name + ". Prices are per Brass.");
          const product =
            m ?? (await tx.material.create({ data: { organizationId, code, name, unit: "Brass" } }));
          if (rate && Number(m?.rates[0]?.rate) !== rate)
            await reviseRate(
              tx,
              { organizationId, userId, role: session.role },
              { materialId: product.id, rate, effectiveFrom: now },
            );
        }
        await tx.auditLog.create({
          data: {
            organizationId,
            userId,
            action: "CATALOG_IMPORTED",
            entityType: "Organization",
            entityId: organizationId,
          },
        });
      },
      { isolationLevel: "Serializable", timeout: 30000 },
    );
    for (const path of ["/materials", "/rates", "/production", "/dashboard"]) revalidatePath(path);
    return "";
  } catch (e) {
    const result = handleActionError(e);
    return result.ok ? "" : result.error;
  }
}
