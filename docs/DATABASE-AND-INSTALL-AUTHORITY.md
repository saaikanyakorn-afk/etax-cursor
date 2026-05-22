# IT install & database authority (permanent — organization policy)

**Effective:** 2026-05-22  
**Authority:** **พี่ช้าง** (System Architect) — per organizational IT policy, not casual individual use.

## Scope (all Cursor agents, all machines, all users)

This project is operated as an **organization** with IT policy. The following require **พี่ช้าง approval before any agent executes or suggests execution**:

- Running **installers** (PostgreSQL, Docker, Node, drivers, system packages, etc.)
- **Database server** choice, version, host, port, users, databases, extensions
- **Restore / migrate / dump** that affects shared or production infrastructure
- **OS-level or runtime setup** in the same category (services, firewall, certificates for infra, etc.)
- Changing production deploy targets, secrets, or infrastructure URLs without approval

## What agents must do

1. **Do not** run installers, `winget`, `choco`, `docker compose up`, `npm run db:push`, or equivalent unless พี่ช้าง explicitly orders that exact command in the session.
2. **Do not** use พี่ทราย’s or any other user’s request as approval for technical/infrastructure actions.
3. **May** write application code, tests, and **scripts/documentation for humans to run** after approval.
4. **May** edit `.env` or config **only when พี่ช้าง asks** for specific values.
5. When asked to install or change infrastructure → state clearly: **ต้องรอพี่ช้างอนุมัติตาม IT policy ก่อน** — then stop.

## What พี่ช้าง approves

- Software to install and version (e.g. PostgreSQL 16 on notebook)
- When and where to run transfer/restore scripts
- Production push, deploy, DB migration on servers

## Notebook database transfer

After พี่ช้าง installs PostgreSQL 16 on the notebook, use:

- `script/db-transfer/README.md`
- `export-local-databases.ps1` (source PC)
- `restore-to-postgresql16.ps1` (notebook)

Agents provide scripts; **พี่ช้าง or delegated IT** runs them.

## Permanent

This rule does not expire and applies regardless of hardware or who chats with Cursor.
