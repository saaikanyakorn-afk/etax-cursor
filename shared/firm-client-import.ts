/** ค่าที่รองรับในคอลัมน์「แผนผังบัญชี」ตอนนำเข้าลูกค้าสำนักงาน */
export const FIRM_CHART_TEMPLATE_VALUES = [
  "none",
  "standard",
  "ecommerce",
  "service",
  "trading",
  "restaurant",
  "gas_station",
  "accounting_firm",
] as const;

export type FirmChartTemplate = (typeof FIRM_CHART_TEMPLATE_VALUES)[number];

const CHART_TEMPLATE_ALIASES: Record<string, FirmChartTemplate> = {
  "": "none",
  none: "none",
  "ไม่ตั้ง": "none",
  "ยังไม่ตั้ง": "none",
  "ตั้งทีหลัง": "none",
  "-": "none",
  standard: "standard",
  มาตรฐาน: "standard",
  ecommerce: "ecommerce",
  "e-commerce": "ecommerce",
  ออนไลน์: "ecommerce",
  service: "service",
  บริการ: "service",
  trading: "trading",
  ซื้อขาย: "trading",
  ค้าขาย: "trading",
  restaurant: "restaurant",
  ร้านอาหาร: "restaurant",
  gas_station: "gas_station",
  ปั๊ม: "gas_station",
  "ปั๊มน้ำมัน": "gas_station",
  accounting_firm: "accounting_firm",
  สำนักงานบัญชี: "accounting_firm",
  accounting: "accounting_firm",
};

/** แปลงค่าจาก Excel เป็นคีย์ผังที่ระบบใช้ */
export function normalizeFirmChartTemplate(raw: string | undefined | null): FirmChartTemplate {
  const key = String(raw ?? "").trim().toLowerCase();
  if (CHART_TEMPLATE_ALIASES[key]) return CHART_TEMPLATE_ALIASES[key];
  if (FIRM_CHART_TEMPLATE_VALUES.includes(key as FirmChartTemplate)) return key as FirmChartTemplate;
  return "none";
}

export const FIRM_CHART_TEMPLATE_GUIDE: { code: FirmChartTemplate; label: string; note: string }[] = [
  { code: "none", label: "ยังไม่ตั้ง (แนะนำตอนย้ายระบบ)", note: "นำเข้าแค่ข้อมูลลูกค้า — ตั้งผัง/สูตรทีหลังหรือ import ผังจากโปรแกรมเดิม" },
  { code: "standard", label: "มาตรฐาน", note: "ธุรกิจทั่วไป" },
  { code: "ecommerce", label: "E-Commerce", note: "ขายออนไลน์ Shopee/Lazada/TikTok" },
  { code: "service", label: "บริการ", note: "ผังมาตรฐาน + สูตรแบบบริการ" },
  { code: "trading", label: "ซื้อมาขายไป", note: "ผังมาตรฐาน + สูตรแบบค้าขาย" },
  { code: "restaurant", label: "ร้านอาหาร", note: "บัญชีร้านอาหาร / แพลตฟอร์ม" },
  { code: "gas_station", label: "ปั๊มน้ำมัน", note: "บัญชีปั๊ม" },
  { code: "accounting_firm", label: "สำนักงานบัญชี", note: "ลูกค้าที่เป็นสำนักงานบัญชี" },
];

/** หัวคอลัมน์แถวแรกของชีต「ลูกค้า」 */
export const FIRM_IMPORT_HEADERS = [
  "ชื่อบริษัท (ไทย)*",
  "ชื่อบริษัท (อังกฤษ)",
  "ชื่อบริษัท (จีน)",
  "สาขา (ไทย)",
  "สาขา (อังกฤษ)",
  "สาขา (จีน)",
  "ชื่อผู้ประกอบการ (ไทย)",
  "ชื่อผู้ประกอบการ (อังกฤษ)",
  "ชื่อผู้ประกอบการ (จีน)",
  "เลขประจำตัวผู้เสียภาษี",
  "ผู้ติดต่อ",
  "เบอร์โทร",
  "แฟกซ์",
  "อีเมล",
  "เว็บไซต์",
  "ที่อยู่ (ไทย)",
  "ที่อยู่ (อังกฤษ)",
  "ที่อยู่ (จีน)",
  "แผนผังบัญชี",
  "จำนวนใบกำกับ/เดือน",
  "ค่าบริการ (บาท/เดือน)",
  "หัก ณ ที่จ่าย (%)",
  "หมายเหตุ",
] as const;

/** รองรับหัวคอลัมน์เก่าในไฟล์ที่เคยดาวน์โหลดไว้ */
export const FIRM_IMPORT_COL_MAP: Record<string, string> = {
  "ชื่อบริษัท (ไทย)*": "name",
  "ชื่อบริษัท (อังกฤษ)": "nameEn",
  "ชื่อบริษัท (จีน)": "nameZh",
  "สาขา (ไทย)": "branch",
  "สาขา (อังกฤษ)": "branchEn",
  "สาขา (จีน)": "branchZh",
  "ชื่อผู้ประกอบการ (ไทย)": "ownerName",
  "ชื่อผู้ประกอบการ (อังกฤษ)": "ownerNameEn",
  "ชื่อผู้ประกอบการ (จีน)": "ownerNameZh",
  "เลขประจำตัวผู้เสียภาษี": "taxId",
  "ผู้ติดต่อ": "contactPerson",
  "เบอร์โทร": "phone",
  "แฟกซ์": "fax",
  "อีเมล": "email",
  "เว็บไซต์": "website",
  "ที่อยู่ (ไทย)": "address",
  "ที่อยู่ (อังกฤษ)": "addressEn",
  "ที่อยู่ (จีน)": "addressZh",
  "แผนผังบัญชี": "chartTemplate",
  "ผังบัญชี (standard/ecommerce/service/trading/none)": "chartTemplate",
  "จำนวนใบกำกับ/เดือน": "invoiceCount",
  "ค่าบริการ (บาท/เดือน)": "serviceFee",
  "หัก ณ ที่จ่าย (%)": "whtRate",
  "หมายเหตุ": "notes",
};

export const FIRM_IMPORT_SAMPLE_ROW: (string | number)[] = [
  "บริษัท ตัวอย่าง จำกัด",
  "Example Co., Ltd.",
  "",
  "สำนักงานใหญ่",
  "Head Office",
  "",
  "นายทดสอบ ตัวอย่าง",
  "",
  "",
  "0105500000001",
  "คุณสมชาย",
  "021234567",
  "",
  "test@example.com",
  "www.example.com",
  "123 ถนนตัวอย่าง แขวงตัวอย่าง เขตตัวอย่าง กรุงเทพมหานคร 10110",
  "",
  "",
  "none",
  "50",
  "3000",
  "3",
  "",
];
