/** แปลง warehouseId จาก API (snake/camel) สำหรับฟอร์มเอกสาร */
export function parseItemWarehouseId(item: any): number | undefined {
  const n = normalizeWarehouseId(item?.warehouseId ?? item?.warehouse_id);
  return n ?? undefined;
}

export function normalizeWarehouseId(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function warehouseSelectValue(warehouseId?: number | null): string {
  return warehouseId != null ? String(warehouseId) : "";
}
