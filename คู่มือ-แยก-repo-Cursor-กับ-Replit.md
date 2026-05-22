# คู่มือ IT — แยก Repo Cursor กับ Replit (ให้พี่ทรายทำ)

อธิบายโดย **พี่ช้าง** — Cursor อ่านโค้ดจาก Replit ได้ แต่ Replit **มองไม่เห็น** repo ของ Cursor

> **ขอบเขต repo นี้ = งานข้อ 1 เท่านั้น** (แก้/ปรับปรุงโค้ดที่ Replit AI เขียน)  
> แอปแบรนด์ใหม่ (งานข้อ 2–3) = **repo อื่นในอนาคต** — อย่าปนกัน

---

## ภาพรวม (เข้าใจง่าย)

```
┌─────────────────────┐         pull / read only          ┌─────────────────────┐
│  github-replit.dev   │ ────────────────────────────────► │  repo ของ Cursor     │
│  (Kai / Replit push) │                                   │  (private — พี่ทราย)  │
└─────────────────────┘                                   └──────────┬──────────┘
         ▲                                                              │
         │ push เท่านั้น                                                 │ push เท่านั้น
         │                                                              ▼
   ┌─────┴─────┐                                              พี่ทราย + Cursor
   │  Replit   │                                              (ไม่มี Replit ใน repo นี้)
   └───────────┘
```

**กฎสำคัญ**
- Replit เชื่อมแค่ **`saaikanyakorn-afk/replit.dev`**
- Cursor ทำงานใน **repo ใหม่ (private)** — ไม่ใส่ Replit เป็น collaborator
- Cursor **ดึง (pull)** จาก `replit.dev` ได้ · **ไม่ push** กลับไป `replit.dev` (ยกเว้นพี่ช้างสั่ง)

---

## ขั้นที่ 1 — พี่ทรายสร้าง repo ใหม่บน GitHub

1. เข้า https://github.com/new (org: `saaikanyakorn-afk`)
2. ชื่อ repo: **`etax-replit-fix`**  
   URL: https://github.com/saaikanyakorn-afk/etax-replit-fix.git
3. เลือก **Private**
4. **ไม่** ติ๊ก “Add a README” ถ้าจะ clone จาก replit.dev ทับ
5. สร้าง repo

**อย่าเชิญ** Replit bot / Kai account / Deploy key ของ Replit เข้า repo นี้

**เชิญได้:** พี่ทราย, พี่ช้าง, บัญชีที่ใช้ push จาก Cursor

---

## ขั้นที่ 2 — โคลนลงเครื่อง (ครั้งแรก)

บนเครื่องที่เปิด Cursor (PowerShell หรือ Git Bash):

```bash
# โฟลเดอร์ใหม่ — อย่าใช้โฟลเดอร์ Replit
cd c:\Users\saai\projects

# ดึงโค้ดล่าสุดจาก Replit มาเป็นฐาน
git clone https://github.com/saaikanyakorn-afk/replit.dev.git etax-replit-fix
cd etax-replit-fix

# ชี้ push ไป repo งานที่ 1 เท่านั้น
git remote rename origin replit-readonly
git remote add origin https://github.com/saaikanyakorn-afk/etax-replit-fix.git

git push -u origin main
```

จากนี้:
- `replit-readonly` = อ่านจาก Replit
- `origin` = repo ของ Cursor (push ที่นี่)

---

## ขั้นที่ 3 — เปิดใน Cursor

1. Cursor → **File → Open Folder** → `c:\Users\saai\projects\etax-replit-fix`
2. ต้นแชททุกครั้ง (copy ให้ agent):

```
งานนี้ = repo etax-replit-fix (งานที่ 1) เท่านั้น
อ่าน replit.dev ผ่าน: git fetch replit-readonly && git merge replit-readonly/main
ห้าม push ไป replit.dev โดยไม่มีพี่ช้างอนุมัติ
```

---

## ขั้นที่ 4 — ดึงโค้ดใหม่จาก Replit (ทุกครั้งที่ Kai อัปเดต)

```bash
cd c:\Users\saai\projects\etax-replit-fix
git fetch replit-readonly
git merge replit-readonly/main
# แก้ conflict ถ้ามี แล้ว commit
git push origin main
```

หรือสั่ง Cursor: *“ดึงโค้ดล่าสุดจาก replit-readonly แล้วสรุปว่าเปลี่ยนอะไร”*

---

## ขั้นที่ 5 — ส่งงานกลับให้ Replit เทส (เมื่อพร้อม)

Replit **ไม่เห็น** repo Cursor — ต้องส่งทางอื่น:

| วิธี | เมื่อไหร่ |
|-----|----------|
| พี่ช้าง merge / push จาก Cursor repo → `replit.dev` | รอบที่ตกลงให้ขึ้น Replit |
| Zip ไฟล์ที่แก้ → ให้ Kai วางทับ | ด่วน / ไม่มี git บน Replit |
| Cherry-pick commit เฉพาะไฟล์ | พี่ช้างทำ |

**ปกติ:** Cursor แก้ใน repo ใหม่ → พี่ทรายเทสบน Replit หลังพี่ช้าง sync ไป `replit.dev`

---

## ขั้นที่ 6 — ตรวจว่า Replit มองไม่เห็น repo Cursor

- [ ] Repo Cursor เป็น **Private**
- [ ] ใน GitHub → Settings → Collaborators → **ไม่มี** Replit / Kai service account
- [ ] บน Replit project → Git remote ชี้แค่ `replit.dev` (ไม่ชี้ repo Cursor)
- [ ] ไม่ใส่ PAT ของ repo Cursor ใน Replit Secrets

---

## สรุป repo ทั้งระบบ (อัปเดตโดยพี่ช้าง)

| Repo | สถานะ | หมายเหตุ |
|------|--------|----------|
| `replit.dev` | **ใช้งาน** | Kai / Replit push ที่นี่ |
| **repo Cursor ใหม่ (private)** | **จะสร้าง** | Cursor / พี่ทราย — Replit **ไม่เห็น** |
| `dev.etaxerp` | **ไม่ใช้แล้ว** | ทั้ง Replit และ Cursor **ทำเหมือนไม่เคยมี repo นี้** — พี่ช้างมีแผนอื่น |
| `etaxcenter` | production | พี่ช้างจัดการ manual (cherry-pick ฯลฯ) |

### การรวมโค้ด Cursor → Replit (พี่ช้าง — ข้อ 4–5)

- พี่ช้าง **อัปเดตมือ** ว่า Cursor แก้/ปรับปรุงอะไร ลงในโค้ดที่ Replit AI เขียน
- **ไม่บอก Replit** ว่ามี agent อื่น — ถือว่าเป็นการแก้ของพี่ช้างเอง
- วิธี sync Cursor → Replit (merge / zip / cherry-pick) — **พี่ช้างตัดสินใจทีหลัง**

### สำหรับ Cursor agent

- ห้ามอ้าง `dev.etaxerp` ใน workflow ปกติ
- ห้าม push `replit.dev` โดยไม่มีพี่ช้างสั่ง
- Production: ยังเป็นเรื่องพี่ช้างเท่านั้น

---

## โฟลเดอร์ `dev.etaxerp` บนเครื่องนี้

โฟลเดอร์นี้เป็น **งานค้างในเครื่อง** จนกว่าจะย้ายไป repo Cursor ใหม่ — **ไม่ sync ไป `dev.etaxerp` บน GitHub**

---

## ข้อความสั้นให้ส่งพี่ทราย (copy)

> พี่ทรายครับ — พี่ช้างขอให้แยก repo แบบนี้:
> 1. Repo แล้ว: https://github.com/saaikanyakorn-afk/etax-replit-fix.git
> 2. Clone จาก replit.dev มาใส่ repo ใหม่
> 3. เปิดโฟลเดอร์นั้นใน Cursor แทนโฟลเดอร์เก่า
> 4. Replit ยังใช้ replit.dev อย่างเดิม — ไม่ต้องเชื่อม repo ใหม่
> 5. อ่านขั้นตอนละเอียดในไฟล์ `คู่มือ-แยก-repo-Cursor-กับ-Replit.md`
>
> Cursor จะ pull อ่านจาก replit.dev ได้ แต่ Replit จะไม่เห็น repo ใหม่
