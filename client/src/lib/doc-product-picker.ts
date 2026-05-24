/** สินค้าสำหรับ autocomplete บรรทัดเอกสาร */
export type DocPickerProduct = {
  id: number;
  code?: string | null;
  name: string;
  nameEn?: string | null;
  nameZh?: string | null;
  price?: string | number | null;
  unit?: string | null;
  vatType?: string | null;
  active?: boolean | null;
};

export function filterDocProducts(products: DocPickerProduct[], query: string, limit = 20): DocPickerProduct[] {
  const q = query.trim().toLowerCase();
  const active = products.filter((p) => p.active !== false);
  if (!q) return active.slice(0, limit);
  return active
    .filter((p) => {
      const code = (p.code || "").toLowerCase();
      const name = (p.name || "").toLowerCase();
      const nameEn = (p.nameEn || "").toLowerCase();
      const nameZh = (p.nameZh || "").toLowerCase();
      return code.includes(q) || name.includes(q) || nameEn.includes(q) || nameZh.includes(q);
    })
    .slice(0, limit);
}

export function formatPickerPrice(
  price: string | number | null | undefined,
  fmt?: (v: string | number | null | undefined) => string,
): string | null {
  if (price == null || price === "") return null;
  if (fmt) return fmt(price);
  const n = parseFloat(String(price));
  if (Number.isNaN(n)) return String(price);
  return n.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
