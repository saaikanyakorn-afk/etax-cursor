import { db } from "./db";
import { eq, and, asc, desc } from "drizzle-orm";
import { companies, workBoards, workBoardItems, workBoardColumns, workBoardGroups } from "@shared/schema";

export type FirmBoardSyncInput = {
  tenantId: number;
  firmClientId: number;
  name: string;
  taxId?: string | null;
  assignedTo?: number | null;
  createdByUserId?: number;
  /** จำกัดเฉพาะ etax-hub (default true) */
  etaxHubOnly?: boolean;
};

/**
 * เพิ่ม/อัปเดตการ์ดลูกค้าบนบอร์ด eTax Center (และบอร์ด tenant อื่นถ้า etaxHubOnly=false)
 */
export async function syncFirmClientToTenantBoards(input: FirmBoardSyncInput): Promise<{ boardsUpdated: number }> {
  const { tenantId, firmClientId, name, taxId, assignedTo, createdByUserId, etaxHubOnly = true } = input;
  let boardsUpdated = 0;

  try {
    const tenantBoards = await db
      .select({ id: workBoards.id, boardType: workBoards.boardType })
      .from(workBoards)
      .innerJoin(companies, eq(workBoards.companyId, companies.id))
      .where(eq(companies.tenantId, tenantId));

    const boardIds = tenantBoards
      .filter((b) => !etaxHubOnly || b.boardType === "etax-hub")
      .map((b) => b.id);

    for (const boardId of boardIds) {
      const existingItem = await db
        .select({ id: workBoardItems.id, firmClientId: workBoardItems.firmClientId })
        .from(workBoardItems)
        .where(and(eq(workBoardItems.boardId, boardId), eq(workBoardItems.name, name)))
        .limit(1);

      if (existingItem.length > 0) {
        const row = existingItem[0];
        if (!row.firmClientId) {
          await db.update(workBoardItems).set({ firmClientId }).where(eq(workBoardItems.id, row.id));
          boardsUpdated++;
        }
        continue;
      }

      const groups = await db
        .select({ id: workBoardGroups.id })
        .from(workBoardGroups)
        .where(eq(workBoardGroups.boardId, boardId))
        .orderBy(asc(workBoardGroups.position))
        .limit(1);
      if (groups.length === 0) continue;

      const personCols = await db
        .select({ id: workBoardColumns.id })
        .from(workBoardColumns)
        .where(and(eq(workBoardColumns.boardId, boardId), eq(workBoardColumns.columnType, "person")));
      const taxIdCols = await db
        .select({ id: workBoardColumns.id })
        .from(workBoardColumns)
        .where(and(eq(workBoardColumns.boardId, boardId), eq(workBoardColumns.name, "เลขผู้เสียภาษี")));

      const cellValues: Record<string, string> = {};
      if (personCols.length > 0 && assignedTo) {
        cellValues[String(personCols[0].id)] = String(assignedTo);
      }
      if (taxIdCols.length > 0 && taxId) {
        cellValues[String(taxIdCols[0].id)] = taxId;
      }

      const lastItem = await db
        .select({ position: workBoardItems.position })
        .from(workBoardItems)
        .where(and(eq(workBoardItems.boardId, boardId), eq(workBoardItems.groupId, groups[0].id)))
        .orderBy(desc(workBoardItems.position))
        .limit(1);
      const nextPos = lastItem.length > 0 ? lastItem[0].position + 1 : 0;

      await db.insert(workBoardItems).values({
        boardId,
        groupId: groups[0].id,
        name,
        position: nextPos,
        createdBy: createdByUserId ?? null,
        firmClientId,
        cellValues: JSON.stringify(cellValues),
      });
      boardsUpdated++;
    }

    if (boardsUpdated > 0) {
      console.log(`[firm-board-sync] "${name}" synced to ${boardsUpdated} board slot(s)`);
    }
  } catch (err: any) {
    console.error("[firm-board-sync] error:", err.message);
  }

  return { boardsUpdated };
}
