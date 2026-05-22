# Merge policy — ours first (พี่ช้าง)

**Effective:** 2026-05-22 — permanent for `dev.etaxerp` ↔ `etaxcenter-cursor`

## Rule

When syncing with `etaxcenter-cursor` (Replit / GitHub):

1. **Base = local `dev.etaxerp`** — especially modular split, local instance, and anything already changed on this machine.
2. **Import from git only** files or lines we do **not** have.
3. **If we already changed it → keep ours.** Do not `git checkout --theirs` on those paths.
4. **Never** reset the whole repo to `etaxcenter/main` (would drop our-only work).

## Our-only (never replace with etaxcenter)

- `shared/module-catalog.ts`, `module-routing.ts`
- `server/module-access.ts`, `server/local-instance.ts`
- `client/src/components/module-route-guard.tsx`, `pack-upgrade-wizard.tsx`
- `client/src/pages/module-unavailable.tsx`
- `server/routes/tax-id-lookup-routes.ts`, `server/services/rd-vat-lookup.ts`
- `client/src/components/tax-id-branch-picker-dialog.tsx`
- `client/src/hooks/use-dbd-lookup.tsx` (not `.ts` + `branch-select-context` as primary)
- `docs/ARCHITECTURE-MODULES-AND-PERMISSIONS.md`, `LOCAL-INSTANCE.md`
- `script/db-transfer/`, `docs/DATABASE-AND-INSTALL-AUTHORITY.md`
- Commit `70a2904` and follow-up local commits on the same lines

## Already changed by us — keep ours on conflict

- `client/src/App.tsx`, `app-extra.tsx`, `layout.tsx`, `settings-tabs.tsx`
- `server/routes.ts`, `route-middleware.ts`, `route-helpers.ts`, `auth.ts`, `index.ts`, `vite.ts`
- `shared/permissions.ts`, `shared/schema.ts`, `shared/schema-extra.ts` (merge by hand only)
- All HR / sales / purchases / reports pages touched for **module guards**
- `client/src/pages/purchases/expense.tsx` (vendorId, phone, email from lookup)
- `server/routes/purchase-routes.ts` — **no** re-inline of `/api/dbd-lookup` (use `tax-id-lookup-routes.ts`)
- `.env.development.local.example`, `.gitignore`

## Safe to take from etaxcenter (they have, we did not)

- `server/utils/platform-email.ts`, `tools/smtp-test.php`
- `handoff.md`, `db/pending-push-queue.md`, `db/schema-history.md` (read-only reference; do not overwrite our docs without review)
- `client/src/components/account-combobox.tsx` — only if we have no local version; if both exist, **merge** Task #106 behavior into our tree
- `branch-select-context.tsx` — optional; only wire in if it does not replace `tax-id-branch-picker` flow

## Agents

- On conflict in “already changed by us” → **resolve keeping our side** unless พี่ช้าง explicitly says otherwise.
- Ask พี่ช้าง only for business choice, not for permission to overwrite our technical work with etaxcenter wholesale.
