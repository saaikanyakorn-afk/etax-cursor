import type { Express } from "express";
import { db } from "../db";
import { companies, contacts } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth } from "../route-middleware";
import { fetchRdVatBranches, fetchRdVatByTin } from "../services/rd-vat-lookup";

export type TaxIdLookupBranch = {
  branchNumber: string;
  branchLabel: string;
  name: string;
  address: string;
  source: "local" | "rd";
  contactId?: number;
  phone?: string;
  email?: string;
};

function toLegacyResult(b: TaxIdLookupBranch) {
  return {
    name: b.name,
    address: b.address,
    branch: b.branchLabel,
    branchNumber: b.branchNumber,
    source: b.source,
    contactId: b.contactId,
    phone: b.phone,
    email: b.email,
  };
}

function dedupeBranches(list: TaxIdLookupBranch[]): TaxIdLookupBranch[] {
  const map = new Map<string, TaxIdLookupBranch>();
  for (const b of list) {
    const key = `${b.branchNumber}|${b.name}|${b.address}`;
    if (!map.has(key)) map.set(key, b);
  }
  return [...map.values()].sort((a, b) => a.branchNumber.localeCompare(b.branchNumber));
}

async function handleTaxIdLookup(req: any, res: any) {
    try {
      const taxId = String(req.params.taxId || "").replace(/\D/g, "");
      if (taxId.length !== 13) {
        return res.status(400).json({ message: "เลขประจำตัวผู้เสียภาษีต้องมี 13 หลัก" });
      }

      const user = req.user as { tenantId?: number };
      const branchFilter = String(req.query.branch || "").replace(/\D/g, "");
      const discoverAll = req.query.discover === "1" || req.query.discover === "true";

      const userCompanies = user.tenantId
        ? await db.select().from(companies).where(eq(companies.tenantId, user.tenantId))
        : await db.select().from(companies);
      const companyIds = userCompanies.map((c) => c.id);

      const localBranches: TaxIdLookupBranch[] = [];
      if (companyIds.length > 0) {
        const localContacts = await db
          .select()
          .from(contacts)
          .where(
            and(
              sql`${contacts.companyId} IN (${sql.join(
                companyIds.map((id) => sql`${id}`),
                sql`, `,
              )})`,
              eq(contacts.taxId, taxId),
            ),
          );
        for (const c of localContacts) {
          const bn = String(c.branch || "")
            .replace(/\D/g, "")
            .padStart(5, "0")
            .slice(-5);
          localBranches.push({
            branchNumber: bn === "00000" || !c.branch ? "00000" : bn,
            branchLabel: c.branch || "สำนักงานใหญ่",
            name: c.name,
            address: c.address || "",
            source: "local",
            contactId: c.id,
            phone: c.phone || undefined,
            email: c.email || undefined,
          });
        }
      }

      if (branchFilter) {
        const local = localBranches.find((b) => b.branchNumber === branchFilter.padStart(5, "0").slice(-5));
        if (local) return res.json({ ...toLegacyResult(local), branches: [local] });
        const rd = await fetchRdVatByTin(taxId, branchFilter);
        if (rd) {
          const one: TaxIdLookupBranch = { ...rd, source: "rd" };
          return res.json({ ...toLegacyResult(one), branches: [one] });
        }
        return res.status(404).json({ message: "ไม่พบข้อมูลสาขานี้" });
      }

      let rdBranches: TaxIdLookupBranch[] = [];
      if (discoverAll) {
        const rows = await fetchRdVatBranches(taxId, 12);
        rdBranches = rows.map((r) => ({ ...r, source: "rd" as const }));
      } else {
        const hq = await fetchRdVatByTin(taxId, 0);
        if (hq) rdBranches = [{ ...hq, source: "rd" }];
      }

      const merged = dedupeBranches([...localBranches, ...rdBranches]);
      if (merged.length === 0) {
        return res.status(404).json({ message: "ไม่พบข้อมูลผู้เสียภาษีในระบบกรมสรรพากร" });
      }

      return res.json({
        ...toLegacyResult(merged[0]),
        branches: merged,
        branchCount: merged.length,
        multiple: merged.length > 1,
        message: merged.length > 1 ? "พบหลายสาขา กรุณาเลือกสาขาที่ต้องการ" : undefined,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "เกิดข้อผิดพลาด";
      res.status(500).json({ message });
    }
}

export function registerTaxIdLookupRoutes(app: Express) {
  app.get("/api/tax-id-lookup/:taxId", requireAuth, handleTaxIdLookup);
  /** path เดิมที่ฟอร์มเอกสารเรียกอยู่ */
  app.get("/api/dbd-lookup/:taxId", requireAuth, handleTaxIdLookup);
}
