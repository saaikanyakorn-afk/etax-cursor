/**
 * ดึงข้อมูลผู้ประกอบการจาก VAT Service (rdws.rd.go.th)
 * อ้างอิง: https://www.rd.go.th/42535.html , Sample_SOAP_Request_V5
 */

export type RdVatBranch = {
  branchNumber: string;
  branchLabel: string;
  name: string;
  address: string;
  provinceName?: string;
  postCode?: string;
  businessFirstDate?: string;
};

const RD_JSON_URL = "https://rdws.rd.go.th/jsonRD/vatserviceRD3.asmx/Service";
const RD_TIMEOUT_MS = 12_000;

function padBranchNo(n: string | number | undefined): string {
  const raw = String(n ?? "0").replace(/\D/g, "");
  if (!raw || raw === "0") return "00000";
  return raw.padStart(5, "0").slice(-5);
}

function branchLabelFromNo(branchNumber: string): string {
  return branchNumber === "00000" ? "สำนักงานใหญ่" : `สาขา ${branchNumber}`;
}

function buildAddress(row: Record<string, unknown>): string {
  const parts = [
    row.BuildingName,
    row.RoomNumber ? `ห้อง ${row.RoomNumber}` : "",
    row.FloorNumber ? `ชั้น ${row.FloorNumber}` : "",
    row.VillageName,
    row.HouseNumber ? `เลขที่ ${row.HouseNumber}` : "",
    row.MooNumber ? `หมู่ ${row.MooNumber}` : "",
    row.SoiName ? `ซอย${row.SoiName}` : "",
    row.StreetName ? `ถนน${row.StreetName}` : "",
    row.ThumbolName ? `ตำบล/แขวง${row.ThumbolName}` : "",
    row.AmphurName ? `อำเภอ/เขต${row.AmphurName}` : "",
    row.ProvinceName ? `จังหวัด${row.ProvinceName}` : "",
    row.PostCode,
  ]
    .map((p) => String(p ?? "").trim())
    .filter(Boolean);
  return parts.join(" ");
}

function parseRdPayload(payload: unknown): RdVatBranch | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as Record<string, unknown>;

  const errMsg = String(row.ErrorMessage || row.errorMessage || "").trim();
  if (errMsg && /ไม่พบ|not found|ไม่ถูกต้อง/i.test(errMsg)) return null;

  const nid = String(row.NID || row.nid || "").replace(/\D/g, "");
  const branchNumber = padBranchNo(row.BranchNumber ?? row.branchNumber ?? "0");
  const name = String(row.BranchName || row.branchName || row.Name || row.name || "").trim();
  if (!name && !nid) return null;

  const address = buildAddress(row);
  return {
    branchNumber,
    branchLabel: branchLabelFromNo(branchNumber),
    name: name || nid,
    address,
    provinceName: String(row.ProvinceName || "").trim() || undefined,
    postCode: String(row.PostCode || "").trim() || undefined,
    businessFirstDate: String(row.BusinessFirstDate || "").trim() || undefined,
  };
}

/** เรียก VAT Service ครั้งเดียว (สาขา 0 = สำนักงานใหญ่) */
export async function fetchRdVatByTin(
  tin: string,
  branchNumber = 0,
): Promise<RdVatBranch | null> {
  const cleanTin = tin.replace(/\D/g, "");
  if (cleanTin.length !== 13) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), RD_TIMEOUT_MS);

  try {
    const res = await fetch(RD_JSON_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        username: process.env.RD_WS_USERNAME || "anonymous",
        password: process.env.RD_WS_PASSWORD || "anonymous",
        TIN: cleanTin,
        Name: "",
        ProvinceCode: 0,
        BranchNumber: Number(String(branchNumber).replace(/\D/g, "") || "0"),
        AmphurCode: 0,
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const text = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return null;
    }

    const root = json as Record<string, unknown>;
    const result =
      root.d ??
      root.ServiceResult ??
      (root as { ServiceResult?: unknown }).ServiceResult ??
      root;

    if (Array.isArray(result)) {
      for (const item of result) {
        const parsed = parseRdPayload(item);
        if (parsed) return parsed;
      }
      return null;
    }

    return parseRdPayload(result as Record<string, unknown>);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** สำนักงานใหญ่ + สแกนสาขาย่อย 00001–00015 (จำกัดจำนวนครั้ง) */
export async function fetchRdVatBranches(tin: string, maxExtra = 12): Promise<RdVatBranch[]> {
  const hq = await fetchRdVatByTin(tin, 0);
  const byKey = new Map<string, RdVatBranch>();
  if (hq) byKey.set(hq.branchNumber, hq);

  const probes = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"].slice(
    0,
    maxExtra,
  );
  for (const b of probes) {
    const row = await fetchRdVatByTin(tin, b);
    if (row && row.name) byKey.set(row.branchNumber, row);
  }

  return [...byKey.values()].sort((a, b) => a.branchNumber.localeCompare(b.branchNumber));
}
