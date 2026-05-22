/**
 * Standalone deployment — own domain + own database, no shared config DB / machine registry.
 * - Dev on machine: ETAX_LOCAL_INSTANCE=1  → npm run dev:local
 * - Production on new domain: ETAX_STANDALONE_INSTANCE=1  → see DEPLOY-SECOND-INSTANCE.md
 */
export function isStandaloneInstance(): boolean {
  const v = process.env.ETAX_STANDALONE_INSTANCE ?? process.env.ETAX_LOCAL_INSTANCE;
  return v === "1" || v === "true";
}

/** Local machine dev only (npm run dev:local) — not production standalone deploy */
export function isLocalDevInstance(): boolean {
  const local = process.env.ETAX_LOCAL_INSTANCE;
  return (
    process.env.NODE_ENV === "development" &&
    (local === "1" || local === "true")
  );
}

/** Demo users (admin/test) — local dev or explicit SEED_DEMO_USERS=1 only */
export function shouldSeedDemoUsers(): boolean {
  const seed = process.env.SEED_DEMO_USERS;
  if (seed === "1" || seed === "true") return true;
  return isLocalDevInstance();
}

/** @deprecated Use isStandaloneInstance — kept for existing imports */
export function isLocalInstance(): boolean {
  return isStandaloneInstance();
}

export function getStandaloneDbLabel(): string {
  const base = process.env.APP_PUBLIC_URL?.trim();
  if (base) {
    try {
      return `Standalone (${new URL(base).host})`;
    } catch {
      return "Standalone Instance";
    }
  }
  return "Standalone Instance";
}
