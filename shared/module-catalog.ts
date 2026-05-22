/**
 * Product module catalog — packs, channels, settings visibility.
 * @see docs/ARCHITECTURE-MODULES-AND-PERMISSIONS.md
 */

export const PLATFORM_MODULES = ["platform", "settings", "dashboard"] as const;

/** แพ็กบัญชี (ตามนิยามธุรกิจ): ขาย ซื้อ การเงิน คู่ค้า สินค้า สมุด/งบ */
export const ACCOUNTING_BUNDLE_MODULES = [
  "sales",
  "purchases",
  "finance",
  "contacts",
  "inventory",
  "accounting",
  "reports",
] as const;

export const CHANNEL_MODULES = ["pos", "ecommerce"] as const;

/** โมดูลที่มีเลย์เอาต์แยก — ไม่แสดงในเมนูซ้ายแบบบัญชี (เข้าผ่านแผงเลือกโมดูล) */
export const SIDEBAR_STANDALONE_MODULES = ["hr", ...CHANNEL_MODULES] as const;

export function isSidebarStandaloneModule(moduleKey: string): boolean {
  return (SIDEBAR_STANDALONE_MODULES as readonly string[]).includes(moduleKey);
}

/** เส้นทางที่อยู่ในเลย์เอาต์โมดูลแยก (ไม่ใส่เมนูซ้ายแบบบัญชี) */
export const STANDALONE_MODULE_ROUTE_PREFIXES = ["/hr/", "/pos-hub/", "/ecommerce/"] as const;

export function isStandaloneModuleHref(href: string): boolean {
  if (href === "/hr" || href.startsWith("/hr/")) return true;
  return STANDALONE_MODULE_ROUTE_PREFIXES.some(
    (pfx) => href.startsWith(pfx) || href === pfx.slice(0, -1),
  );
}

/** มีเมนูบัญชี/สำนักงานใน sidebar หลักหรือไม่ */
export function tenantHasAccountingSidebar(modules: string[]): boolean {
  if (!modules.length) return true;
  return (
    ACCOUNTING_BUNDLE_MODULES.some((m) => modules.includes(m)) ||
    modules.includes("firm-mgmt") ||
    modules.includes("etax-hub") ||
    modules.includes("petty-cash") ||
    modules.includes("tax-tools") ||
    modules.includes("crm")
  );
}

export const MODULE_PACKS: Record<string, { label: string; modules: string[] }> = {
  "accounting-business": {
    label: "บัญชีและธุรกิจ",
    modules: [...PLATFORM_MODULES, ...ACCOUNTING_BUNDLE_MODULES],
  },
  "hr-starter": {
    label: "HR",
    modules: [...PLATFORM_MODULES, "hr"],
  },
  "pos-starter": {
    label: "POS",
    modules: [...PLATFORM_MODULES, "pos", "contacts", "inventory"],
  },
  "ecommerce-starter": {
    label: "eCommerce",
    modules: [...PLATFORM_MODULES, "ecommerce", "contacts", "inventory"],
  },
};

const PACK_ALIASES: Record<string, string[]> = {
  business: MODULE_PACKS["accounting-business"].modules,
  "accounting-pack": MODULE_PACKS["accounting-business"].modules,
};

export type SettingsTabRule =
  | { anyOf: string[] }
  | { allOf: string[] }
  | "always"
  | "admin";

export const SETTINGS_TAB_RULES: Record<string, SettingsTabRule> = {
  "/settings/profile": "always",
  "/settings/users": "admin",
  "/settings/company-info": {
    anyOf: [...PLATFORM_MODULES, ...ACCOUNTING_BUNDLE_MODULES, "hr", "pos", "ecommerce"],
  },
  "/settings/dept-branch": {
    anyOf: ["hr", ...ACCOUNTING_BUNDLE_MODULES, "pos", "ecommerce", "platform"],
  },
  "/settings/document-templates": {
    anyOf: ["sales", "purchases", "pos", "ecommerce", "accounting"],
  },
  "/settings/payment-methods": {
    anyOf: ["sales", "purchases", "finance", "pos", "ecommerce", "accounting"],
  },
  "/settings/etax": { anyOf: ["sales", "accounting", "pos", "ecommerce"] },
  "/settings/general": {
    anyOf: [...PLATFORM_MODULES, ...ACCOUNTING_BUNDLE_MODULES, "hr", "pos", "ecommerce"],
  },
  "/settings/inventory-triggers": { anyOf: ["inventory", "pos", "ecommerce"] },
  "/settings/line": { anyOf: [...ACCOUNTING_BUNDLE_MODULES, "hr", "firm-mgmt", "ecommerce"] },
  "/settings/custom-forms": { anyOf: [...ACCOUNTING_BUNDLE_MODULES, "pos", "ecommerce"] },
  "/settings/ftp-archive": "admin",
  "/settings/white-label": "admin",
  "/settings/module-pricing": "admin",
  "/settings/exchange-rate": "admin",
  "/settings/approval": { anyOf: [...ACCOUNTING_BUNDLE_MODULES, "hr"] },
};

export function expandEnabledModules(modules: string[] | null | undefined): string[] | null {
  if (!modules || modules.length === 0) return null;

  const set = new Set(modules);

  for (const [alias, list] of Object.entries(PACK_ALIASES)) {
    if (set.has(alias)) {
      list.forEach((m) => set.add(m));
      set.delete(alias);
    }
  }

  for (const [packKey, pack] of Object.entries(MODULE_PACKS)) {
    if (set.has(packKey)) {
      pack.modules.forEach((m) => set.add(m));
      set.delete(packKey);
    }
  }

  PLATFORM_MODULES.forEach((m) => set.add(m));

  if (set.has("accounting-business")) {
    MODULE_PACKS["accounting-business"].modules.forEach((m) => set.add(m));
    set.delete("accounting-business");
  }

  if (set.has("accounting")) {
    ACCOUNTING_BUNDLE_MODULES.forEach((m) => set.add(m));
  }

  return Array.from(set);
}

export function tenantHasModule(
  enabledModules: string[] | null | undefined,
  moduleKey: string,
): boolean {
  const expanded = expandEnabledModules(enabledModules);
  if (!expanded) return true;
  return expanded.includes(moduleKey);
}

export function tenantHasAccountingLedger(
  enabledModules: string[] | null | undefined,
): boolean {
  return tenantHasModule(enabledModules, "accounting");
}

export function isSettingsTabVisible(
  href: string,
  enabledModules: string[] | null | undefined,
  opts?: { isAdmin?: boolean; isSuperAdmin?: boolean },
): boolean {
  const rule = SETTINGS_TAB_RULES[href];
  if (!rule) return true;
  if (rule === "always") return true;
  if (rule === "admin") return !!(opts?.isAdmin || opts?.isSuperAdmin);
  const expanded = expandEnabledModules(enabledModules);
  if (!expanded) return true;
  if ("anyOf" in rule) return rule.anyOf.some((m) => expanded.includes(m));
  if ("allOf" in rule) return rule.allOf.every((m) => expanded.includes(m));
  return true;
}

export const ACCESS_ROLE_LABELS: Record<string, string> = {
  super_admin: "เจ้าของแพลตฟอร์ม",
  admin: "ผู้ดูแลระบบ",
  manager: "หัวหน้าแผนก (สร้างพนักงานได้)",
  accountant: "ทีมบัญชีและการเงิน",
  employee: "พนักงานทั่วไป",
  client: "ลูกค้าดูรายงาน",
};

export const ACCESS_ROLES_FOR_UI = ["admin", "manager", "accountant", "employee", "client"] as const;

export const MANAGER_CREATABLE_ROLES = ["employee"] as const;

/** ตำแหน่งงานเริ่มต้นเมื่อสร้างทะเบียนตำแหน่งครั้งแรก */
export const DEFAULT_JOB_POSITION_NAMES = [
  "นักบัญชี",
  "เซลส์",
  "แม่บ้าน",
  "พนักงานทั่วไป",
  "หัวหน้างาน",
] as const;

export const ACCESS_ROLE_HINT =
  "สิทธิ์เข้าระบบ (บทบาท) ไม่ใช่ตำแหน่งงาน — ตั้งตำแหน่งงานที่ HR → แผนก/สาขา → ตำแหน่งงาน หรือทะเบียนพนักงาน";
