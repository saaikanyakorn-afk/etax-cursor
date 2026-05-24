import type { Express } from "express";
import multer from "multer";
import { db } from "../db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, requireModule } from "../route-middleware";
import {
  IMPORT_TARGET_SCHEMAS,
  MIGRATION_PHASES,
  getImportTargetSchema,
} from "@shared/import-target-schemas";
import {
  importMappingProfiles,
  runImportMappingProfilesMigration,
  mesWorkOrders,
  mesUnits,
  mesCellAssignments,
} from "@shared/schema-extra";
import {
  analyzeUpload,
  transformUpload,
  buildOutputWorkbook,
} from "../services/data-transform-engine";
import * as XLSX from "xlsx";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

const requireMigration = [requireAuth, requireModule("tax-tools")] as const;

export function registerDataMigrationRoutes(app: Express) {
  runImportMappingProfilesMigration(db);

  app.get("/api/data-migration/meta", ...requireMigration, (_req, res) => {
    res.json({
      phases: MIGRATION_PHASES,
      targets: IMPORT_TARGET_SCHEMAS.map(s => ({
        id: s.id,
        label: s.label,
        category: s.category,
        phase: s.phase,
        phaseLabel: s.phaseLabel,
        description: s.description,
        templateUrl: s.templateUrl,
        importPagePath: s.importPagePath,
        fieldCount: s.fields.length,
        maxRows: s.maxRows,
      })),
    });
  });

  app.get("/api/data-migration/target/:id", ...requireMigration, (req, res) => {
    const schema = getImportTargetSchema(req.params.id);
    if (!schema) return res.status(404).json({ message: "ไม่พบประเภทข้อมูล" });
    res.json(schema);
  });

  app.get("/api/data-migration/template/:id", ...requireMigration, (req, res) => {
    const schema = getImportTargetSchema(req.params.id);
    if (!schema) return res.status(404).json({ message: "ไม่พบประเภทข้อมูล" });
    const headers = schema.fields.map(f => f.header);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    XLSX.utils.book_append_sheet(wb, ws, "ข้อมูล");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="template_${schema.id}.xlsx"`);
    res.send(Buffer.from(buf));
  });

  app.get("/api/data-migration/profiles", ...requireMigration, async (req, res) => {
    try {
      const companyId = Number(req.query.companyId);
      const targetType = req.query.targetType as string | undefined;
      const conditions: any[] = [];
      if (companyId) conditions.push(eq(importMappingProfiles.companyId, companyId));
      if (targetType) conditions.push(eq(importMappingProfiles.targetType, targetType));
      const rows = await db.select().from(importMappingProfiles)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(importMappingProfiles.updatedAt));
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/data-migration/profiles", ...requireMigration, async (req, res) => {
    try {
      const user = (req as any).user;
      const { companyId, targetType, name, headerRow, sheetName, columnMapping, transformRules } = req.body;
      if (!targetType || !name) return res.status(400).json({ message: "targetType และ name จำเป็น" });
      const [row] = await db.insert(importMappingProfiles).values({
        companyId: companyId ? Number(companyId) : null,
        targetType,
        name,
        headerRow: headerRow ? Number(headerRow) : 1,
        sheetName: sheetName || null,
        columnMapping: columnMapping || {},
        transformRules: transformRules || {},
        createdBy: user?.id || null,
      }).returning();
      res.status(201).json(row);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.put("/api/data-migration/profiles/:id", ...requireMigration, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { name, headerRow, sheetName, columnMapping, transformRules } = req.body;
      const [row] = await db.update(importMappingProfiles).set({
        ...(name != null ? { name } : {}),
        ...(headerRow != null ? { headerRow: Number(headerRow) } : {}),
        ...(sheetName !== undefined ? { sheetName } : {}),
        ...(columnMapping != null ? { columnMapping } : {}),
        ...(transformRules != null ? { transformRules } : {}),
        updatedAt: new Date(),
      }).where(eq(importMappingProfiles.id, id)).returning();
      if (!row) return res.status(404).json({ message: "ไม่พบโปรไฟล์" });
      res.json(row);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.delete("/api/data-migration/profiles/:id", ...requireMigration, async (req, res) => {
    try {
      await db.delete(importMappingProfiles).where(eq(importMappingProfiles.id, Number(req.params.id)));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/data-migration/analyze", ...requireMigration, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "ไม่พบไฟล์" });
      const targetType = req.body.targetType as string;
      if (!targetType) return res.status(400).json({ message: "กรุณาเลือกประเภทข้อมูลปลายทาง" });
      const result = analyzeUpload(
        req.file.buffer,
        req.file.originalname,
        targetType,
        {
          headerRow: Number(req.body.headerRow) || 1,
          sheetName: req.body.sheetName || undefined,
        },
      );
      res.json(result);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.post("/api/data-migration/transform", ...requireMigration, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "ไม่พบไฟล์" });
      const targetType = req.body.targetType as string;
      if (!targetType) return res.status(400).json({ message: "กรุณาเลือกประเภทข้อมูลปลายทาง" });

      let columnMapping: Record<string, string | null> = {};
      try {
        columnMapping = JSON.parse(req.body.columnMapping || "{}");
      } catch {
        return res.status(400).json({ message: "columnMapping ไม่ถูกต้อง" });
      }

      let transformRules = {};
      try {
        transformRules = JSON.parse(req.body.transformRules || "{}");
      } catch { /* empty */ }

      const result = transformUpload(
        req.file.buffer,
        req.file.originalname,
        targetType,
        columnMapping,
        transformRules,
        {
          headerRow: Number(req.body.headerRow) || 1,
          sheetName: req.body.sheetName || undefined,
        },
      );

      res.json({
        ...result,
        preview: result.preview.slice(0, 200),
        previewTruncated: result.preview.length > 200,
      });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  app.post("/api/data-migration/export", ...requireMigration, upload.single("file"), async (req: any, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: "ไม่พบไฟล์" });
      const targetType = req.body.targetType as string;
      const schema = getImportTargetSchema(targetType);
      if (!schema) return res.status(400).json({ message: "ประเภทข้อมูลไม่ถูกต้อง" });

      let columnMapping: Record<string, string | null> = {};
      try {
        columnMapping = JSON.parse(req.body.columnMapping || "{}");
      } catch {
        return res.status(400).json({ message: "columnMapping ไม่ถูกต้อง" });
      }

      let transformRules = {};
      try {
        transformRules = JSON.parse(req.body.transformRules || "{}");
      } catch { /* empty */ }

      const { outputRows } = transformUpload(
        req.file.buffer,
        req.file.originalname,
        targetType,
        columnMapping,
        transformRules,
        {
          headerRow: Number(req.body.headerRow) || 1,
          sheetName: req.body.sheetName || undefined,
        },
      );

      const validRows = outputRows.filter(r =>
        schema.fields.some(f => r[f.header]?.trim()),
      );

      const outBuf = buildOutputWorkbook(schema, validRows.length ? validRows : outputRows);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename="etaxerp_${schema.id}_${Date.now()}.xlsx"`);
      res.send(outBuf);
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  /** Commit MES work orders from transformed rows (JSON body) */
  app.post("/api/data-migration/commit/mes-work-orders", ...requireMigration, async (req, res) => {
    try {
      const { companyId, rows } = req.body;
      if (!companyId || !Array.isArray(rows) || !rows.length) {
        return res.status(400).json({ message: "companyId และ rows จำเป็น" });
      }
      const user = (req as any).user;
      const created: any[] = [];
      const errors: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const productName = r["ชื่อผลิตภัณฑ์"] || r.productName || "";
        const quantity = Number(r["จำนวนที่ผลิต"] || r.quantity || 1);
        if (!productName) {
          errors.push(`แถว ${i + 1}: ไม่มีชื่อผลิตภัณฑ์`);
          continue;
        }
        try {
          const today = new Date();
          const yy = String(today.getFullYear()).slice(2);
          const mm = String(today.getMonth() + 1).padStart(2, "0");
          const dd = String(today.getDate()).padStart(2, "0");
          const woNo = (r["เลขที่ใบสั่งผลิต"] || r.woNo || "").trim() ||
            `WO${yy}${mm}${dd}${String(created.length + 1).padStart(4, "0")}`;

          const [wo] = await db.insert(mesWorkOrders).values({
            companyId: Number(companyId),
            woNo,
            productName,
            model: (r["รุ่น"] || r.model || "").trim() || null,
            quantity: quantity > 0 ? quantity : 1,
            status: "draft",
            notes: [r["แบรนด์"] || r.brand, r["หมายเหตุ"] || r.notes].filter(Boolean).join(" | ") || null,
            createdBy: user?.id || null,
            createdByName: user?.fullName || user?.username || null,
          }).returning();
          created.push(wo);
        } catch (e: any) {
          errors.push(`แถว ${i + 1}: ${e.message}`);
        }
      }

      res.json({ created: created.length, workOrders: created, errors });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  /** Commit MES units + optional start production */
  app.post("/api/data-migration/commit/mes-units", ...requireMigration, async (req, res) => {
    try {
      const { companyId, rows, autoStart } = req.body;
      if (!companyId || !Array.isArray(rows) || !rows.length) {
        return res.status(400).json({ message: "companyId และ rows จำเป็น" });
      }

      const created: any[] = [];
      const errors: string[] = [];
      const woCache = new Map<string, number>();

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const masterQr = (r["Master QR Code"] || r.masterQr || "").trim();
        if (!masterQr) {
          errors.push(`แถว ${i + 1}: ไม่มี Master QR`);
          continue;
        }

        const woNo = (r["เลขที่ใบสั่งผลิต"] || r.woNo || "").trim();
        let workOrderId: number | null = null;

        if (woNo) {
          if (!woCache.has(woNo)) {
            const [existing] = await db.select().from(mesWorkOrders)
              .where(and(eq(mesWorkOrders.companyId, Number(companyId)), eq(mesWorkOrders.woNo, woNo)));
            if (existing) woCache.set(woNo, existing.id);
          }
          workOrderId = woCache.get(woNo) || null;
        }

        if (!workOrderId) {
          const productName = (r["ชื่อผลิตภัณฑ์"] || r.productName || "ย้ายข้อมูล").trim();
          const newWoNo = woNo || `WO-IMP-${Date.now()}-${i}`;
          try {
            const [wo] = await db.insert(mesWorkOrders).values({
              companyId: Number(companyId),
              woNo: newWoNo,
              productName,
              model: (r["รุ่น"] || r.model || null),
              quantity: 1,
              status: autoStart ? "in_progress" : "draft",
              notes: "นำเข้าจากศูนย์ย้ายข้อมูล",
            }).returning();
            workOrderId = wo.id;
            woCache.set(newWoNo, wo.id);
          } catch (e: any) {
            errors.push(`แถว ${i + 1}: สร้าง WO ไม่ได้ — ${e.message}`);
            continue;
          }
        }

        const unitNo = Number(r["ลำดับหน่วย"] || r.unitNo || created.length + 1);
        const status = (r["สถานะ"] || r.status || "pending").toLowerCase();

        try {
          const [unit] = await db.insert(mesUnits).values({
            companyId: Number(companyId),
            workOrderId: workOrderId!,
            unitNo,
            masterQr,
            currentProcess: status === "completed" ? 7 : 0,
            status: status === "completed" ? "completed" : status === "shipped" ? "completed" : "pending",
          }).onConflictDoNothing().returning();
          if (unit) created.push(unit);
        } catch (e: any) {
          errors.push(`แถว ${i + 1}: ${e.message}`);
        }
      }

      res.json({ created: created.length, units: created, errors });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/data-migration/commit/mes-assembly-parts", ...requireMigration, async (req, res) => {
    try {
      const { companyId, rows } = req.body;
      if (!companyId || !Array.isArray(rows)) {
        return res.status(400).json({ message: "companyId และ rows จำเป็น" });
      }

      let created = 0;
      const errors: string[] = [];

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const masterQr = (r["Master QR Code"] || r.masterQr || "").trim();
        const partQr = (r["QR ชิ้นส่วน"] || r.partQr || "").trim();
        const partType = (r["ประเภทชิ้นส่วน"] || r.partType || "cell").toLowerCase();

        if (!masterQr || !partQr) {
          errors.push(`แถว ${i + 1}: ข้อมูลไม่ครบ`);
          continue;
        }

        const [unit] = await db.select().from(mesUnits).where(eq(mesUnits.masterQr, masterQr));
        if (!unit) {
          errors.push(`แถว ${i + 1}: ไม่พบ Master QR ${masterQr}`);
          continue;
        }

        if (partType === "cell" || partType.includes("cell") || partType.includes("เซลล์")) {
          try {
            await db.insert(mesCellAssignments).values({
              unitId: unit.id,
              cellSerial: partQr,
              assignedByName: r["รหัสพนักงาน"] || r.employeeCode || "import",
            }).onConflictDoNothing();
            created++;
          } catch (e: any) {
            errors.push(`แถว ${i + 1}: ${e.message}`);
          }
        } else {
          errors.push(`แถว ${i + 1}: ประเภท ${partType} — บันทึก cell ได้แล้ว (BMS/Screen log ใน process ภายหลัง)`);
        }
      }

      res.json({ created, errors });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });
}
