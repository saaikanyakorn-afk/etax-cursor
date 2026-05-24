import { DEFAULT_FORMULAS, type DefaultFormulaTemplate } from "./accounting-formulas";

/** ประเภทธุรกิจของบริษัทที่รองรับ */
export function normalizeCompanyBusinessType(raw: string | null | undefined): string {
  const v = (raw || "mixed").trim();
  const allowed = [
    "accounting",
    "accounting_firm",
    "service",
    "trading",
    "ecommerce",
    "restaurant",
    "mixed",
  ];
  if (allowed.includes(v)) return v;
  if (v === "online_shop") return "ecommerce";
  return "mixed";
}

export function isRestaurantFormulaBizType(biz: string): boolean {
  return biz === "restaurant" || biz.startsWith("restaurant_");
}

const CORE_FORMULA_BUSINESS_TYPES = new Set([
  "service",
  "trading",
  "ecommerce",
  "mixed",
  "accounting",
  "restaurant",
]);

/** สูตรแพลตฟอร์ม/ล้างค่าใช้จ่ายล่วงหน้า (ไม่ใช่ประเภทหลักของบริษัท) */
export function isPlatformFormulaBizType(biz: string): boolean {
  if (CORE_FORMULA_BUSINESS_TYPES.has(biz)) return false;
  if (isRestaurantFormulaBizType(biz)) return false;
  return DEFAULT_FORMULAS.some((f) => f.businessType === biz);
}

export function formulaTemplateKey(documentType: string, businessType: string): string {
  return `${documentType}|${businessType}`;
}

/** ประเภท businessType ของสูตรที่ควร seed / แสดงสำหรับบริษัทนี้ */
export function getFormulaBusinessTypesForCompany(companyBusinessType: string): Set<string> {
  const bt = normalizeCompanyBusinessType(companyBusinessType);
  const result = new Set<string>();

  if (bt === "accounting" || bt === "accounting_firm") {
    result.add("accounting");
    return result;
  }

  if (bt === "restaurant") {
    for (const f of DEFAULT_FORMULAS) {
      if (isRestaurantFormulaBizType(f.businessType)) result.add(f.businessType);
    }
    return result;
  }

  if (bt === "ecommerce") {
    for (const f of DEFAULT_FORMULAS) {
      if (f.businessType === "ecommerce" || isPlatformFormulaBizType(f.businessType)) {
        if (!isRestaurantFormulaBizType(f.businessType)) result.add(f.businessType);
      }
    }
    return result;
  }

  if (CORE_FORMULA_BUSINESS_TYPES.has(bt)) {
    result.add(bt);
    return result;
  }

  result.add("mixed");
  return result;
}

export function getDefaultFormulasForCompany(companyBusinessType: string): DefaultFormulaTemplate[] {
  const allowed = getFormulaBusinessTypesForCompany(companyBusinessType);
  return DEFAULT_FORMULAS.filter((f) => allowed.has(f.businessType));
}

export function isFormulaRelevantToCompany(
  formulaBusinessType: string,
  companyBusinessType: string,
): boolean {
  return getFormulaBusinessTypesForCompany(companyBusinessType).has(formulaBusinessType);
}

/** ใช้ค้นหาสูตรใน DB ตอนบันทึกอัตโนมัติ (ลองตามลำดับ) */
export function getFormulaLookupBusinessTypes(
  companyBusinessType: string,
  overrideBusinessType?: string | null,
): string[] {
  if (overrideBusinessType) return [overrideBusinessType];

  const bt = normalizeCompanyBusinessType(companyBusinessType);

  if (bt === "accounting" || bt === "accounting_firm") {
    return ["accounting", "service"];
  }
  if (bt === "restaurant") {
    return ["restaurant", "restaurant_dinein", "restaurant_takeaway", "mixed"];
  }
  if (bt === "ecommerce") {
    return ["ecommerce", "mixed"];
  }
  return [bt];
}

/** ประเภทหลักสำหรับ UI / สร้างสูตรใหม่ */
export function getPrimaryFormulaBusinessType(companyBusinessType: string): string {
  const bt = normalizeCompanyBusinessType(companyBusinessType);
  if (bt === "accounting" || bt === "accounting_firm") return "accounting";
  return bt;
}

export function countExpectedFormulasForCompany(companyBusinessType: string): number {
  return getDefaultFormulasForCompany(companyBusinessType).length;
}
