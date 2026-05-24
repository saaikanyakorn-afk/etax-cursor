# รายงาน Audit — 22 พ.ค. 2026

สรุปการตรวจตาม checklist ก่อนเทส/พุช production

---

## 1. TypeScript / Lint

- รัน `npx tsc --noEmit` — **มี error หลายร้อยรายการที่มีอยู่ก่อนแล้ว** (App.tsx route props, jsqr, document-renderer ฯลฯ)
- **แก้แล้วในรอบนี้:** คอมเมนต์ `*/` ใน `shared/import-target-schemas.ts` ทำให้ parse พัง
- โค้ดที่แก้ใน session นี้ (firm, purchase line UI, stock) — **ไม่มี lint error ในไฟล์ที่แก้**

**แนะนำ:** แยก PR แก้ tsc ทั้งโปรเจกต์ — ไม่บล็อกการเทสฟีเจอร์ที่แก้

---

## 2. บัญชี / ลูกค้าสำนักงาน

| รายการ | สถานะ |
|--------|--------|
| `applyAccountingSetupForCompany` — seed ผัง+สูตรไม่ทับ | ✅ |
| `POST .../apply-accounting-setup` | ✅ |
| `POST .../bulk-accounting-setup` (สูงสุด 100) | ✅ |
| ป้าย dashboard + ปุ่ม bulk / แก้ไขลูกค้า | ✅ |
| **Tenant isolation** บน API ตั้งบัญชี | ✅ แก้รอบนี้ (`getFirmClientForTenant`) |
| Bug `acc.length` บน bulk (destructure ผิด) | ✅ แก้แล้ว |
| `GET /api/accounting-formulas/available` ไม่มี `requireModule` | ✅ แก้รอบนี้ |

---

## 3. คลัง / สต๊อก

| รายการ | สถานะ |
|--------|--------|
| `warehouse_id` บน `stock_movements` + migration | ✅ |
| AP POST/PATCH บันทึก `warehouseId` | ✅ |
| `sale_deduct` ส่ง `warehouseId` ใน `adjustStock` | ✅ |
| สต๊อกการ์ดกรองคลัง | ✅ |
| Movement เก่าไม่มี `warehouse_id` | ⚠️ คงเดิม — แสดงใน「ทุกคลัง」เท่านั้น |

---

## 4. Module guards

| รายการ | สถานะ |
|--------|--------|
| Firm routes ใช้ `requireModule("firm-mgmt")` | ✅ |
| Data migration API | ✅ แก้รอบนี้ — `requireModule("tax-tools")` |
| ครบทุก route ในโปรเจกต์ | ⏳ ยังไม่ — ดู `docs/ARCHITECTURE-MODULES-AND-PERMISSIONS.md` ช่วง 4 |
| Client `ModuleRouteGuard` | ✅ มีแล้ว — บาง path ยกเว้นใน `module-routing.ts` |

---

## 5. UI เอกสารซื้อ (รายการสินค้า)

| รายการ | สถานะ |
|--------|--------|
| AP / PO / PR — ชื่อสินค้า `resize-y` + 2 บรรทัด เหมือนขาย | ✅ |
| ปุ่มคัดลอก/ลบ + ความสูงช่อง `h-9` | ✅ |

---

## 6. คู่มือ / Backlog

- `docs/user-guide/` P0 — ✅ มีแล้ว
- `docs/BACKLOG-PENDING.md` — อัปเดตตามรอบ audit

---

## แนะนำเทสก่อนพุช (ลำดับ)

1. สลับบริษัทลูกค้าสำนักงาน → AP ยาว 2 บรรทัด / ลากยืดชื่อสินค้า
2. Dashboard firm → เลือก 2–3 ลูกค้า → ตั้งผัง+สูตร bulk
3. AP บันทึก + สต๊อกการ์ดกรองคลัง
4. `/accounting/formulas` → สร้างสูตรมาตรฐาน → ออก IV/TIV ดู auto journal
