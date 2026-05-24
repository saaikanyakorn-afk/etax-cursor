# งานค้าง / Backlog (อัปเดต 2026-05-22)

เอกสารนี้รวบรวมงานที่ **วางแผนแล้วแต่ยังไม่ทำ** หรือ **คุยแล้วแก้บางส่วน** — ไม่ใช่รายการที่เสร็จแล้ว

**รายงาน audit ล่าสุด:** [`docs/AUDIT-REPORT-2026-05-22.md`](./AUDIT-REPORT-2026-05-22.md)

---

## UI เอกสารซื้อ — รายการสินค้า

| งาน | สถานะ |
|-----|--------|
| AP / PO / PR ชื่อสินค้าเหมือนขาย (`resize-y`, 2 บรรทัด) | ✅ ทำแล้ว (dev) |
| รวม component ตารางรายการ (`DocumentProductLinesTable`) | ⏳ แนะนำภายหลัง — ลด copy-paste 11 หน้า |

---

## P0 — คู่มือการใช้งานแบบละเอียด

**สถานะ:** ✅ เริ่มแล้ว — โฟลเดอร์ `docs/user-guide/` (P0: checklist, firm import, COA, สูตร, สต๊อก) — ยังขยาย P1–P3 ต่อได้

**เป้าหมาย:** ไม่ใช่แค่สารบัญเมนู — ต้องมีลำดับ “วันแรกทำอะไร → ต่อไปทำอะไร” และวิธีใช้ทีละหน้าจอ

**โครงที่เสนอ (เมื่อเริ่มทำ):**

```
docs/user-guide/
  00-README.md
  01-first-week-checklist.md
  03-accounting-firm/bulk-import-excel.md
  04-accounting-core/chart-of-accounts.md
  04-accounting-core/accounting-formulas.md
  ...
```

**ช่วงเนื้อหา:**

| ช่วง | เนื้อหา | เงื่อนไขเริ่ม |
|------|---------|--------------|
| P0 | สัปดาห์แรก + นำเข้าลูกค้า Excel + ผัง/สูตร | flow ลูกค้าสำนักงาน lock |
| P1 | ขาย ซื้อ การเงิน สมุดรายวัน | เมนู modular เสร็จ |
| P2 | HR, eCom, POS, ร้านอาหาร | ตามแพ็กที่ขาย |
| P3 | FAQ / troubleshooting | จาก support จริง |

**อ้างอิงโค้ดเมื่อเขียน:** `shared/permissions.ts`, `module-catalog.ts`, ป้าย dashboard ลูกค้า, ปุ่ม seed/validate สูตร

---

## บัญชี / ลูกค้าสำนักงาน (คุยแล้ว — บางส่วนทำแล้ว)

| งาน | สถานะ | หมายเหตุ |
|-----|--------|----------|
| Seed สูตรครบตามประเภทธุรกิจ (ร้านอาหาร, สำนักงานบัญชี, eCom) | ✅ ทำแล้ว (dev) | `accounting-formula-scope.ts`, seed API, หน้าสูตร |
| ปุ่มสร้างสูตรมาตรฐาน + กรองสูตรตามธุรกิจ | ✅ ทำแล้ว (dev) | `/accounting/formulas`, `/coa` |
| ป้าย dashboard แยก รอผัง / รอสูตร / พร้อม | ✅ ทำแล้ว (dev) | `formulaCount` ใน `getFirmClients` |
| **ตั้งบัญชีหลังนำเข้า Excel** (ผัง+สูตร) | ✅ ทำแล้ว (dev) | bulk สูงสุด 100 ราย/ครั้ง + tenant check |
| **ความปลอดภัย API ตั้งบัญชี** | ✅ audit 22/5 | `getFirmClientForTenant` — กันข้าม tenant |
| **แก้ไขลูกค้า — เลือกผัง template** | ✅ ทำแล้ว (dev) | `client-form.tsx` + `POST .../apply-accounting-setup` |
| **Seed สูตร/ผังแบบ batch หลัง import จำนวนมาก** | ⚠️ จำกัด | 100 ราย/ครั้ง sync — เกินนั้นควร background job ภายหลัง |
| Seed ผัง+สูตรตอน register ผู้ใช้ใหม่ | ⏳ ยังไม่ทำ | register ยังไม่ auto |
| Auto journal fallback จาก DEFAULT ในโค้ด | ❌ ตั้งใจไม่ทำ | ใช้เฉพาะสูตรใน DB |

---

## คลังสินค้า / สต๊อก (คุยแล้ว — แก้บางส่วน)

| งาน | สถานะ | หมายเหตุ |
|-----|--------|----------|
| AP/IV บันทึก `warehouse_id` ตอน PATCH | ✅ แก้แล้ว (dev) | `purchase-routes`, ฟอร์มขาย |
| หลังบันทึก AP ไม่ต้อง F5 ที่รายการสินค้า/คลัง | ✅ แก้แล้ว (dev) | `invalidate-inventory-queries.ts` |
| Label `goods_in` บนสต๊อกการ์ด | ✅ แก้แล้ว (dev) | `stock-card.tsx` |
| **สต๊อกการ์ดแยกตามคลัง** | ✅ ทำแล้ว (dev) | `warehouse_id` บน `stock_movements` + กรองที่สต๊อกการ์ด; movement เก่าไม่มีคลัง |
| **รวมการตั้งค่าสต๊อก 2 ที่** | 📝 อธิบายในคู่มือ | หน้า `inventory-triggers` รวม policy แล้ว — ดู `docs/user-guide/05-inventory/stock-settings.md` |
| เอกสารอธิบาย: ทริกเกอร์ ≠ สต๊อกการ์ด | ✅ | `docs/user-guide/05-inventory/stock-settings.md` |
| นำเข้าเปิดยอด: ชื่อคลังอยู่ใน note movement | ⚠️ จำกัด | สต๊อกการ์ดรวมทั้งบริษัท |

**การตั้งค่าที่เกี่ยวข้อง (มีในระบบแล้ว):**

- ตั้งค่า → ข้อมูลบริษัท → **แหล่งตัดสต๊อก** (`stockEntrySource`: GR vs AP)
- ตั้งค่า → **ทริกเกอร์สต๊อก** (`/settings/inventory-triggers`) — `purchase_invoice_stock` ฯลฯ
- บริษัท → `inventoryAccountingMethod` (`none` / `periodic` / `perpetual`) — กระทบบัญชีสินค้า

---

## แยกโมดูล / โครงสร้าง (จาก `แผนแยกโมดูลและการพัฒนา.md`)

| งาน | สถานะ |
|-----|--------|
| `requireModule` ครบทุก API route | ⏳ ยังไม่ครบ — data-migration ใส่ `tax-tools` แล้ว |
| ซ่อนเมนูตามแพ็กครบทุกจุด | ⏳ ยังไม่ครบ |
| Deploy แบรนด์ ETAXCENTER แยก production | ⏳ ยังไม่ทำ |
| Sync / merge งาน `replit.dev` → `dev.etaxerp` | ⏳ บางส่วน (MES, import ดึงแล้ว) |
| Push โค้ดขึ้น `etax-cursor` GitHub | ⏳ รอสิทธิ์/อนุมัติ |

---

## อื่นๆ ที่คุยแต่ยังไม่ลงมือ

| หัวข้อ | สถานะ |
|--------|--------|
| MES แบตเตอรี่ traceability ครบ spec ลูกค้า | ⏳ มีโครง ~40–55% |
| ศูนย์ย้ายข้อมูล (Tax Tools) — ขยาย target/import | ⏳ มี hub แล้ว ขยายต่อได้ |
| รวมตั้งค่าวันที่ (general_settings vs document_settings) | ⏳ คุยแล้ว — UI วันที่อยู่ที่เอกสารเป็นหลัก |
| LINE เอกสาร archive บริษัทหลัก | ✅ แก้ในรอบก่อน (ตรวจบน production อีกครั้ง) |

---

## วิธีอัปเดตไฟล์นี้

เมื่อปิดงาน: ย้ายแถวไปส่วน “เสร็จแล้ว” ใน commit message หรือลบออกจากตาราง  
เมื่อเริ่มคู่มือ: สร้าง `docs/user-guide/` ตาม P0 ด้านบน
