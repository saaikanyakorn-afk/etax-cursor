/**
 * Tenant pack checks for accounting ledger (GL) features.
 */
import { storage } from "./storage";
import { getEnabledModulesForTenant } from "./route-middleware";
import { tenantHasAccountingLedger } from "@shared/module-catalog";

/** null tenant / no plan restriction = ledger allowed (local dev, legacy) */
export async function isAccountingLedgerAllowedForTenant(tenantId: number | null | undefined): Promise<boolean> {
  if (!tenantId) return true;
  const modules = await getEnabledModulesForTenant(tenantId);
  return tenantHasAccountingLedger(modules);
}

export async function isAccountingLedgerAllowedForCompany(companyId: number): Promise<boolean> {
  const company = await storage.getCompany(companyId);
  if (!company) return false;
  return isAccountingLedgerAllowedForTenant(company.tenantId ?? null);
}

export const ACCOUNTING_LEDGER_DENIED_MESSAGE =
  "แพ็กเกจของคุณไม่รวมโมดูลบัญชี — ไม่สามารถลงสมุดรายวันได้ กรุณาอัปเกรดแพ็กบัญชี";
