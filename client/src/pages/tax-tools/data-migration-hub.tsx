import { useState, useRef, useMemo } from "react";
import Layout from "@/components/layout";
import { useCompany } from "@/lib/company-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import {
  ArrowRight, Download, Upload, Wand2, Save, Trash2, FileSpreadsheet,
  CheckCircle2, AlertTriangle, XCircle, ExternalLink, Factory, Database,
  ChevronRight, Loader2, RefreshCw, Calculator,
} from "lucide-react";

type Step = "pick" | "upload" | "map" | "preview" | "done";

interface TargetMeta {
  id: string;
  label: string;
  category: string;
  phase: number;
  phaseLabel: string;
  description: string;
  templateUrl: string;
  importPagePath: string;
  fieldCount: number;
  maxRows?: number;
}

interface Profile {
  id: number;
  name: string;
  targetType: string;
  headerRow: number;
  sheetName: string | null;
  columnMapping: Record<string, string | null>;
  transformRules: Record<string, unknown>;
}

const MES_COMMIT_TARGETS = new Set(["mes_work_order", "mes_unit", "mes_assembly_part"]);

const CATEGORY_LABELS: Record<string, string> = {
  master: "ข้อมูลหลัก",
  sales: "ขาย",
  purchases: "ซื้อ/จ่าย",
  accounting: "บัญชี",
  inventory: "คลัง",
  manufacturing: "การผลิต",
};

export default function DataMigrationHub() {
  const { selectedCompany } = useCompany();
  const companyId = selectedCompany?.id;
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("pick");
  const [targetId, setTargetId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [headerRow, setHeaderRow] = useState(1);
  const [sheetName, setSheetName] = useState("");
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [sourceHeaders, setSourceHeaders] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string | null>>({});
  const [dateFormat, setDateFormat] = useState("auto");
  const [preview, setPreview] = useState<any>(null);
  const [profileId, setProfileId] = useState<string>("");
  const [saveProfileOpen, setSaveProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [committing, setCommitting] = useState(false);

  const { data: meta } = useQuery<{ phases: { phase: number; label: string; hint: string }[]; targets: TargetMeta[] }>({
    queryKey: ["/api/data-migration/meta"],
    queryFn: async () => {
      const r = await fetch("/api/data-migration/meta", { credentials: "include" });
      if (!r.ok) throw new Error("โหลดไม่สำเร็จ");
      return r.json();
    },
  });

  const { data: targetDetail } = useQuery({
    queryKey: ["/api/data-migration/target", targetId],
    queryFn: async () => {
      const r = await fetch(`/api/data-migration/target/${targetId}`, { credentials: "include" });
      if (!r.ok) throw new Error("โหลดไม่สำเร็จ");
      return r.json();
    },
    enabled: !!targetId,
  });

  const { data: profiles = [] } = useQuery<Profile[]>({
    queryKey: ["/api/data-migration/profiles", companyId, targetId],
    queryFn: async () => {
      const p = new URLSearchParams({ companyId: String(companyId) });
      if (targetId) p.set("targetType", targetId);
      const r = await fetch(`/api/data-migration/profiles?${p}`, { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
    enabled: !!companyId,
  });

  const targetsByPhase = useMemo(() => {
    if (!meta?.targets) return new Map<number, TargetMeta[]>();
    const m = new Map<number, TargetMeta[]>();
    for (const t of meta.targets) {
      if (!m.has(t.phase)) m.set(t.phase, []);
      m.get(t.phase)!.push(t);
    }
    return m;
  }, [meta]);

  const selectedTarget = meta?.targets.find(t => t.id === targetId);

  const analyzeMutation = useMutation({
    mutationFn: async (f: File) => {
      const fd = new FormData();
      fd.append("file", f);
      fd.append("targetType", targetId);
      fd.append("headerRow", String(headerRow));
      if (sheetName) fd.append("sheetName", sheetName);
      const r = await fetch("/api/data-migration/analyze", { method: "POST", body: fd, credentials: "include" });
      if (!r.ok) { const e = await r.json(); throw new Error(e.message || "วิเคราะห์ไม่สำเร็จ"); }
      return r.json();
    },
    onSuccess: (data) => {
      setSourceHeaders(data.headers);
      setSheetNames(data.sheetNames || []);
      setColumnMapping(data.suggestedMapping || {});
      setStep("map");
      toast({ title: `พบ ${data.rowCount} แถว — จับคู่คอลัมน์อัตโนมัติแล้ว` });
    },
    onError: (e: Error) => toast({ title: "วิเคราะห์ไม่สำเร็จ", description: e.message, variant: "destructive" }),
  });

  const transformMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("ไม่มีไฟล์");
      const fd = new FormData();
      fd.append("file", file);
      fd.append("targetType", targetId);
      fd.append("headerRow", String(headerRow));
      fd.append("columnMapping", JSON.stringify(columnMapping));
      fd.append("transformRules", JSON.stringify({ dateFormat, trimValues: true }));
      if (sheetName) fd.append("sheetName", sheetName);
      const r = await fetch("/api/data-migration/transform", { method: "POST", body: fd, credentials: "include" });
      if (!r.ok) { const e = await r.json(); throw new Error(e.message || "แปลงไม่สำเร็จ"); }
      return r.json();
    },
    onSuccess: (data) => {
      setPreview(data);
      setStep("preview");
    },
    onError: (e: Error) => toast({ title: "แปลงไม่สำเร็จ", description: e.message, variant: "destructive" }),
  });

  const saveProfileMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/data-migration/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          companyId,
          targetType: targetId,
          name: profileName,
          headerRow,
          sheetName: sheetName || null,
          columnMapping,
          transformRules: { dateFormat },
        }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.message); }
      return r.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/data-migration/profiles"] });
      setSaveProfileOpen(false);
      setProfileName("");
      toast({ title: "บันทึกโปรไฟล์แล้ว" });
    },
    onError: (e: Error) => toast({ title: "บันทึกไม่สำเร็จ", description: e.message, variant: "destructive" }),
  });

  const loadProfile = (p: Profile) => {
    setProfileId(String(p.id));
    setHeaderRow(p.headerRow || 1);
    setSheetName(p.sheetName || "");
    setColumnMapping(p.columnMapping || {});
    if (p.transformRules?.dateFormat) setDateFormat(String(p.transformRules.dateFormat));
    toast({ title: `โหลดโปรไฟล์: ${p.name}` });
  };

  const handleExport = async () => {
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    fd.append("targetType", targetId);
    fd.append("headerRow", String(headerRow));
    fd.append("columnMapping", JSON.stringify(columnMapping));
    fd.append("transformRules", JSON.stringify({ dateFormat, trimValues: true }));
    if (sheetName) fd.append("sheetName", sheetName);
    const r = await fetch("/api/data-migration/export", { method: "POST", body: fd, credentials: "include" });
    if (!r.ok) {
      const e = await r.json();
      toast({ title: "ส่งออกไม่สำเร็จ", description: e.message, variant: "destructive" });
      return;
    }
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `etaxerp_${targetId}_${Date.now()}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "ดาวน์โหลดไฟล์มาตรฐานแล้ว", description: "นำไฟล์นี้ไปเมนูนำเข้าของระบบได้ทันที" });
    setStep("done");
  };

  const handleMesCommit = async () => {
    if (!preview?.outputRows && !preview?.preview) return;
    const rows = preview.preview
      ?.filter((p: any) => p.status === "ok" || p.status === "warning")
      .map((p: any) => p.data) || [];
    if (!rows.length) {
      toast({ title: "ไม่มีแถวที่นำเข้าได้", variant: "destructive" });
      return;
    }
    setCommitting(true);
    try {
      let endpoint = "";
      if (targetId === "mes_work_order") endpoint = "/api/data-migration/commit/mes-work-orders";
      else if (targetId === "mes_unit") endpoint = "/api/data-migration/commit/mes-units";
      else if (targetId === "mes_assembly_part") endpoint = "/api/data-migration/commit/mes-assembly-parts";
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ companyId, rows }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message);
      toast({
        title: `ส่งเข้าระบบสำเร็จ ${data.created} รายการ`,
        description: data.errors?.length ? `มีข้อผิดพลาด ${data.errors.length} รายการ` : undefined,
      });
      setStep("done");
    } catch (e: any) {
      toast({ title: "ส่งเข้าไม่สำเร็จ", description: e.message, variant: "destructive" });
    } finally {
      setCommitting(false);
    }
  };

  const reset = () => {
    setStep("pick");
    setTargetId("");
    setFile(null);
    setPreview(null);
    setColumnMapping({});
    setSourceHeaders([]);
    if (fileRef.current) fileRef.current.value = "";
  };

  const statusIcon = (s: string) => {
    if (s === "ok") return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
    if (s === "warning") return <AlertTriangle className="w-4 h-4 text-amber-600" />;
    return <XCircle className="w-4 h-4 text-red-600" />;
  };

  return (
    <Layout>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 text-indigo-700 text-sm font-medium mb-1">
              <Calculator className="w-4 h-4" /> Tax Tools
            </div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <Database className="w-7 h-7 text-cyan-600" />
              ศูนย์ย้ายข้อมูล / แปลง Excel
            </h1>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              อัปโหลด Excel/CSV จากโปรแกรมใดก็ได้ → จับคู่คอลัมน์ (บันทึกโปรไฟล์) → ได้ไฟล์ตรงฟอร์แมตระบบ → นำเข้าที่เมนูเอกสาร/คู่ค้า/สินค้า
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate("/tax-tools/wht-import")}>
              50 ทวิ / ภงด.1ก
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/legacy-import")}>
              <ExternalLink className="w-4 h-4 mr-1" /> คลังข้อมูลเดิม (CSV)
            </Button>
          </div>
        </div>

        {meta?.phases.map(ph => (
          <Card key={ph.phase} className={step !== "pick" && targetId ? "opacity-60" : ""}>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-cyan-700 border-cyan-200">ขั้น {ph.phase}</Badge>
                <CardTitle className="text-lg">{ph.label}</CardTitle>
              </div>
              <CardDescription>{ph.hint}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {(targetsByPhase.get(ph.phase) || []).map(t => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!companyId}
                    onClick={() => { setTargetId(t.id); setStep("upload"); }}
                    className={`text-left p-3 rounded-xl border transition-all hover:border-cyan-400 hover:bg-cyan-50/50 ${
                      targetId === t.id ? "border-cyan-500 bg-cyan-50 ring-1 ring-cyan-200" : "border-slate-200 bg-white"
                    }`}
                    data-testid={`target-${t.id}`}
                  >
                    <div className="font-medium text-sm text-slate-800">{t.label}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{CATEGORY_LABELS[t.category] || t.category}</div>
                    <div className="text-[10px] text-slate-400 mt-1 line-clamp-2">{t.description}</div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}

        {step !== "pick" && selectedTarget && (
          <Card className="border-cyan-200 shadow-md">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Wand2 className="w-5 h-5 text-cyan-600" />
                {selectedTarget.label}
                <Button variant="ghost" size="sm" className="ml-auto" onClick={reset}>เริ่มใหม่</Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(step === "upload" || step === "map") && (
                <>
                  <div className="flex flex-wrap gap-4 items-end">
                    <div>
                      <Label className="text-xs">แถวหัวคอลัมน์</Label>
                      <Input type="number" min={1} className="w-20 h-9" value={headerRow} onChange={e => setHeaderRow(Number(e.target.value) || 1)} />
                    </div>
                    {sheetNames.length > 1 && (
                      <div>
                        <Label className="text-xs">ชีต</Label>
                        <Select value={sheetName || sheetNames[0]} onValueChange={setSheetName}>
                          <SelectTrigger className="w-40 h-9"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {sheetNames.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                    <div>
                      <Label className="text-xs">รูปแบบวันที่</Label>
                      <Select value={dateFormat} onValueChange={setDateFormat}>
                        <SelectTrigger className="w-44 h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="auto">อัตโนมัติ (→ พ.ศ.)</SelectItem>
                          <SelectItem value="DMY_BE">วัน/เดือน/ปี พ.ศ.</SelectItem>
                          <SelectItem value="DMY_CE">วัน/เดือน/ปี ค.ศ.</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {profiles.length > 0 && (
                      <div>
                        <Label className="text-xs">โปรไฟล์ที่บันทึก</Label>
                        <Select value={profileId} onValueChange={id => {
                          setProfileId(id);
                          const p = profiles.find(x => String(x.id) === id);
                          if (p) loadProfile(p);
                        }}>
                          <SelectTrigger className="w-48 h-9"><SelectValue placeholder="เลือกโปรไฟล์" /></SelectTrigger>
                          <SelectContent>
                            {profiles.filter(p => p.targetType === targetId).map(p => (
                              <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => window.open(selectedTarget.templateUrl, "_blank")}>
                      <Download className="w-4 h-4 mr-1" /> Template ระบบ
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => window.open(`/api/data-migration/template/${targetId}`, "_blank")}>
                      <Download className="w-4 h-4 mr-1" /> Template เปล่า
                    </Button>
                  </div>

                  {step === "upload" && (
                    <div className="border-2 border-dashed rounded-xl p-8 text-center">
                      <input
                        ref={fileRef}
                        type="file"
                        accept=".csv,.xlsx,.xls"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) { setFile(f); analyzeMutation.mutate(f); }
                        }}
                      />
                      <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                      <p className="text-sm text-slate-600 mb-3">เลือกไฟล์จากโปรแกรมเดิม (Excel หรือ CSV)</p>
                      <Button onClick={() => fileRef.current?.click()} disabled={analyzeMutation.isPending}>
                        {analyzeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Upload className="w-4 h-4 mr-1" />}
                        อัปโหลดและวิเคราะห์
                      </Button>
                    </div>
                  )}
                </>
              )}

              {step === "map" && targetDetail && (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600">ลากจิตจับคู่: คอลัมน์ในไฟล์ต้นทาง → ฟิลด์ในระบบเรา</p>
                  <div className="max-h-80 overflow-auto border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead>คอลัมน์ต้นทาง</TableHead>
                          <TableHead></TableHead>
                          <TableHead>ฟิลด์ปลายทาง (etaxerp)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sourceHeaders.map(h => (
                          <TableRow key={h}>
                            <TableCell className="font-mono text-xs">{h}</TableCell>
                            <TableCell><ArrowRight className="w-4 h-4 text-slate-300" /></TableCell>
                            <TableCell>
                              <Select
                                value={columnMapping[h] || "_skip"}
                                onValueChange={v => setColumnMapping(m => ({ ...m, [h]: v === "_skip" ? null : v }))}
                              >
                                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="_skip">— ไม่ใช้ —</SelectItem>
                                  {targetDetail.fields.map((f: any) => (
                                    <SelectItem key={f.key} value={f.key}>
                                      {f.header}{f.required ? " *" : ""}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => setSaveProfileOpen(true)}>
                      <Save className="w-4 h-4 mr-1" /> บันทึกโปรไฟล์
                    </Button>
                    <Button onClick={() => transformMutation.mutate()} disabled={transformMutation.isPending}>
                      {transformMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <ChevronRight className="w-4 h-4 mr-1" />}
                      แปลงและตรวจสอบ
                    </Button>
                  </div>
                </div>
              )}

              {step === "preview" && preview && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Badge className="bg-emerald-100 text-emerald-800">ผ่าน {preview.stats?.ok}</Badge>
                    <Badge className="bg-amber-100 text-amber-800">เตือน {preview.stats?.warning}</Badge>
                    <Badge className="bg-red-100 text-red-800">ผิดพลาด {preview.stats?.error}</Badge>
                    <span className="text-xs text-slate-400">รวม {preview.stats?.total} แถว</span>
                  </div>
                  <div className="max-h-64 overflow-auto border rounded-lg text-xs">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-8"></TableHead>
                          <TableHead>#</TableHead>
                          <TableHead>สถานะ</TableHead>
                          <TableHead>หมายเหตุ</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(preview.preview || []).slice(0, 30).map((p: any) => (
                          <TableRow key={p.row}>
                            <TableCell>{statusIcon(p.status)}</TableCell>
                            <TableCell>{p.row}</TableCell>
                            <TableCell>{p.status}</TableCell>
                            <TableCell className="text-slate-500">{p.issues?.join(", ") || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button onClick={handleExport}>
                      <Download className="w-4 h-4 mr-1" /> ดาวน์โหลด Excel มาตรฐาน
                    </Button>
                    {MES_COMMIT_TARGETS.has(targetId) && (
                      <Button variant="secondary" onClick={handleMesCommit} disabled={committing}>
                        {committing ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Factory className="w-4 h-4 mr-1" />}
                        ส่งเข้า MES โดยตรง
                      </Button>
                    )}
                    {!MES_COMMIT_TARGETS.has(targetId) && selectedTarget && (
                      <Button variant="outline" onClick={() => navigate(selectedTarget.importPagePath)}>
                        <ExternalLink className="w-4 h-4 mr-1" /> ไปหน้านำเข้า
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => transformMutation.mutate()}>
                      <RefreshCw className="w-4 h-4 mr-1" /> แปลงใหม่
                    </Button>
                  </div>
                </div>
              )}

              {step === "done" && (
                <div className="text-center py-6 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                  <p className="font-medium">ขั้นตอนแปลงข้อมูลเสร็จแล้ว</p>
                  <p className="text-sm text-slate-500">นำไฟล์ที่ดาวน์โหลดไปเมนูนำเข้า หรือทำประเภทถัดไปตามลำดับขั้น</p>
                  <div className="flex justify-center gap-2">
                    {selectedTarget && (
                      <Button variant="outline" onClick={() => navigate(selectedTarget.importPagePath)}>
                        ไปนำเข้า {selectedTarget.label}
                      </Button>
                    )}
                    <Button onClick={reset}>ย้ายประเภทอื่น</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {!companyId && (
          <p className="text-center text-amber-600 text-sm">กรุณาเลือกบริษัทก่อนใช้งานศูนย์ย้ายข้อมูล</p>
        )}
      </div>

      <Dialog open={saveProfileOpen} onOpenChange={setSaveProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>บันทึกโปรไฟล์จับคู่</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-500">ตั้งชื่อให้จำได้ เช่น &quot;Export จากโปรแกรม X — ใบแจ้งหนี้&quot;</p>
          <Input value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="ชื่อโปรไฟล์" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSaveProfileOpen(false)}>ยกเลิก</Button>
            <Button disabled={!profileName.trim() || saveProfileMutation.isPending} onClick={() => saveProfileMutation.mutate()}>
              บันทึก
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
