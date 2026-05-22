# Deploy ตัวที่สอง — Domain + ชื่อใหม่ (แยกจาก etaxerp.com)

เอกสารนี้สำหรับ **โคลนโปรแกรมไปรันบนเซิร์ฟเวอร์ + โดเมนใหม่** ไม่ใช่แค่ทดสอบบน laptop  
ระบบเดิม (`etaxerp.com` + DB production) กับระบบใหม่ **ต้องไม่แชร์ฐานข้อมูล**

---

## ภาพรวม

```
┌─────────────────────────────┐     ┌─────────────────────────────┐
│  ตัวเดิม (etaxerp.com)       │     │  ตัวใหม่ (your-brand.com)    │
│  App + config/etax-config.enc│     │  App + .env STANDALONE       │
│  DB: etax-production         │     │  DB: your_app_db (ใหม่)     │
│  ลูกค้า / เอกสารเดิม         │     │  ลูกค้า / เอกสาร = ศูนย์      │
└─────────────────────────────┘     └─────────────────────────────┘
         ไม่เชื่อมกัน                         โค้ด clone จาก git เดียวกันได้
```

---

## สิ่งที่ “โคลน” กับสิ่งที่ “ห้ามโคลน”

| โคลนได้ | ห้ามนำไปตัวใหม่ |
|--------|------------------|
| โค้ดจาก git (`dev.etaxerp` / `etaxcenter`) | ฐานข้อมูล production (`deep-main`, `etax-production`) |
| โครงสร้างตาราง (`npm run db:push` บน DB ว่าง) | ไฟล์ `config/etax-config.enc` จากเครื่อง etaxerp |
| การตั้งค่า `.env` **ใหม่** ตาม `.env.standalone.example` | ไฟล์ `.dev-db-choice` |
| Logo / ชื่อใน White Label (หลังมี tenant) | Session / user จากระบบเก่า |

---

## แนวทาง deploy (แนะนำ — ไม่ต้องใช้ machine key)

ใช้โหมด **Standalone** ในโค้ดแล้ว:

```env
ETAX_STANDALONE_INSTANCE=1
```

- ไม่อ่าน config DB กลาง
- ไม่สลับไป DB ไทย / production
- ใช้ `DATABASE_URL` ใน `.env` เท่านั้น

ตัวอย่างเต็ม: `.env.standalone.example`

### แนวทางทางเลือก (พี่ช้าง)

เครื่อง Windows production แบบ etaxerp.com ใช้ `MACHINE_NAME` + `etax-config.enc`  
ตัวใหม่ **สามารถ** ใช้แบบเดียวกันได้ แต่ต้อง **สร้าง config ใหม่บนเครื่องใหม่** และใส่ `DB_MAIN_URL` ชี้ DB ใหม่เท่านั้น — อย่าคัดลอก `.enc` จากเครื่องเก่า  
ดู `docs/admin-guide-infrastructure.md`

---

## ขั้นตอน deploy (checklist)

### 1) เตรียมเซิร์ฟเวอร์ + โดเมน

- [ ] Server (Windows หรือ Linux) + Node 20+
- [ ] PostgreSQL 14+ (แยก instance หรือแยก database บนเครื่องใหม่)
- [ ] DNS: `your-brand.com` → IP เซิร์ฟเวอร์
- [ ] HTTPS (reverse proxy: IIS / nginx / Caddy) ส่ง `Host` และ `X-Forwarded-Proto` ถูกต้อง

### 2) ฐานข้อมูลใหม่ (ว่าง)

```sql
CREATE USER your_app WITH PASSWORD '...';
CREATE DATABASE your_app_db OWNER your_app;
CREATE DATABASE your_app_db_ecom OWNER your_app;
```

### 3) โคลนโค้ด

```bash
git clone <repo-url> C:\Apps\your-brand
cd C:\Apps\your-brand
npm install
copy .env.standalone.example .env
# แก้ DATABASE_URL, SESSION_SECRET, APP_PUBLIC_URL, reCAPTCHA
npm run db:push
npm run build
```

### 4) รัน production

```bash
# Windows ตัวอย่าง PM2
pm2 start dist/index.cjs --name your-brand
pm2 save
```

ตรวจ log ตอนสตาร์ท:

```
[Config] STANDALONE — env-only mode
[DB] Active database: Standalone (your-brand.com)
```

ถ้าเห็น `deep-main` / `Production` / `etax-production` → **หยุดทันที** แก้ `.env`

### 5) เปิดเว็บ + สมัครบัญชีแรก

- เปิด `https://your-brand.com`
- Register บัญชีแรก = admin ของ **ระบบนี้**
- ข้อมูลเก่าจาก etaxerp.com **จะไม่มาเอง**

### 6) ชื่อ / แบรนด์ (คนละชื่อกับของเก่า)

- **ในระบบ:** Settings → White Label (ถ้าเปิด module) — ชื่อแบรนด์, logo, สี
- **ลิงก์แชร์เอกสาร:** ใช้ domain จาก request อัตโนมัติ (`/api/share-base-url`) — ตั้ง DNS/HTTPS ถูกก็พอ
- **รูป OG ตอนแชร์ LINE:** ข้อความ default ยังเป็น "E-Tax Center" ในบาง template — แก้ทีหลังใน `server/share-og.ts` ถ้าต้องการชื่อใหม่ทุกจุด
- **reCAPTCHA / LINE / Resend:** ลงทะเบียน domain / channel **ใหม่** ของ brand นี้

### 7) ย้ายข้อมูลจากตัวเก่า (ถ้าต้องการ)

- **ไม่มีปุ่ม “copy ทั้งระบบ” ปลอดภัย** สำหรับ production คนละ brand
- ทางที่ถูก: export/import ตาม module หรือให้พี่ช้าง clone DB แบบมีแผน (ไม่ชี้ production URL ใน `.env` ตัวใหม่)
- Developer Menu “clone จาก prod” **ถูกปิด** ในโหมด Standalone

---

## ทดสอบบนเครื่องก่อน deploy จริง

ดู [LOCAL-INSTANCE.md](LOCAL-INSTANCE.md) — Docker Postgres พอร์ต 5433 + `npm run dev:local`  
พฤติกรรมแยก DB เหมือนตัวจริง แต่ยังไม่ใช่ domain บน internet

---

## ความเสี่ยงที่ต้องรู้

| ความเสี่ยง | วิธีกัน |
|-----------|--------|
| ต่อ DB production โดยผิด | `ETAX_STANDALONE_INSTANCE=1` + ตรวจ log ตอนสตาร์ท |
| copy `.enc` จาก etaxerp | อย่า copy — สร้างใหม่หรือใช้ Standalone |
| push โค้ดไป repo production โดยไม่ตั้งใจ | ใช้ repo/branch แยก; push ตัวใหม่ต้องพี่ช้างอนุมัติ |
| ลูกค้าคิดว่าเป็นข้อมูลเดิม | แยก domain + ชื่อชัด + DB ว่าง |

---

## ใครต้องช่วย

| งาน | คน |
|-----|-----|
| เลือก domain, ชื่อแบรนด์, ว่าจะย้ายข้อมูลไหม | พี่ทราย |
| Server, Postgres, SSL, firewall, clone DB (ถ้ามี) | พี่ช้าง |
| แก้โค้ด / ทดสอบ feature | Kai |

---

## ไฟล์อ้างอิง

- `.env.standalone.example` — template สำหรับเซิร์ฟเวอร์ใหม่
- `server/local-instance.ts` — logic แยก instance
- `docs/admin-guide-infrastructure.md` — แบบเครื่อง etaxerp (config เข้ารหัส)
