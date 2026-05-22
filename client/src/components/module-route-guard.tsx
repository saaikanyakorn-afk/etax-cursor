import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { resolveModuleKeyFromPath, isModuleRouteExempt } from "@shared/permissions";

/**
 * Redirect เมื่อเข้า URL ของโมดูลที่ไม่มีในแพ็ก/สิทธิ์ (permissions/me.modules)
 */
export default function ModuleRouteGuard() {
  const { user, loading } = useAuth();
  const { selectedCompanyId } = useCompany();
  const [location, setLocation] = useLocation();

  const { data: perms } = useQuery<{ modules: string[] }>({
    queryKey: ["/api/permissions/me", user?.id, selectedCompanyId, "guard"],
    queryFn: async () => {
      const params = selectedCompanyId ? `?companyId=${selectedCompanyId}` : "";
      const r = await fetch(`/api/permissions/me${params}`, { credentials: "include" });
      if (!r.ok) return { modules: [] };
      const data = await r.json();
      return { modules: Array.isArray(data.modules) ? data.modules : [] };
    },
    enabled: !!user && !loading,
    staleTime: 15_000,
  });

  useEffect(() => {
    if (loading || !user || !perms) return;
    const path = location.split("?")[0];
    if (path === "/module-unavailable" || isModuleRouteExempt(path)) return;
    if (user.role === "super_admin" || user.role === "client_external") return;

    const moduleKey = resolveModuleKeyFromPath(path);
    if (!moduleKey) return;

    const allowed = perms.modules || [];
    // modules ว่าง = ไม่จำกัดแพ็ก (local dev)
    if (allowed.length === 0) return;
    if (!allowed.includes(moduleKey)) {
      const qs = new URLSearchParams({ module: moduleKey, from: path });
      setLocation(`/module-unavailable?${qs.toString()}`);
    }
  }, [loading, user, perms, location, setLocation]);

  return null;
}
