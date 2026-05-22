# E-Tax Center — ตัวแยกบนเครื่อง (Local Instance)

> **Deploy บน domain จริง (ชื่อใหม่บน internet):** อ่าน [DEPLOY-SECOND-INSTANCE.md](DEPLOY-SECOND-INSTANCE.md)

เว็บชุดนี้รันบนเครื่องคุณ **แยกจาก production / Replit / deep-main โดยสิ้นเชิง**

- ฐานข้อมูลของตัวเอง (Docker Postgres พอร์ต 5433)
- Session / ผู้ใช้ / เอกสาร ของตัวเองทั้งหมด
- ไม่อ่าน `config/etax-config.enc` และไม่สลับไป DB ไทยผ่าน Developer Menu

## สิ่งที่ต้องมี

- Node.js 20+
- Docker Desktop (สำหรับ Postgres)
- โฟลเดอร์โปรเจกต์นี้ (เช่น `dev.etaxerp`)

## ขั้นตอน (ครั้งแรก)

### 1) ฐานข้อมูล

```powershell
cd c:\Users\saai\projects\dev.etaxerp
docker compose -f docker-compose.dev.yml up -d
```

รอจน healthy แล้วตรวจ:

```powershell
docker compose -f docker-compose.dev.yml ps
```

### 2) ตั้งค่า environment

```powershell
copy .env.development.local.example .env
```

แก้ใน `.env` ได้ตามต้องการ แต่ **อย่า**ใส่ URL ของ production

### 3) สร้างตาราง

```powershell
npm install
npm run db:push
```

### 4) รันเว็บตัวแยก

```powershell
npm run dev:local
```

เปิดเบราว์เซอร์: **http://localhost:5000**  
สมัครสมาชิกบัญชีแรก → จะเป็น Admin ของ **ระบบตัวนี้เท่านั้น**

## ตรวจว่าไม่ได้ต่อ production

ตอนสตาร์ท server ต้องเห็นข้อความประมาณ:

```
[Config] ETAX_LOCAL_INSTANCE — env-only mode
[DB] Active database: Local Instance (localhost:5433/etax_dev)
```

ถ้าเห็น `deep-main`, `tax-gateway`, `Production` → หยุดทันที ตรวจ `.env` และลบไฟล์ `.dev-db-choice` ถ้ามี

## คำสั่งที่ใช้บ่อย

| คำสั่ง | ความหมาย |
|--------|----------|
| `npm run dev:local` | รันเว็บตัวแยก (บังคับโหมด local) |
| `npm run dev` | รันแบบเดิม (อาจต้องมี machine config) |
| `docker compose -f docker-compose.dev.yml down` | หยุด DB |
| `docker compose -f docker-compose.dev.yml down -v` | ลบข้อมูล DB ทั้งหมดแล้วเริ่มใหม่ |

## ความต่างจาก production

| | Production / Replit | Local Instance |
|--|---------------------|----------------|
| โค้ด | repo เดียวกันได้ | clone / โฟลเดอร์ `dev.etaxerp` |
| ข้อมูล | DB จริง | Postgres ใน Docker เท่านั้น |
| Push git | ต้องพี่ช้างอนุมัติ | ไม่เกี่ยว — ทดสอบบนเครื่อง |
| Developer Menu สลับ DB | ได้ (dev server) | **ปิด** |

## หมายเหตุ

- โฟลเดอร์นี้ (`dev.etaxerp`) ควรเป็น **สำเนาโค้ด** ไม่ใช่การแก้บน production working tree โดยตรง
- ไฟล์ `.env` ไม่ถูก commit — เก็บรหัสผ่านไว้เครื่องคุณเท่านั้น
