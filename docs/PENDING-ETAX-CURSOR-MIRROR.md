# Push local work → etax-cursor

**Decision:** พี่ช้าง — 2026-05-22  
**Target:** https://github.com/saaikanyakorn-afk/etax-cursor

## Repos

| Repo | Contents |
|------|----------|
| **etax-cursor** | **Our machine work** (modular instance, guards, tax-id lookup) |
| **etaxcenter-cursor** | Replit latest mirror (`993468a0`) — separate |

## Local status

- **Commit ready:** `274df34a` on `main`
- **Push from this agent:** blocked (no GitHub credentials on PC)

## Push (พี่ช้าง — PowerShell)

```powershell
cd C:\Users\saai\projects\dev.etaxerp
$u = "saaikanyakorn-afk"
$t = (Read-Host "Paste token").Trim()
git -c credential.helper= push -u "https://x-access-token:${t}@github.com/saaikanyakorn-afk/etax-cursor.git" main
```

Verify: https://github.com/saaikanyakorn-afk/etax-cursor — branch `main`, commit `274df34a`.

## Agents

- Do not push without พี่ช้าง authorization.
- Do not overwrite our work with `etaxcenter-cursor` wholesale (see `MERGE-POLICY-OURS-FIRST.md`).
