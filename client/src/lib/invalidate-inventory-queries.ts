import type { QueryClient } from "@tanstack/react-query";

/** หลังตัด/รับสต๊อก — ให้รายการสินค้า คลัง สต๊อกการ์ด อัปเดตโดยไม่ต้อง F5 */
export function invalidateInventoryStockQueries(queryClient: QueryClient) {
  const opts = { refetchType: "all" as const };
  queryClient.invalidateQueries({ queryKey: ["/api/products"], ...opts });
  queryClient.invalidateQueries({ queryKey: ["/api/inventory/stock-by-warehouse"], ...opts });
  queryClient.invalidateQueries({ queryKey: ["/api/product-stock"], ...opts });
  queryClient.invalidateQueries({ queryKey: ["/api/inventory-reports/stock-card"], ...opts });
  queryClient.invalidateQueries({ queryKey: ["/api/stock-movements"], ...opts });
}
