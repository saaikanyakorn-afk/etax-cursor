/**
 * วิธีรับ–จ่ายเงินแยกชุด — บริษัทละบัญชีธนาคารรับ/จ่ายไม่ร่วมกัน
 */

export const PAYMENT_METHOD_DIRECTIONS = ["receive", "pay"] as const;
export type PaymentMethodDirection = (typeof PAYMENT_METHOD_DIRECTIONS)[number];

export function normalizePaymentMethodDirection(
  raw: string | null | undefined,
): PaymentMethodDirection {
  return raw === "pay" ? "pay" : "receive";
}

export function paymentMethodDirectionLabel(dir: PaymentMethodDirection): string {
  return dir === "pay" ? "จ่ายเงิน" : "รับเงิน";
}

/** ใช้เลือกรายการ PM / ลงบัญชีจากประเภทเอกสาร */
export function paymentMethodDirectionForJournal(
  documentType?: string | null,
  sourceDocType?: string | null,
): PaymentMethodDirection {
  const dt = (documentType || "").toLowerCase();
  const st = (sourceDocType || "").toLowerCase();
  const payHints = [
    "payment",
    "payment_voucher",
    "purchase_invoice",
    "purchase",
    "expense",
    "payroll",
    "pv",
    "ap_",
  ];
  if (payHints.some((h) => dt.includes(h) || st.includes(h))) return "pay";
  return "receive";
}

export function paymentMethodsApiUrl(companyId: number, direction: PaymentMethodDirection): string {
  return `/api/payment-methods?companyId=${companyId}&direction=${direction}`;
}
