import { sql } from "drizzle-orm";

export type LineItemWarehouseTable =
  | "purchase_invoice_items"
  | "invoice_items"
  | "tax_invoice_items"
  | "sales_order_items"
  | "receipt_items"
  | "delivery_note_items";

export function normalizeWarehouseId(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** คลังจากแถวที่บันทึกแล้ว หรือจาก body ตอนส่งฟอร์ม */
export function resolveLineWarehouseId(savedOrBody: any, fallbackBody?: any): number | null {
  for (const src of [savedOrBody, fallbackBody]) {
    if (!src) continue;
    const n = normalizeWarehouseId(src.warehouseId ?? src.warehouse_id);
    if (n) return n;
  }
  return null;
}

export async function setLineItemWarehouseId(
  dbInst: { execute: (q: any) => Promise<any> },
  table: LineItemWarehouseTable,
  lineId: number,
  warehouseId: number,
): Promise<void> {
  if (!lineId || !warehouseId) return;
  const updates: Record<LineItemWarehouseTable, ReturnType<typeof sql>> = {
    purchase_invoice_items: sql`UPDATE purchase_invoice_items SET warehouse_id = ${warehouseId} WHERE id = ${lineId}`,
    invoice_items: sql`UPDATE invoice_items SET warehouse_id = ${warehouseId} WHERE id = ${lineId}`,
    tax_invoice_items: sql`UPDATE tax_invoice_items SET warehouse_id = ${warehouseId} WHERE id = ${lineId}`,
    sales_order_items: sql`UPDATE sales_order_items SET warehouse_id = ${warehouseId} WHERE id = ${lineId}`,
    receipt_items: sql`UPDATE receipt_items SET warehouse_id = ${warehouseId} WHERE id = ${lineId}`,
    delivery_note_items: sql`UPDATE delivery_note_items SET warehouse_id = ${warehouseId} WHERE id = ${lineId}`,
  };
  await dbInst.execute(updates[table]);
}

export async function applyWarehouseIdsAfterInsert(
  dbInst: { execute: (q: any) => Promise<any> },
  table: LineItemWarehouseTable,
  inserted: { id: number }[],
  bodyItems: any[],
): Promise<void> {
  for (let i = 0; i < inserted.length; i++) {
    const whId = resolveLineWarehouseId(bodyItems[i], null);
    if (whId) await setLineItemWarehouseId(dbInst, table, inserted[i].id, whId);
  }
}

export function attachWarehouseIdsToRows<T extends { id: number }>(
  rows: T[],
  extras: { id: number; warehouseId?: unknown; warehouse_id?: unknown }[],
): (T & { warehouseId: number | null })[] {
  const map: Record<number, number | null> = {};
  for (const r of extras) {
    map[r.id] = normalizeWarehouseId(r.warehouseId ?? r.warehouse_id);
  }
  return rows.map((r) => ({ ...r, warehouseId: map[r.id] ?? null }));
}
