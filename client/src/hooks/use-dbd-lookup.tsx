import { useCallback, useState } from "react";
import { useToast } from "./use-toast";
import TaxIdBranchPickerDialog from "@/components/tax-id-branch-picker-dialog";

export type TaxIdLookupBranch = {
  branchNumber: string;
  branchLabel: string;
  name: string;
  address: string;
  source: "local" | "rd";
  contactId?: number;
  phone?: string;
  email?: string;
};

export interface DBDResult {
  name: string;
  address: string;
  branch: string;
  branchNumber?: string;
  source?: string;
  contactId?: number;
  phone?: string;
  email?: string;
}

function toFormResult(b: TaxIdLookupBranch): DBDResult {
  return {
    name: b.name,
    address: b.address,
    branch: b.branchLabel,
    branchNumber: b.branchNumber,
    source: b.source,
    contactId: b.contactId,
    phone: b.phone,
    email: b.email,
  };
}

function normalizeBranches(data: Record<string, unknown>): TaxIdLookupBranch[] {
  if (Array.isArray(data.branches) && (data.branches as TaxIdLookupBranch[]).length > 0) {
    return data.branches as TaxIdLookupBranch[];
  }
  if (data.name) {
    return [
      {
        branchNumber: String(data.branchNumber || "00000"),
        branchLabel: String(data.branch || "สำนักงานใหญ่"),
        name: String(data.name),
        address: String(data.address || ""),
        source: data.source === "local" ? "local" : "rd",
        contactId: data.contactId as number | undefined,
        phone: data.phone as string | undefined,
        email: data.email as string | undefined,
      },
    ];
  }
  return [];
}

async function fetchTaxIdLookup(
  taxId: string,
  opts?: { branch?: string; discover?: boolean },
): Promise<
  | { status: "ok"; branches: TaxIdLookupBranch[] }
  | { status: "not_found"; message?: string }
  | { status: "error" }
> {
  try {
    const params = new URLSearchParams();
    if (opts?.branch) params.set("branch", opts.branch);
    if (opts?.discover) params.set("discover", "1");
    const qs = params.toString() ? `?${params}` : "";
    const res = await fetch(`/api/dbd-lookup/${taxId}${qs}`, { credentials: "include" });
    if (res.ok) {
      const data = await res.json();
      const branches = normalizeBranches(data);
      if (branches.length === 0) return { status: "not_found" };
      return { status: "ok", branches };
    }
    if (res.status === 404) {
      const data = await res.json().catch(() => ({}));
      return { status: "not_found", message: data.message };
    }
    return { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export function useDbdLookup() {
  const [loading, setLoading] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTaxId, setPickerTaxId] = useState("");
  const [pickerBranches, setPickerBranches] = useState<TaxIdLookupBranch[]>([]);
  const [pickerResolve, setPickerResolve] = useState<((r: DBDResult | null) => void) | null>(null);
  const { toast } = useToast();

  const finishPicker = useCallback(
    (branch: TaxIdLookupBranch | null) => {
      const resolve = pickerResolve;
      setPickerResolve(null);
      setPickerOpen(false);
      if (resolve) resolve(branch ? toFormResult(branch) : null);
    },
    [pickerResolve],
  );

  const lookupBranchByNumber = useCallback(
    async (branchNo: string): Promise<TaxIdLookupBranch | null> => {
      if (!pickerTaxId) return null;
      const digits = branchNo.replace(/\D/g, "");
      if (!digits) return null;
      const res = await fetchTaxIdLookup(pickerTaxId, { branch: digits });
      if (res.status === "ok" && res.branches[0]) return res.branches[0];
      return null;
    },
    [pickerTaxId],
  );

  const lookup = useCallback(
    async (taxId: string): Promise<DBDResult | null> => {
      const cleanId = taxId.replace(/\D/g, "");
      if (!cleanId || cleanId.length !== 13) {
        toast({ title: "เลขผู้เสียภาษีต้องมี 13 หลัก", variant: "destructive" });
        return null;
      }
      setLoading(true);
      try {
        toast({ title: "กำลังค้นหาจากกรมสรรพากร..." });
        const first = await fetchTaxIdLookup(cleanId);
        if (first.status === "ok") {
          toast({
            title: `พบ ${first.branches.length} รายการ`,
            description: "เลือกจากรายการ หรือกรอกเลขสาขาเพื่อค้นหาเพิ่ม",
          });
          return new Promise<DBDResult | null>((resolve) => {
            setPickerTaxId(cleanId);
            setPickerBranches(first.branches);
            setPickerResolve(() => resolve);
            setPickerOpen(true);
          });
        }
        if (first.status === "not_found") {
          toast({
            title: first.message || "ไม่พบข้อมูลผู้เสียภาษี",
            variant: "destructive",
          });
        } else {
          toast({ title: "ไม่สามารถเชื่อมต่อกรมสรรพากรได้", variant: "destructive" });
        }
        return null;
      } finally {
        setLoading(false);
      }
    },
    [toast],
  );

  const discoverMoreBranches = useCallback(async () => {
    if (!pickerTaxId) return;
    setDiscovering(true);
    try {
      const res = await fetchTaxIdLookup(pickerTaxId, { discover: true });
      if (res.status === "ok") {
        const map = new Map<string, TaxIdLookupBranch>();
        for (const b of [...pickerBranches, ...res.branches]) {
          map.set(b.branchNumber, b);
        }
        setPickerBranches([...map.values()].sort((a, b) => a.branchNumber.localeCompare(b.branchNumber)));
        toast({ title: `รวม ${map.size} สาขาในรายการ` });
      } else {
        toast({ title: "ไม่พบสาขาเพิ่ม", variant: "destructive" });
      }
    } finally {
      setDiscovering(false);
    }
  }, [pickerTaxId, pickerBranches, toast]);

  const search = async (query: string): Promise<DBDResult[]> => {
    if (!query || query.length < 2) return [];
    setLoading(true);
    try {
      const res = await fetch(`/api/dbd-search?q=${encodeURIComponent(query)}`, { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        return (data.results || []).map((r: DBDResult) => ({
          ...r,
          branchNumber: r.branchNumber || "00000",
        }));
      }
      return [];
    } catch {
      return [];
    } finally {
      setLoading(false);
    }
  };

  const BranchPicker = () => (
    <TaxIdBranchPickerDialog
      open={pickerOpen}
      onOpenChange={(o) => {
        if (!o) finishPicker(null);
        else setPickerOpen(true);
      }}
      taxId={pickerTaxId}
      branches={pickerBranches}
      onSelect={(b) => finishPicker(b)}
      onDiscoverMore={discoverMoreBranches}
      onLookupBranch={lookupBranchByNumber}
      onBranchFound={(b) => {
        const map = new Map(pickerBranches.map((x) => [x.branchNumber, x]));
        map.set(b.branchNumber, b);
        setPickerBranches([...map.values()].sort((a, b) => a.branchNumber.localeCompare(b.branchNumber)));
      }}
      discovering={discovering}
    />
  );

  return { lookup, search, loading, BranchPicker };
}

export const useTaxIdLookup = useDbdLookup;
