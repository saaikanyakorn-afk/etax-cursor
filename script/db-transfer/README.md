# Database transfer — old PC → new notebook (PostgreSQL 16)

**Authority:** พี่ช้าง installs PostgreSQL 16 on the notebook and runs restore (or delegates). Agents do not install.

## Overview

| Step | Where | Who |
|------|--------|-----|
| 1. Export | Current Windows PC (may be PG 17) | พี่ช้าง / tech |
| 2. Copy files | USB / secure cloud | พี่ช้าง |
| 3. Install PostgreSQL **16** | New notebook | **พี่ช้าง only** |
| 4. Create user/DB | New notebook | **พี่ช้าง** (SQL provided) |
| 5. Restore | New notebook | **พี่ช้าง** / tech |
| 6. App `.env` + `npm run dev:local` | New notebook | After DB is ready |

## Why plain SQL dumps (`.sql`)

Source PC may have PostgreSQL 17; target is **16**. Plain SQL (`pg_dump -Fp`) is the usual safe path for **17 → 16**. Custom format (`.dump`) from a newer server may fail on older `pg_restore`.

## 1) Export on this PC

```powershell
cd C:\Users\saai\projects\dev.etaxerp\script\db-transfer
.\export-local-databases.ps1
```

Default output: `%USERPROFILE%\etax-db-transfer\` with:

- `etax_dev.sql`
- `etax_dev_ecom.sql`
- `manifest.json` (timestamp, source version)

Optional:

```powershell
.\export-local-databases.ps1 -OutputDir D:\backup\etax -Port 5432 -User firm
```

## 2) Copy to notebook

Copy the whole output folder plus:

- Git clone or copy of `dev.etaxerp`
- `uploads\` if you use local file storage
- `.env` via a **private** channel (never public git)

## 3) On notebook (after PostgreSQL 16 is installed)

Set paths if needed:

```powershell
$env:PG16_BIN = "C:\Program Files\PostgreSQL\16\bin"
```

Create role/database (run as superuser `postgres` — พี่ช้าง):

```powershell
& "$env:PG16_BIN\psql.exe" -U postgres -f create-firm-databases.sql
```

Restore:

```powershell
cd path\to\dev.etaxerp\script\db-transfer
.\restore-to-postgresql16.ps1 -InputDir $env:USERPROFILE\etax-db-transfer
```

## 4) Application

```powershell
copy .env.development.local.example .env
# พี่ช้าง sets DATABASE_URL to notebook (typically port 5432)
npm install
npm run dev:local
```

Open: http://localhost:5000

## Troubleshooting

- **Permission denied:** run `create-firm-databases.sql` as `postgres` first.
- **Restore errors on version:** re-export with `export-local-databases.ps1` (plain SQL only).
- **Wrong port:** pass `-Port` to both scripts; match `.env`.
