/**
 * วิธีชำระเงิน — กฎธุรกิจ (พี่ทรายยืนยัน):
 * - ฟิลด์ paymentMethod เก็บ accountCode (เช่น 1012000) ไม่ใช่ชื่อธนาคาร
 * - "เครดิต" = ยังไม่รับ/จ่ายเงิน → ไม่มี cash/bank movement
 * - อื่น = รับ/จ่ายแล้ว → ใช้รหัสบัญชีจาก Settings
 */

export function isCreditPmName(name: string | null | undefined): boolean {
  if (!name) return false;
  const n = name.trim();
  if (n.toLowerCase() === "credit") return true;
  if (n === "เครดิต") return true;
  if (n.startsWith("เครดิต(")) return true;
  return false;
}

/** ค่าที่เก็บในฟิลด์เป็น literal เก่า (ชื่อ) หรือว่าง */
export function isCreditPaymentLiteral(value: string | null | undefined): boolean {
  if (!value) return true;
  return isCreditPmName(value);
}

export type PaymentMethodRow = {
  accountCode: string;
  name: string;
  nameTh?: string | null;
};

/** เช็คจากรหัสบัญชีที่เก็บในฟิลด์ + รายการ PM ของบริษัท */
export function isCreditFromStoredValue(
  stored: string | null | undefined,
  methods: PaymentMethodRow[],
): boolean {
  if (!stored) return true;
  if (isCreditPaymentLiteral(stored)) return true;
  const byCode = methods.find((m) => m.accountCode === stored);
  if (byCode) return isCreditPmName(byCode.name) || isCreditPmName(byCode.nameTh ?? undefined);
  const byName = methods.find((m) => m.name === stored || m.nameTh === stored);
  if (byName) return isCreditPmName(byName.name) || isCreditPmName(byName.nameTh ?? undefined);
  return false;
}

/** ฝั่ง frontend: มีรายการ PM แล้ว — ไม่ใช่เครดิต = รับ/จ่ายแล้ว */
export function isPaidPaymentMethodValue(
  stored: string | null | undefined,
  methods: PaymentMethodRow[],
): boolean {
  if (!stored) return false;
  return !isCreditFromStoredValue(stored, methods);
}
