import path from "path";
import * as XLSX from "xlsx";
import { parse as csvParse } from "csv-parse/sync";
import multer from "multer";

export const docImportUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

/** อ่านแถวจากไฟล์ .csv / .xlsx / .xls */
export function parseSpreadsheetFile(buffer: Buffer, originalname: string): any[] {
  const ext = path.extname(originalname).toLowerCase();

  if (ext === ".csv") {
    let content = buffer.toString("utf-8");
    const hasThai = /[\u0E00-\u0E7F]/.test(content);
    const hasHighBytes = buffer.some((b) => b >= 0xa1 && b <= 0xfb);
    if (!hasThai && hasHighBytes) {
      try {
        content = new TextDecoder("tis-620").decode(buffer);
      } catch {
        content = buffer.toString("latin1");
      }
    }
    const firstLine = content.split(/\r?\n/)[0] ?? "";
    const delimiter = firstLine.includes("\t") ? "\t" : ",";
    return csvParse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
      delimiter,
      relax_quotes: true,
      relax_column_count: true,
    });
  }

  if (ext === ".xlsx" || ext === ".xls") {
    const wb = XLSX.read(buffer, { type: "buffer" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json(ws, { defval: "" });
  }

  return [];
}

export function parseDateBE(val: string): string | null {
  if (!val) return null;
  const str = String(val).trim();
  const parts = str.split("/");
  if (parts.length === 3) {
    const dd = parts[0].padStart(2, "0");
    const mm = parts[1].padStart(2, "0");
    let yyyy = Number(parts[2]);
    if (yyyy > 2400) yyyy -= 543;
    return `${yyyy}-${mm}-${dd}`;
  }
  if (/^\d{5}$/.test(str)) {
    const excelDate = new Date((Number(str) - 25569) * 86400000);
    if (!isNaN(excelDate.getTime())) return excelDate.toISOString().split("T")[0];
  }
  const d = new Date(str);
  if (!isNaN(d.getTime())) return d.toISOString().split("T")[0];
  return null;
}

export function buildImportItems(
  rows: any[],
  productCodeMap: Map<string, any>,
): { items: any[]; subtotal: number } {
  const items: any[] = [];
  let subtotal = 0;
  for (const row of rows) {
    const qty = parseFloat(row.qty) || 0;
    const unitPrice = parseFloat(row.unitPrice) || 0;
    const discount = parseFloat(row.discount) || 0;
    const total = qty * unitPrice - discount;
    const itemErrors: string[] = [];
    if (!row.productName) itemErrors.push("ไม่มีชื่อสินค้า");
    if (qty <= 0) itemErrors.push("จำนวนต้องมากกว่า 0");
    if (unitPrice <= 0) itemErrors.push("ราคาต่อหน่วยต้องมากกว่า 0");
    const matchedProduct = row.productCode ? productCodeMap.get(row.productCode) : null;
    subtotal += total;
    items.push({
      rowNum: row._rowNum,
      productCode: row.productCode,
      productName: matchedProduct ? matchedProduct.name || row.productName : row.productName,
      description: row.description,
      qty,
      unit: row.unit || "ชิ้น",
      unitPrice,
      discount,
      total: Math.round(total * 100) / 100,
      vatType: row.vatType || "vat7",
      productId: matchedProduct?.id || null,
      productMatched: !!matchedProduct,
      errors: itemErrors,
    });
  }
  return { items, subtotal };
}

export function computeImportVat(
  items: any[],
  rawSubtotal: number,
  priceMode: string,
  wht: number,
): { vatAmount: number; subtotal: number; totalAmount: number } {
  let vatAmount = 0;
  for (const item of items) {
    const amt = item.total;
    const vt = item.vatType;
    if (priceMode === "excluded") {
      vatAmount += vt === "vat7" ? amt * 0.07 : 0;
    } else {
      vatAmount += vt === "vat7" ? (amt * 7) / 107 : 0;
    }
  }
  vatAmount = Math.round(vatAmount * 100) / 100;
  let subtotal = rawSubtotal;
  let totalAmount: number;
  if (priceMode === "excluded") {
    subtotal = Math.round(subtotal * 100) / 100;
    totalAmount = Math.round((subtotal + vatAmount - wht) * 100) / 100;
  } else {
    totalAmount = Math.round((subtotal - wht) * 100) / 100;
    subtotal = Math.round((subtotal - vatAmount) * 100) / 100;
  }
  return { vatAmount, subtotal, totalAmount };
}

export function matchCustomer(first: any, contacts: any[]) {
  if (first.customerCode) {
    const m = contacts.find((c: any) => c.code === first.customerCode);
    if (m) return m;
  }
  if (first.customerTaxId) {
    const m = contacts.find((c: any) => c.taxId === first.customerTaxId);
    if (m) return m;
  }
  if (first.customerName) {
    const name = first.customerName.toLowerCase();
    return contacts.find(
      (c: any) =>
        (c.name || "").toLowerCase() === name || (c.orgName || "").toLowerCase() === name,
    );
  }
  return null;
}

export function matchVendor(first: any, contacts: any[]) {
  if (first.vendorCode) {
    const m = contacts.find((c: any) => c.code === first.vendorCode);
    if (m) return m;
  }
  if (first.vendorTaxId) {
    const m = contacts.find((c: any) => c.taxId === first.vendorTaxId);
    if (m) return m;
  }
  if (first.vendorName) {
    const name = first.vendorName.toLowerCase();
    return contacts.find(
      (c: any) =>
        (c.name || "").toLowerCase() === name || (c.orgName || "").toLowerCase() === name,
    );
  }
  return null;
}
