/**
 * สถานะเอกสารขาย — แสดงผล UI ให้ตรงกันทุกหน้า
 * ค่าใน DB เป็น text อิสระ — แมปเป็นภาษาไทยที่นี่ที่เดียว
 */

export type StatusBadgeStyle = { label: string; color: string };

export const SALES_DOC_STATUS: Record<string, StatusBadgeStyle> = {
  draft: { label: "ร่าง", color: "bg-slate-100 text-slate-700 border-slate-200" },
  pending_approval: { label: "รออนุมัติ", color: "bg-amber-100 text-amber-700 border-amber-200" },
  approved: { label: "อนุมัติ", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  rejected: { label: "ปฏิเสธ", color: "bg-red-100 text-red-700 border-red-200" },
  sent: { label: "ส่งแล้ว", color: "bg-blue-100 text-blue-700 border-blue-200" },
  new: { label: "ใหม่", color: "bg-slate-100 text-slate-600 border-slate-200" },
  confirmed: { label: "ยืนยันแล้ว", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  converted: { label: "แปลงแล้ว", color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  success: { label: "สำเร็จ", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  closed: { label: "ปิดงาน", color: "bg-slate-200 text-slate-800 border-slate-300" },
  cancel: { label: "ยกเลิก", color: "bg-slate-100 text-slate-500 border-slate-200" },
  cancelled: { label: "ยกเลิก", color: "bg-slate-100 text-slate-500 border-slate-200" },
  debtor: { label: "ยังไม่ชำระ", color: "bg-orange-100 text-orange-700 border-orange-200" },
  issued: { label: "ออกแล้ว", color: "bg-blue-100 text-blue-700 border-blue-200" },
  paid: { label: "ชำระแล้ว", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  partially_paid: { label: "ชำระบางส่วน", color: "bg-amber-100 text-amber-700 border-amber-200" },
  partial: { label: "ชำระบางส่วน", color: "bg-amber-100 text-amber-700 border-amber-200" },
  overdue: { label: "เกินกำหนด", color: "bg-red-100 text-red-700 border-red-200" },
  billing_note: { label: "ใบวางบิล", color: "bg-blue-100 text-blue-700 border-blue-200" },
  invoiced: { label: "ออกใบกำกับแล้ว", color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  cash: { label: "รับเงินสด", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  voided: { label: "ยกเลิก", color: "bg-slate-100 text-slate-500 border-slate-200" },
};

export const SALES_PAYMENT_STATUS: Record<string, StatusBadgeStyle> = {
  unpaid: { label: "ยังไม่ชำระ", color: "bg-slate-100 text-slate-600 border-slate-200" },
  new: { label: "ยังไม่ชำระ", color: "bg-slate-100 text-slate-600 border-slate-200" },
  partial: { label: "ชำระบางส่วน", color: "bg-amber-100 text-amber-700 border-amber-200" },
  paid: { label: "ชำระครบ", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  success: { label: "ชำระครบ", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  overpaid: { label: "ชำระเกิน", color: "bg-purple-100 text-purple-700 border-purple-200" },
  overdue: { label: "เกินกำหนด", color: "bg-red-100 text-red-700 border-red-200" },
  partial_overdue: { label: "ชำระบางส่วน (เกินกำหนด)", color: "bg-orange-100 text-orange-700 border-orange-200" },
  billing_note: { label: "วางบิล", color: "bg-blue-100 text-blue-700 border-blue-200" },
};

export function getSalesDocStatusLabel(status: string | null | undefined): StatusBadgeStyle {
  if (!status) return { label: "—", color: "bg-slate-50 text-slate-400 border-slate-100" };
  return SALES_DOC_STATUS[status] ?? { label: status, color: "bg-slate-100 text-slate-600 border-slate-200" };
}

export function getSalesPaymentStatusLabel(status: string | null | undefined): StatusBadgeStyle {
  if (!status) return { label: "—", color: "bg-slate-50 text-slate-400 border-slate-100" };
  return SALES_PAYMENT_STATUS[status] ?? { label: status, color: "bg-slate-100 text-slate-600 border-slate-200" };
}

/** SO ที่ออก IV ได้ (กฎ handoff) */
export const SALES_ORDER_APPROVED_FOR_INVOICE = new Set([
  "approved",
  "confirmed",
  "success",
]);
