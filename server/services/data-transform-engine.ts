import { parse } from "csv-parse/sync";
import * as XLSX from "xlsx";
import {
  getImportTargetSchema,
  type ImportTargetField,
  type ImportTargetSchema,
} from "@shared/import-target-schemas";

export interface TransformRules {
  dateFormat?: "auto" | "DMY_BE" | "DMY_CE" | "YMD";
  skipEmptyRows?: boolean;
  trimValues?: boolean;
}

export interface ParseSpreadsheetOptions {
  headerRow?: number;
  sheetName?: string;
}

export function parseSpreadsheetBuffer(
  buffer: Buffer,
  filename: string,
  opts: ParseSpreadsheetOptions = {},
): { headers: string[]; rows: Record<string, string>[]; sheetNames: string[] } {
  const ext = filename.toLowerCase().split(".").pop() || "";
  const headerRow = Math.max(1, opts.headerRow || 1) - 1;

  if (ext === "csv" || ext === "txt") {
    let content = buffer.toString("utf-8");
    const hasThai = /[\u0E00-\u0E7F]/.test(content);
    const hasHighBytes = buffer.some((b: number) => b >= 0xA1 && b <= 0xFB);
    if (!hasThai && hasHighBytes) {
      try {
        content = new TextDecoder("tis-620").decode(buffer);
      } catch {
        content = buffer.toString("latin1");
      }
    }
    const lines = content.split(/\r?\n/).filter(l => l.trim());
    const delimiter = lines[0]?.includes("\t") ? "\t" : ",";
    const allRows: string[][] = lines.map(line => {
      try {
        const parsed = parse(line, { delimiter, relax_quotes: true, trim: true });
        return parsed[0] as string[];
      } catch {
        return line.split(delimiter);
      }
    });
    const headerLine = allRows[headerRow] || [];
    const headers = headerLine.map((h, i) => String(h || "").trim() || `col_${i + 1}`);
    const dataRows = allRows.slice(headerRow + 1);
    const rows = dataRows
      .filter(r => r.some(c => String(c ?? "").trim()))
      .map(r => {
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => { obj[h] = String(r[i] ?? "").trim(); });
        return obj;
      });
    return { headers, rows, sheetNames: ["CSV"] };
  }

  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetNames = wb.SheetNames;
  const chosen = opts.sheetName && sheetNames.includes(opts.sheetName)
    ? opts.sheetName
    : sheetNames[0];
  const sheet = wb.Sheets[chosen];
  const matrix: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
  const headerLine = matrix[headerRow] || [];
  const headers = headerLine.map((h: any, i: number) => String(h ?? "").trim() || `col_${i + 1}`);
  const rows: Record<string, string>[] = [];
  for (let i = headerRow + 1; i < matrix.length; i++) {
    const line = matrix[i] || [];
    if (!line.some((c: any) => String(c ?? "").trim())) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, j) => { obj[h] = String(line[j] ?? "").trim(); });
    rows.push(obj);
  }
  return { headers, rows, sheetNames };
}

function normHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, " ");
}

export function suggestColumnMapping(
  sourceHeaders: string[],
  fields: ImportTargetField[],
): Record<string, string | null> {
  const mapping: Record<string, string | null> = {};
  const usedTargets = new Set<string>();

  for (const src of sourceHeaders) {
    const n = normHeader(src);
    let matched: string | null = null;
    for (const f of fields) {
      if (usedTargets.has(f.key)) continue;
      if (f.aliases.some(a => normHeader(a) === n)) {
        matched = f.key;
        break;
      }
    }
    if (!matched) {
      for (const f of fields) {
        if (usedTargets.has(f.key)) continue;
        if (f.aliases.some(a => n.includes(normHeader(a)) || normHeader(a).includes(n))) {
          matched = f.key;
          break;
        }
      }
    }
    mapping[src] = matched;
    if (matched) usedTargets.add(matched);
  }
  return mapping;
}

/** Output DD/MM/YYYY (พ.ศ.) for document importers */
function normalizeDate(val: string, mode: TransformRules["dateFormat"]): string {
  const v = val.trim();
  if (!v) return "";

  let d = 0;
  let mo = 0;
  let y = 0;

  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    y = parseInt(iso[1], 10);
    mo = parseInt(iso[2], 10);
    d = parseInt(iso[3], 10);
  } else {
    const m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (!m) return v;
    d = parseInt(m[1], 10);
    mo = parseInt(m[2], 10);
    y = parseInt(m[3], 10);
    if (y < 100) y += 2000;
  }

  if (mode === "DMY_CE" && y > 2400) y -= 543;
  if (mode === "DMY_BE" || mode === "auto") {
    if (y < 2400) y += 543;
  }
  if (mode === "YMD") {
    return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }
  return `${String(d).padStart(2, "0")}/${String(mo).padStart(2, "0")}/${y}`;
}

function applyFieldTransforms(key: string, value: string, rules: TransformRules): string {
  let v = value;
  if (rules.trimValues !== false) v = v.trim();
  if (v === "-" || v === "." || v === "N/A" || v === "n/a") return "";

  if (key.includes("date") || key === "assembledAt" || key === "dueDate") {
    return normalizeDate(v, rules.dateFormat || "auto");
  }
  if (key === "type" && v) {
    const t = v.toLowerCase();
    if (["ลูกค้า", "customer", "c"].includes(t)) return "customer";
    if (["ผู้ขาย", "vendor", "supplier", "v"].includes(t)) return "vendor";
    if (["ทั้งสอง", "both"].includes(t)) return "both";
  }
  if (key === "vatType" && v) {
    const t = v.toLowerCase();
    if (t.includes("non") || t.includes("ไม่")) return "non_vat";
    if (t.includes("0") || t.includes("zero")) return "zero_rated";
    return "vat7";
  }
  if (key === "priceMode" && v) {
    return v.toLowerCase().includes("incl") || v.includes("รวม") ? "included" : "excluded";
  }
  if (key === "status" && v) {
    const t = v.toLowerCase();
    if (["fg", "finished", "finish", "สำเร็จ", "completed"].some(x => t.includes(x))) return "completed";
    if (["ship", "shipped", "ส่งแล้ว"].some(x => t.includes(x))) return "shipped";
    if (["asm", "assembled", "ประกอบ"].some(x => t.includes(x))) return "assembled";
  }
  if (key === "partType" && v) {
    const t = v.toLowerCase();
    if (t.includes("cell") || t.includes("เซลล์")) return "cell";
    if (t.includes("bms")) return "bms";
    if (t.includes("screen") || t.includes("จอ")) return "screen";
  }
  return v;
}

export function transformRows(
  sourceRows: Record<string, string>[],
  schema: ImportTargetSchema,
  columnMapping: Record<string, string | null>,
  rules: TransformRules = {},
): { outputRows: Record<string, string>[]; preview: TransformPreviewRow[]; stats: TransformStats } {
  const fieldByKey = new Map(schema.fields.map(f => [f.key, f]));
  const outputRows: Record<string, string>[] = [];
  const preview: TransformPreviewRow[] = [];
  const carry: Record<string, string> = {};
  const ff = schema.forwardFillKeys || [];

  for (let i = 0; i < sourceRows.length; i++) {
    const src = sourceRows[i];
    const mapped: Record<string, string> = {};

    for (const [srcCol, targetKey] of Object.entries(columnMapping)) {
      if (!targetKey) continue;
      const raw = src[srcCol] ?? "";
      mapped[targetKey] = applyFieldTransforms(targetKey, raw, rules);
    }

    for (const key of ff) {
      if (mapped[key]?.trim()) carry[key] = mapped[key];
      else if (carry[key]) mapped[key] = carry[key];
    }

    const out: Record<string, string> = {};
    for (const f of schema.fields) {
      out[f.header] = mapped[f.key] ?? "";
    }

    const issues: string[] = [];
    for (const f of schema.fields) {
      if (f.required && !mapped[f.key]?.trim()) {
        issues.push(`ไม่มี${f.header}`);
      }
    }

    let status: "ok" | "warning" | "error" = issues.length ? "error" : "ok";
    if (!issues.length && Object.values(mapped).every(v => !v?.trim())) {
      status = "warning";
      issues.push("แถวว่าง");
    }

    outputRows.push(out);
    preview.push({ row: i + 1, status, issues, data: out });
  }

  const stats: TransformStats = {
    total: preview.length,
    ok: preview.filter(p => p.status === "ok").length,
    warning: preview.filter(p => p.status === "warning").length,
    error: preview.filter(p => p.status === "error").length,
  };

  return { outputRows, preview, stats };
}

export interface TransformPreviewRow {
  row: number;
  status: "ok" | "warning" | "error";
  issues: string[];
  data: Record<string, string>;
}

export interface TransformStats {
  total: number;
  ok: number;
  warning: number;
  error: number;
}

export function buildOutputWorkbook(
  schema: ImportTargetSchema,
  outputRows: Record<string, string>[],
): Buffer {
  const headers = schema.fields.map(f => f.header);
  const aoa = [headers, ...outputRows.map(r => headers.map(h => r[h] ?? ""))];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!cols"] = headers.map(h => ({ wch: Math.min(40, Math.max(10, h.length + 2)) }));
  XLSX.utils.book_append_sheet(wb, ws, schema.label.substring(0, 31));
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

export function analyzeUpload(
  buffer: Buffer,
  filename: string,
  targetType: string,
  opts: ParseSpreadsheetOptions,
) {
  const schema = getImportTargetSchema(targetType);
  if (!schema) throw new Error("ไม่รู้จักประเภทข้อมูลปลายทาง");

  const { headers, rows, sheetNames } = parseSpreadsheetBuffer(buffer, filename, opts);
  const suggestedMapping = suggestColumnMapping(headers, schema.fields);
  const samplePreview = rows.slice(0, 5).map((r, i) => ({ row: i + 1, sample: r }));

  return {
    schema: { id: schema.id, label: schema.label, fields: schema.fields },
    headers,
    sheetNames,
    rowCount: rows.length,
    suggestedMapping,
    samplePreview,
    maxRows: schema.maxRows || 10000,
  };
}

export function transformUpload(
  buffer: Buffer,
  filename: string,
  targetType: string,
  columnMapping: Record<string, string | null>,
  rules: TransformRules,
  opts: ParseSpreadsheetOptions,
) {
  const schema = getImportTargetSchema(targetType);
  if (!schema) throw new Error("ไม่รู้จักประเภทข้อมูลปลายทาง");

  const { rows } = parseSpreadsheetBuffer(buffer, filename, opts);
  const max = schema.maxRows || 10000;
  if (rows.length > max) throw new Error(`รองรับสูงสุด ${max} แถว`);

  return transformRows(rows, schema, columnMapping, rules);
}
