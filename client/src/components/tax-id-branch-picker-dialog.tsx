import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Search } from "lucide-react";
import type { TaxIdLookupBranch } from "@/hooks/use-dbd-lookup";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taxId: string;
  branches: TaxIdLookupBranch[];
  onSelect: (branch: TaxIdLookupBranch) => void;
  onDiscoverMore?: () => void;
  onLookupBranch?: (branchNo: string) => Promise<TaxIdLookupBranch | null>;
  onBranchFound?: (branch: TaxIdLookupBranch) => void;
  discovering?: boolean;
};

export default function TaxIdBranchPickerDialog({
  open,
  onOpenChange,
  taxId,
  branches,
  onSelect,
  onDiscoverMore,
  onLookupBranch,
  onBranchFound,
  discovering,
}: Props) {
  const [filter, setFilter] = useState("");
  const [branchNo, setBranchNo] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState("");

  const q = filter.trim().toLowerCase();
  const filtered = q
    ? branches.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.branchLabel.toLowerCase().includes(q) ||
          (b.address || "").toLowerCase().includes(q) ||
          b.branchNumber.includes(q),
      )
    : branches;

  const handleLookupBranch = async () => {
    if (!onLookupBranch || !branchNo.trim()) return;
    setLookupLoading(true);
    setLookupError("");
    try {
      const found = await onLookupBranch(branchNo.trim());
      if (found) {
        onBranchFound?.(found);
        onSelect(found);
        onOpenChange(false);
        setBranchNo("");
        setFilter("");
      } else {
        setLookupError("ไม่พบสาขานี้ในกรมสรรพากร — ตรวจเลขสาขาหรือลองค้นหาเพิ่ม");
      }
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setFilter("");
          setBranchNo("");
          setLookupError("");
        }
        onOpenChange(o);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>เลือกสาขา — เลขภาษี {taxId}</DialogTitle>
          <DialogDescription>
            มี {branches.length} รายการในรายการ — กรองด้วยชื่อ/ที่อยู่ หรือกรอกเลขสาขาแล้วกดค้นหา
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label className="text-xs text-muted-foreground">ค้นหาในรายการ</Label>
            <div className="relative mt-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="ชื่อ สาขา ที่อยู่..."
                className="pl-8 h-8 text-sm"
                data-testid="input-branch-filter"
              />
            </div>
          </div>

          <div className="rounded-lg border bg-slate-50/80 p-3 space-y-2">
            <Label className="text-xs font-medium">รู้เลขสาขา — ค้นหาจากกรมสรรพากร</Label>
            <div className="flex gap-2">
              <Input
                value={branchNo}
                onChange={(e) => {
                  setBranchNo(e.target.value.replace(/\D/g, "").slice(0, 5));
                  setLookupError("");
                }}
                placeholder="เช่น 0, 3, 00015"
                className="h-8 text-sm font-mono flex-1"
                data-testid="input-branch-number"
                onKeyDown={(e) => e.key === "Enter" && handleLookupBranch()}
              />
              <Button
                type="button"
                size="sm"
                className="h-8 shrink-0"
                disabled={lookupLoading || !branchNo.trim() || !onLookupBranch}
                onClick={handleLookupBranch}
                data-testid="button-lookup-branch-no"
              >
                {lookupLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "ค้นหา"}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              สำนักงานใหญ่ = 0 หรือ 00000 · สาขาย่อยใส่เลขสาขา (เช่น 3, 15, 428)
            </p>
            {lookupError ? <p className="text-xs text-destructive">{lookupError}</p> : null}
          </div>
        </div>

        <div className="max-h-[min(280px,45vh)] overflow-auto space-y-2 pr-1">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">ไม่พบรายการ — ลองกรอกเลขสาขาด้านบน</p>
          ) : (
            filtered.map((b) => (
              <button
                key={`${b.branchNumber}-${b.source}-${b.contactId ?? b.name}`}
                type="button"
                className="w-full text-left rounded-lg border p-3 hover:bg-slate-50 transition-colors"
                onClick={() => {
                  onSelect(b);
                  onOpenChange(false);
                }}
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">{b.branchNumber}</span>
                  <span>{b.branchLabel}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {b.source === "local" ? "ในระบบ" : "กรมสรรพากร"}
                  </span>
                </div>
                <div className="text-sm mt-1">{b.name}</div>
                {b.address ? (
                  <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{b.address}</div>
                ) : null}
              </button>
            ))
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          {onDiscoverMore ? (
            <Button type="button" variant="outline" onClick={onDiscoverMore} disabled={discovering}>
              {discovering ? "กำลังค้นหา..." : "ค้นหาสาขาเพิ่ม (สแกน 0–24)"}
            </Button>
          ) : null}
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
