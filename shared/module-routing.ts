/**
 * Client/server helpers: map URL paths → permission module keys.
 */
import { NAV_KEY_MAP } from "./permissions";

/** Paths that skip pack/route guard */
export const MODULE_ROUTE_EXEMPT_PREFIXES = [
  "/landing",
  "/login",
  "/register",
  "/choose-plan",
  "/module-select",
  "/module-unavailable",
  "/etaxcenter",
  "/privacy-policy",
  "/terms-of-service",
  "/about",
  "/contact",
  "/user-guide",
  "/features",
  "/pricing",
  "/sign/",
  "/share/",
  "/shared/",
  "/upload/",
  "/supplier-portal",
  "/external-register",
  "/external-board",
  "/delivery-sign/",
  "/loyalty/",
  "/recovery",
  "/legacy-import",
  "/platform",
  "/sys-k7x9",
  "/m/",
];

export function isModuleRouteExempt(path: string): boolean {
  const clean = path.split("?")[0];
  return MODULE_ROUTE_EXEMPT_PREFIXES.some((p) => clean === p || clean.startsWith(p));
}

/** Longest-prefix fallback when exact href is not in NAV_KEY_MAP */
const PATH_PREFIX_MODULE: [string, string][] = [
  ["/firm-mgmt/", "firm-mgmt"],
  ["/etax-hub/", "etax-hub"],
  ["/accounting-mgmt/", "accounting"],
  ["/accounting/", "accounting"],
  ["/reports/", "reports"],
  ["/sales/", "sales"],
  ["/purchases/", "purchases"],
  ["/finance/", "finance"],
  ["/contacts/", "contacts"],
  ["/inventory/", "inventory"],
  ["/assets/", "assets"],
  ["/hr/", "hr"],
  ["/ecommerce/", "ecommerce"],
  ["/pos-hub/", "pos"],
  ["/pos/", "pos"],
  ["/manufacturing/", "manufacturing"],
  ["/tax-tools/", "tax-tools"],
  ["/crm/", "crm"],
  ["/ci/", "commerce-intelligence"],
  ["/petty-cash/", "petty-cash"],
  ["/gas-station/", "gas-station"],
];

export function resolveModuleKeyFromPath(path: string): string | null {
  const clean = path.split("?")[0];
  if (isModuleRouteExempt(clean)) return null;
  if (clean.startsWith("/settings")) return "settings";
  if (clean === "/dashboard" || clean.startsWith("/dashboard/")) return "dashboard";

  if (NAV_KEY_MAP[clean]) return NAV_KEY_MAP[clean];

  const prefixHits = PATH_PREFIX_MODULE.filter(([pfx]) => clean.startsWith(pfx));
  if (prefixHits.length > 0) {
    prefixHits.sort((a, b) => b[0].length - a[0].length);
    return prefixHits[0][1];
  }

  const sorted = Object.entries(NAV_KEY_MAP).sort((a, b) => b[0].length - a[0].length);
  for (const [href, key] of sorted) {
    if (href === "/") continue;
    if (clean === href || clean.startsWith(`${href}/`)) return key;
  }
  return null;
}
