/**
 * เรียงและค้นหาบัญชีตามลำดับผังบัญชี (รหัสบัญชี)
 */

export type AccountChartRow = {
  id?: number;
  code: string;
  name?: string | null;
  nameTh?: string | null;
  nameZh?: string | null;
  type?: string | null;
  isHeader?: boolean;
  active?: boolean;
};

/** เปรียบเทียบรหัสบัญชีตามลำดับผัง (ตัวเลขก่อน แล้ว locale numeric) */
export function compareAccountChartOrder(a: AccountChartRow, b: AccountChartRow): number {
  const ca = String(a.code || "").trim();
  const cb = String(b.code || "").trim();
  if (!ca && !cb) return 0;
  if (!ca) return 1;
  if (!cb) return -1;
  const na = /^\d+$/.test(ca) ? BigInt(ca) : null;
  const nb = /^\d+$/.test(cb) ? BigInt(cb) : null;
  if (na !== null && nb !== null) {
    if (na < nb) return -1;
    if (na > nb) return 1;
    return 0;
  }
  return ca.localeCompare(cb, undefined, { numeric: true, sensitivity: "base" });
}

export function sortAccountsByChart<T extends AccountChartRow>(accounts: T[]): T[] {
  return [...accounts].sort(compareAccountChartOrder);
}

export function accountDisplayName(
  a: AccountChartRow,
  preferThai = true,
): string {
  if (preferThai && a.nameTh) return a.nameTh;
  return a.name || a.nameTh || a.code;
}

export function accountMatchesSearch(a: AccountChartRow, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const code = String(a.code || "").toLowerCase();
  const name = String(a.name || "").toLowerCase();
  const nameTh = String(a.nameTh || "").toLowerCase();
  const nameZh = String(a.nameZh || "").toLowerCase();
  return code.includes(q) || name.includes(q) || nameTh.includes(q) || nameZh.includes(q);
}

/** บัญชีที่ลงรายการได้ — ไม่ใช่หัวข้อหมวด/พาเร้นในผัง (เช่น 150, 144) */
export function isPostableAccount(a: AccountChartRow): boolean {
  if (a.isHeader) return false;
  const code = String(a.code || "").trim();
  if (!code) return false;
  if (/^\d+$/.test(code) && code.length < 7) return false;
  return true;
}

export type PrepareAccountsOptions = {
  excludeHeaders?: boolean;
  activeOnly?: boolean;
  /** ไม่เอาหัวข้อหมวด/พาเร้น — ค่าเริ่มต้น true สำหรับทุกจุดเลือกบัญชีลงรายการ */
  postableOnly?: boolean;
  /** บัญชีละเอียด (รหัส 7 หลักขึ้นไป) — เทียบเท่า postableOnly สำหรับผังตัวเลข */
  detailOnly?: boolean;
  codePrefix?: string;
  filterFn?: (a: AccountChartRow) => boolean;
};

export function prepareAccountsForPicker<T extends AccountChartRow>(
  accounts: T[],
  options: PrepareAccountsOptions = {},
): T[] {
  const {
    excludeHeaders = true,
    activeOnly = true,
    postableOnly = true,
    detailOnly = false,
    codePrefix,
    filterFn,
  } = options;
  let list = accounts;
  if (excludeHeaders) list = list.filter((a) => !a.isHeader);
  if (postableOnly) list = list.filter(isPostableAccount);
  if (activeOnly) list = list.filter((a) => a.active !== false);
  if (detailOnly) list = list.filter((a) => a.code && a.code.length >= 7);
  if (codePrefix) list = list.filter((a) => String(a.code || "").startsWith(codePrefix));
  if (filterFn) list = list.filter(filterFn);
  return sortAccountsByChart(list);
}
