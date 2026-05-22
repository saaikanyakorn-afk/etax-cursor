import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { moduleDisplayLabel, PLATFORM_MODULES } from "@shared/permissions";

const PLATFORM_SET = new Set<string>([...PLATFORM_MODULES, "settings"]);

function storageKey(tenantId: number) {
  return `pack_seen_modules_v1_${tenantId}`;
}

function readSeen(tenantId: number): string[] {
  try {
    const raw = localStorage.getItem(storageKey(tenantId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSeen(tenantId: number, modules: string[]) {
  localStorage.setItem(storageKey(tenantId), JSON.stringify(modules));
}

/**
 * แสดงเมื่อ admin/manager มีโมดูลใหม่ในแพ็ก (เทียบกับที่เคยเห็นในเครื่องนี้)
 */
export default function PackUpgradeWizard() {
  const { user } = useAuth();
  const { selectedCompanyId } = useCompany();
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [newModules, setNewModules] = useState<string[]>([]);

  const tenantId = (user as any)?.tenantId as number | undefined;
  const isPackAdmin =
    user?.role === "admin" || user?.role === "manager" || user?.role === "super_admin";

  const { data: perms } = useQuery<{
    enabledModules: string[] | null;
  }>({
    queryKey: ["/api/permissions/me", user?.id, selectedCompanyId, "wizard"],
    queryFn: async () => {
      const params = selectedCompanyId ? `?companyId=${selectedCompanyId}` : "";
      const r = await fetch(`/api/permissions/me${params}`, { credentials: "include" });
      if (!r.ok) return { enabledModules: null };
      return r.json();
    },
    enabled: !!user && !!tenantId && isPackAdmin,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!tenantId || !isPackAdmin || !perms?.enabledModules?.length) return;
    const pack = perms.enabledModules;
    const seen = readSeen(tenantId);
    const fresh = pack.filter((m) => !PLATFORM_SET.has(m) && !seen.includes(m));
    if (fresh.length > 0) {
      setNewModules(fresh);
      setOpen(true);
    }
  }, [tenantId, isPackAdmin, perms?.enabledModules]);

  const dismiss = (goPermissions: boolean) => {
    if (tenantId && perms?.enabledModules) {
      writeSeen(tenantId, perms.enabledModules);
    }
    setOpen(false);
    if (goPermissions) setLocation("/settings/users");
  };

  if (!open || newModules.length === 0) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && dismiss(false)}>
      <DialogContent className="max-w-md" data-testid="dialog-pack-upgrade-wizard">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-5 w-5 text-amber-500" />
            แพ็กโมดูลมีเมนูใหม่
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          องค์กรของคุณได้รับโมดูลเพิ่ม — ตรวจสอบว่าผู้ใช้แต่ละคนเห็นเมนูที่ต้องการ (บทบาท + สิทธิเมนูย่อย)
        </p>
        <ul className="list-disc pl-5 text-sm space-y-1 my-3">
          {newModules.map((m) => (
            <li key={m}>{moduleDisplayLabel(m)}</li>
          ))}
        </ul>
        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button variant="outline" onClick={() => dismiss(false)} data-testid="button-wizard-later">
            ไว้ทีหลัง
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (tenantId && perms?.enabledModules) writeSeen(tenantId, perms.enabledModules);
              setOpen(false);
              setLocation("/settings/module-pricing");
            }}
            data-testid="button-wizard-module-pricing"
          >
            ดูแพ็กโมดูล
          </Button>
          <Button
            style={{ background: "#05b187" }}
            className="text-white hover:opacity-90"
            onClick={() => dismiss(true)}
            data-testid="button-wizard-open-permissions"
          >
            ไปตั้งสิทธิผู้ใช้
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
