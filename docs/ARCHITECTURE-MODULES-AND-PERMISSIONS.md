# สถาปัตยกรรมโมดูล แพ็ก และสิทธิ์

อัปเดต: พฤษภาคม 2026 — ช่วง 1–4

เอกสารนี้รวบรวมการออกแบบจากการคุยกับทีม: แยกขายโมดูล, สิทธิ์, HR, และการตั้งค่าที่ไม่ทับกันเมื่อซื้อทีละแพ็ก

---

## 1. คำจำกองความหมาย

| คำ | ความหมาย |
|----|----------|
| **แพ็กบัญชี** | ขาย · ซื้อ · การเงิน · คู่ค้า · สินค้า · สมุดรายวัน/งบ (`sales`, `purchases`, `finance`, `contacts`, `inventory`, `accounting`, `reports`) |
| **Platform** | องค์กร, ผู้ใช้, โปรไฟล์ (`platform`, `settings`, `dashboard`) — ทุกแพ็กที่ขาย |
| **ช่องทาง (Channel)** | `pos`, `ecommerce` — หน้างานขาย ไม่ใช่แพ็กชื่อ "Sales" |
| **สิทธิ์ระบบ (Access role)** | `admin`, `manager`, `accountant`, `employee` — ไม่ใช่ชื่อตำแหน่งงาน |
| **ตำแหน่งงาน (HR)** | นักบัญชี, เซลส์, แมส — อยู่ทะเบียนพนักงาน (ช่วง 3) |

**ไม่ขายแพ็กชื่อ `sales` แยก** — เมนูขาย B2B เป็นส่วนหนึ่งของแพ็กบัญชี

---

## 2. โค้ดอ้างอิง

| ไฟล์ | หน้าที่ |
|------|--------|
| `shared/module-catalog.ts` | แพ็ก, ขยาย `enabled_modules`, กฎแท็บ Settings |
| `shared/permissions.ts` | โมดูล role, เมนู, sub-module |
| `server/route-middleware.ts` | `requireModule`, `requireAccountingLedger`, แพ็ก tenant |
| `server/module-access.ts` | ตรวจแพ็กมี `accounting` สำหรับลงสมุด |
| `server/route-helpers.ts` | `createAutoJournalEntry` — ข้ามถ้าไม่มีแพ็กบัญชี |
| `server/routes/core-routes.ts` | `GET /api/permissions/me` + `capabilities.accountingLedger` |
| `client/src/components/settings-tabs.tsx` | กรองแท็บตามแพ็ก |
| `shared/module-routing.ts` | แมป URL → module key, path ยกเว้น guard |
| `client/src/components/module-route-guard.tsx` | redirect หน้าโมดูลนอกแพ็ก |
| `client/src/components/pack-upgrade-wizard.tsx` | wizard เมื่อแพ็กมีโมดูลใหม่ |
| `client/src/pages/module-unavailable.tsx` | หน้า “ไม่มีสิทธิ์โมดูล” |

---

## 3. แพ็กสินค้า (preset)

ใส่ใน `subscription_plans.enabled_modules` เป็น array หรือใช้ key แพ็กแล้วขยายอัตโนมัติ:

| Key ใน DB | ได้โมดูล |
|-----------|----------|
| `accounting-business` หรือ `business` | Platform + แพ็กบัญชีเต็ม |
| `hr-starter` | Platform + `hr` |
| `pos-starter` | Platform + `pos` + `contacts` + `inventory` |
| `ecommerce-starter` | Platform + `ecommerce` + `contacts` + `inventory` |

ฟังก์ชัน `expandEnabledModules()` ใน `module-catalog.ts` ขยาย alias และใส่ `platform` / `settings` / `dashboard` ให้

**ค่า `null` หรือว่าง** = ไม่จำกัดแพ็ก (พฤติกรรมเดิม — local dev / enterprise)

---

## 4. ชั้นสิทธิ์ (3 ชั้น)

1. **แพ็ก tenant** — `enabled_modules` + `expandEnabledModules`
2. **Role / sub-module** — `role_permissions`, `user_sub_permissions`
3. **ขอบเขตบริษัท** — `allowedCompanyIds`, `isPrimary`

---

## 5. การตั้งค่า (ไม่ทับเมื่อซื้อทีละแพ็ก)

- ข้อมูลหลัก **ต่อ 1 company**: บริษัท, `document_settings`, payment methods (**แยก `receive` / `pay`** — บัญชีธนาคารรับกับจ่ายไม่ร่วมกัน)
- แท็บ **Settings** แสดงตาม `SETTINGS_TAB_RULES` + แพ็กที่ซื้อ
- ซื้อบัญชีก่อน → ตั้งค่าเอกสาร/สิทธิ → ซื้อ POS ทีหลัง → เติมแค่ส่วน POS ใน `document_settings` ไม่ลบของเดิม

---

## 6. ลำดับ implement ถัดไป

| ช่วง | เนื้อหา |
|------|---------|
| **1 (เสร็จ)** | `module-catalog`, กรอง Settings, เอกสารนี้ |
| **2 (เสร็จ)** | ลงบัญชีต้องมี `accounting`: `requireAccountingLedger`, payroll journal, `createAutoJournalEntry` (POS/eCom) |
| **3 (เสร็จ)** | `job_positions`, แท็บตำแหน่งงาน, ทะเบียนพนักงาน, หน้าผู้ใช้ (ซ่อน cashier, ป้ายบทบาท, แบนเนอร์อัปเกรดแพ็ก) |
| **4 (เสร็จ)** | Route guard, wizard แพ็ก, sidebar กรองตามแพ็ก×role, prefix routing (`/hr/`, `/sales/` ฯลฯ) |

---

## 7. Deploy production

- เปลี่ยน `enabled_modules` หรือ logic สิทธิ → กระทบ tenant บน server นั้น — **ไม่ลบข้อมูล**
- แนะนำสำรอง DB + ทดบน local ก่อน
- แพ็กใหญ่ควรทดบน instance แยก (`etaxcenter`) ก่อนทับ production เดิม

## 8. ตำแหน่งงาน vs สิทธิ์ระบบ (ช่วง 3)

| ชั้น | ที่เก็บ | ตัวอย่าง |
|------|--------|---------|
| **สิทธิ์เข้าระบบ** | `users.role` | admin, manager, accountant, employee |
| **ตำแหน่งงาน HR** | `job_positions` + `employees.job_position_id` | นักบัญชี, เซลส์, แม่บ้าน |

- API: `GET/POST/PATCH/DELETE /api/job-positions`, `POST /api/job-positions/seed-defaults`
- UI: การตั้งค่า → แผนก/สาขา → แท็บ **ตำแหน่งงาน**; ทะเบียนพนักงานเลือกจากรายการ
- **cashier** เลิกแนะนำเป็นบทบาทผู้ใช้ — ใช้ `employee` + สิทธิเมนู POS; ผู้ใช้เก่าที่เป็น cashier ยังแสดงได้
- หน้าสิทธิ์ผู้ใช้: แบนเนอร์เมื่อแพ็ก HR/POS ไม่มีบัญชี

## 9. Route guard & wizard (ช่วง 4)

- Sidebar กรองอยู่แล้วผ่าน `permissions/me` → `modules` (แพ็ก × role)
- **Guard:** `ModuleRouteGuard` — เข้า URL ตรงๆ โดยไม่มีโมดูล → `/module-unavailable?module=...`
- **Wizard:** `PackUpgradeWizard` — admin/manager เห็นโมดูลใหม่ในแพ็ก (เทียบ localStorage) → ลิงก์ไปตั้งสิทธิผู้ใช้
- **API:** `enabledModules` ใน `GET /api/permissions/me` (แพ็ก tenant หลังขยาย)

## 10. ลงสมุดรายวัน (ช่วง 2)

- ต้องมีโมดูล `accounting` ในแพ็ก tenant (`tenantHasAccountingLedger`)
- **API:** `POST /api/payroll-records/journal` ใช้ `requireAccountingLedger()`
- **อัตโนมัติ:** POS / eCommerce เรียก `createAutoJournalEntry` — คืน `skipped: true` พร้อมข้อความแทน error
- **UI:** `GET /api/permissions/me` → `capabilities.accountingLedger` (ซ่อนปุ่มลงบัญชีเงินเดือนเมื่อเป็น `false`)
- Local / แพ็กว่าง (`enabled_modules` null) = อนุญาตเหมือนเดิม

ดูเพิ่ม: `แผนแยกโมดูลและการพัฒนา.md`, `LOCAL-INSTANCE.md`
