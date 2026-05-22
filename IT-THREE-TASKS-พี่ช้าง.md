# IT plan — 3 tasks (พี่ช้าง)

English summary for agents + พี่ทราย. Keep tasks **separate**.

---

## Task 1 — Fix / improve Replit AI code (NOW)

| Item | Detail |
|------|--------|
| **Goal** | Correct or enhance code Kai/Replit wrote (payment, flows, bugs, etc.) |
| **Source of truth for Replit** | `github.com/saaikanyakorn-afk/replit.dev` |
| **Cursor workspace** | **New private repo** พี่ทราย creates — Replit must **not** see this repo |
| **How changes reach Replit** | พี่ช้าง merges manually; Replit is **not** told another AI did it |
| **Repos to ignore** | `dev.etaxerp` — treat as if it never existed |
| **Guide** | `คู่มือ-แยก-repo-Cursor-กับ-Replit.md` |

---

## Task 2 — Brand-new application (LATER)

| Item | Detail |
|------|--------|
| **Goal** | New product from **approved business requirements + screen designs** already used by real users |
| **Brand** | ETAXCENTER · `etaxcenter.com` · modular sales (accounting core, sell eCommerce first, etc.) |
| **Repo** | **Different repo** from Task 1 — create when Task 1 is stable or when พี่ช้าง says go |
| **Replit** | Must **not** access this repo |
| **Business doc** | `แผนโปรดักต์-โมดูลาร์.md`, `โฟลวขาย-และสถานะ.md` (พี่ทราย domain) |

---

## Task 3 — Technical guidelines on the new app (with Task 2)

| Item | Detail |
|------|--------|
| **Goal** | Avoid repeating Replit-era mistakes where AI decided all technical details alone |
| **Owner** | พี่ช้าง sets technical rules; Cursor implements; พี่ทราย confirms **business** only |
| **Examples** | Explicit module boundaries, no silent fallbacks, paymentMethod = accountCode, status propagation rules, one PDF source, etc. |
| **Deliverable** | Guideline doc(s) in the **Task 2 repo** before large coding starts |

---

## Repo map (target end state)

```
replit.dev          ← Replit/Kai only
etax-replit-fix     ← Task 1 — https://github.com/saaikanyakorn-afk/etax-replit-fix.git
etaxcenter-app      ← Task 2+3 (later, separate)
etaxcenter (GitHub) ← production cherry-pick (พี่ช้าง only)
```

---

## For Cursor at start of each session

พี่ทราย or user should say:

- **「งาน 1」** → fix Replit code, Task 1 repo, read `replit.dev`
- **「งาน 2/3」** → new app only, separate repo, read พี่ช้าง technical guidelines when published

Do not mix Task 1 changes into Task 2 repo without พี่ช้าง approval.
