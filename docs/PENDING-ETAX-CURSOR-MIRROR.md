# Pending: mirror replit.dev → etax-cursor (Option A)

**Decision:** พี่ช้าง — 2026-05-22  
**Status:** 🟡 **GO authorized 2026-05-22** — clone verified; **push needs GitHub login on this PC** (see below).

## Plan (Option A)

Copy GitHub `saaikanyakorn-afk/replit.dev` → `saaikanyakorn-afk/etax-cursor` (empty repo today).

**Does not include** local `dev.etaxerp` modular work — that remains a separate merge later if needed.

## Latest source (verified)

- **replit.dev `main`:** `993468a0` — `[dev-sync-2026-05-22] smtp-test.php`

## Push (พี่ช้าง / IT — this PC has no GitHub credentials)

```powershell
cd C:\Users\saai\projects\dev.etaxerp\script
.\mirror-replit-to-etax-cursor.ps1
```

Or sign in to GitHub Desktop / `gh auth login` first, then run.

**2026-05-22 attempt:** clone OK; `git push` failed (HTTPS dialog cancelled; SSH host key not set up).

## Agents

- **Do not** push or mirror until พี่ช้าง orders in chat.
- **Do not** install software as part of this step.
- After mirror, notify พี่ช้าง; do not tell พี่ทราย it is production-ready without his test sign-off.
