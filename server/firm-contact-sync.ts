import { db } from "./db";
import { storage } from "./storage";
import { eq, and, ilike } from "drizzle-orm";
import { companies, contacts, firmClients, tenants, accounts, type Contact, type FirmClient } from "@shared/schema";
import { getChartOfAccounts } from "@shared/chart-of-accounts";

export function isCustomerLikeContactType(type: string | null | undefined): boolean {
  return !type || type === "customer" || type === "both";
}

export async function getPrimaryCompanyId(tenantId: number): Promise<number | null> {
  const [row] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(and(eq(companies.tenantId, tenantId), eq(companies.isPrimary, true)))
    .limit(1);
  return row?.id ?? null;
}

export async function isAccountingFirmTenant(tenantId: number): Promise<boolean> {
  const [tenant] = await db.select({ tenantType: tenants.tenantType }).from(tenants).where(eq(tenants.id, tenantId)).limit(1);
  return tenant?.tenantType === "accounting_firm";
}

/** คู่ค้าลูกค้าที่บริษัทหลักของสำนักงานบัญชี */
export async function findFirmClientForCustomerContact(
  tenantId: number,
  name: string,
  taxId?: string | null,
): Promise<FirmClient | null> {
  if (taxId?.trim()) {
    const [byTax] = await db
      .select({ fc: firmClients })
      .from(firmClients)
      .innerJoin(companies, eq(firmClients.companyId, companies.id))
      .where(and(eq(companies.tenantId, tenantId), eq(firmClients.taxId, taxId.trim())))
      .limit(1);
    if (byTax?.fc) return byTax.fc;
  }
  const trimmed = name.trim();
  if (!trimmed) return null;
  const [byName] = await db
    .select({ fc: firmClients })
    .from(firmClients)
    .innerJoin(companies, eq(firmClients.companyId, companies.id))
    .where(and(eq(companies.tenantId, tenantId), ilike(firmClients.name, trimmed)))
    .limit(1);
  return byName?.fc ?? null;
}

const CONTACT_TO_FC_FIELDS = [
  "name",
  "nameEn",
  "nameZh",
  "taxId",
  "branch",
  "address",
  "addressEn",
  "addressZh",
  "phone",
  "email",
  "contactPerson",
] as const;

export function pickContactToFirmClientFields(source: Partial<Contact>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of CONTACT_TO_FC_FIELDS) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

export function pickFirmClientToContactFields(source: Partial<FirmClient>): Record<string, unknown> {
  return pickContactToFirmClientFields(source as Partial<Contact>);
}

export async function syncFirmClientToContact(contactId: number, patch: Record<string, unknown>): Promise<void> {
  const fields = pickFirmClientToContactFields(patch as Partial<FirmClient>);
  if (Object.keys(fields).length === 0) return;
  await db.update(contacts).set(fields).where(eq(contacts.id, contactId));
}

export async function syncContactToFirmClient(firmClientId: number, patch: Record<string, unknown>): Promise<void> {
  const fields = pickContactToFirmClientFields(patch as Partial<Contact>);
  if (Object.keys(fields).length === 0) return;
  await db.update(firmClients).set(fields).where(eq(firmClients.id, firmClientId));
  const name = patch.name as string | undefined;
  if (name) {
    const [fc] = await db.select({ companyId: firmClients.companyId }).from(firmClients).where(eq(firmClients.id, firmClientId)).limit(1);
    if (fc?.companyId) {
      await db.update(companies).set({ name }).where(eq(companies.id, fc.companyId));
    }
  }
}

/** สร้างหรือผูก firm client จาก contact ที่บริษัทหลัก */
export async function ensureFirmClientFromContact(
  tenantId: number,
  contact: Contact,
  userId?: number,
): Promise<{ firmClient: FirmClient; created: boolean; linked: boolean } | null> {
  if (!isCustomerLikeContactType(contact.type)) return null;
  if (!(await isAccountingFirmTenant(tenantId))) return null;

  const primaryId = await getPrimaryCompanyId(tenantId);
  if (!primaryId || contact.companyId !== primaryId) return null;

  const contactName = (contact.name || contact.companyName || "").trim();
  if (!contactName) return null;

  let existing = await findFirmClientForCustomerContact(tenantId, contactName, contact.taxId);
  if (existing) {
    let linked = false;
    if (!existing.contactId) {
      await db.update(firmClients).set({ contactId: contact.id }).where(eq(firmClients.id, existing.id));
      linked = true;
      existing = { ...existing, contactId: contact.id };
    }
    await syncContactToFirmClient(existing.id, contact);
    return { firmClient: existing, created: false, linked };
  }

  const template = "standard";
  const businessType = "mixed";
  const [newCompany] = await db
    .insert(companies)
    .values({
      name: contactName,
      nameEn: contact.nameEn || null,
      nameZh: contact.nameZh || null,
      taxId: contact.taxId || null,
      address: contact.address || null,
      addressEn: contact.addressEn || null,
      addressZh: contact.addressZh || null,
      phone: contact.phone || null,
      active: true,
      businessType,
      tenantId,
    })
    .returning();

  const [fc] = await db
    .insert(firmClients)
    .values({
      companyId: newCompany.id,
      name: contactName,
      nameEn: contact.nameEn || null,
      nameZh: contact.nameZh || null,
      taxId: contact.taxId || null,
      branch: contact.branch || "สำนักงานใหญ่",
      address: contact.address || null,
      addressEn: contact.addressEn || null,
      addressZh: contact.addressZh || null,
      phone: contact.phone || null,
      email: contact.email || null,
      contactPerson: contact.contactPerson || null,
      contactId: contact.id,
      status: "active",
    })
    .returning();

  const templateAccounts = getChartOfAccounts(template);
  if (templateAccounts.length > 0) {
    await db.insert(accounts).values(
      templateAccounts.map((acc) => ({
        companyId: newCompany.id,
        code: acc.code,
        name: acc.name,
        nameTh: acc.nameTh,
        nameZh: acc.nameZh,
        type: acc.type,
        parentCode: acc.parentCode,
        isHeader: acc.isHeader,
      })),
    );
  }
  await storage.seedDefaultFormulas(newCompany.id, businessType);

  const { syncFirmClientToTenantBoards } = await import("./firm-board-sync");
  await syncFirmClientToTenantBoards({
    tenantId,
    firmClientId: fc.id,
    name: contactName,
    taxId: contact.taxId,
    assignedTo: fc.assignedTo,
    createdByUserId: userId,
  });

  return { firmClient: fc, created: true, linked: false };
}

/** สร้างหรือผูก contact ที่บริษัทหลักเมื่อสร้าง firm client */
export async function ensureContactForFirmClient(
  tenantId: number,
  data: {
    name: string;
    nameEn?: string | null;
    nameZh?: string | null;
    taxId?: string | null;
    branch?: string | null;
    address?: string | null;
    addressEn?: string | null;
    addressZh?: string | null;
    phone?: string | null;
    email?: string | null;
    contactPerson?: string | null;
  },
  tx?: typeof db,
): Promise<number | null> {
  const runner = tx ?? db;
  const [firmCompany] = await runner
    .select({ id: companies.id })
    .from(companies)
    .where(and(eq(companies.tenantId, tenantId), eq(companies.isPrimary, true)))
    .limit(1);
  if (!firmCompany) return null;

  let existingContact: Contact | null = null;
  if (data.taxId?.trim()) {
    const [byTax] = await runner
      .select()
      .from(contacts)
      .where(
        and(eq(contacts.companyId, firmCompany.id), eq(contacts.taxId, data.taxId.trim()), eq(contacts.active, true)),
      )
      .limit(1);
    existingContact = byTax ?? null;
  }
  if (!existingContact) {
    const [byName] = await runner
      .select()
      .from(contacts)
      .where(
        and(eq(contacts.companyId, firmCompany.id), ilike(contacts.name, data.name), eq(contacts.active, true)),
      )
      .limit(1);
    existingContact = byName ?? null;
  }
  if (existingContact) {
    await runner
      .update(contacts)
      .set(pickContactToFirmClientFields(data as Partial<Contact>))
      .where(eq(contacts.id, existingContact.id));
    return existingContact.id;
  }

  const contactCode = await storage.getNextContactCode(firmCompany.id, "customer");
  const [contact] = await runner
    .insert(contacts)
    .values({
      companyId: firmCompany.id,
      code: contactCode,
      name: data.name,
      nameEn: data.nameEn || null,
      nameZh: data.nameZh || null,
      type: "customer",
      taxId: data.taxId || null,
      branch: data.branch || "สำนักงานใหญ่",
      address: data.address || null,
      addressEn: data.addressEn || null,
      addressZh: data.addressZh || null,
      phone: data.phone || null,
      email: data.email || null,
      contactPerson: data.contactPerson || null,
      active: true,
    })
    .returning();
  return contact.id;
}

export async function findFirmClientByContactId(contactId: number): Promise<FirmClient | null> {
  const [fc] = await db.select().from(firmClients).where(eq(firmClients.contactId, contactId)).limit(1);
  return fc ?? null;
}
