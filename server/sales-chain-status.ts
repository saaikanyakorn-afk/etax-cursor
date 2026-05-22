import { db } from "./db";
import { quotations, salesOrders } from "@shared/schema";
import { eq } from "drizzle-orm";
import { SALES_ORDER_APPROVED_FOR_INVOICE } from "@shared/sales-doc-status";

type DbLike = typeof db;

export async function assertSalesOrderReadyForInvoice(salesOrderId: number): Promise<void> {
  const [so] = await db.select().from(salesOrders).where(eq(salesOrders.id, salesOrderId)).limit(1);
  if (!so) throw new Error("ไม่พบใบสั่งขายที่อ้างอิง");
  const st = (so.status || "").toLowerCase();
  if (["closed", "cancelled", "cancel"].includes(st)) {
    throw new Error(`ใบสั่งขาย ${so.orderNo || so.id} ปิดหรือยกเลิกแล้ว — ไม่สามารถออกใบแจ้งหนี้เพิ่มได้`);
  }
  if (!SALES_ORDER_APPROVED_FOR_INVOICE.has(so.status || "")) {
    throw new Error(`ใบสั่งขาย ${so.orderNo || so.id} ต้องอนุมัติก่อนออกใบแจ้งหนี้ (สถานะปัจจุบัน: ${so.status || "—"})`);
  }
}

/**
 * เมื่อออก IV/TIV จาก QT/SO — ปิดงานต้นทาง (กฎ handoff Rule 4)
 */
export async function propagateUpstreamOnSalesChildCreate(opts: {
  quotationId?: number | null;
  salesOrderId?: number | null;
  tx?: DbLike;
}): Promise<void> {
  const conn = opts.tx ?? db;
  const now = new Date();

  if (opts.salesOrderId) {
    const [so] = await conn.select().from(salesOrders).where(eq(salesOrders.id, opts.salesOrderId)).limit(1);
    if (so) {
      const st = so.status || "";
      if (!["closed", "cancelled", "cancel"].includes(st)) {
        await conn.update(salesOrders).set({ status: "closed", updatedAt: now }).where(eq(salesOrders.id, so.id));
      }
      if (opts.quotationId) {
        await conn.update(quotations).set({ status: "converted", updatedAt: now }).where(eq(quotations.id, Number(opts.quotationId)));
      }
      return;
    }
  }

  if (opts.quotationId) {
    const [qo] = await conn.select().from(quotations).where(eq(quotations.id, opts.quotationId)).limit(1);
    if (qo && !["converted", "cancel", "cancelled"].includes(qo.status || "")) {
      await conn.update(quotations).set({ status: "converted", updatedAt: now }).where(eq(quotations.id, qo.id));
    }
  }
}
