export type ContactCodeType = "customer" | "vendor" | "both";

export type ContactCodeSettingsSlice = {
  codePrefix?: string | null;
  vendorCodePrefix?: string | null;
  bothCodePrefix?: string | null;
  codeDigits?: number | null;
};

/** คำนำหน้ารหัสตามประเภทคู่ค้า — ลูกค้า C / ผู้ขาย V / ทั้งสอง B */
export function resolveContactCodePrefix(
  settings: ContactCodeSettingsSlice | undefined | null,
  contactType: ContactCodeType,
): string {
  if (contactType === "vendor") return (settings?.vendorCodePrefix || "V").trim() || "V";
  if (contactType === "both") return (settings?.bothCodePrefix || "B").trim() || "B";
  return (settings?.codePrefix || "C").trim() || "C";
}

export function normalizeContactCodeType(raw?: string | null): ContactCodeType {
  const t = String(raw || "customer").trim().toLowerCase();
  if (t === "vendor" || t === "supplier" || t === "ผู้ขาย") return "vendor";
  if (t === "both" || t === "ลูกค้า/ผู้ขาย") return "both";
  return "customer";
}
