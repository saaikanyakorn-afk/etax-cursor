import Layout from "@/components/layout";
import SettingsTabs from "@/components/settings-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AccountCombobox } from "@/components/account-combobox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Banknote, Plus, Pencil, Trash2, Save, X, Star, Loader2, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCompany } from "@/lib/company-context";
import { useLanguage } from "@/hooks/use-language";
import {
  paymentMethodsApiUrl,
  paymentMethodDirectionLabel,
  type PaymentMethodDirection,
} from "@shared/payment-method-direction";

interface PaymentMethodRow {
  id?: number;
  name: string;
  nameTh: string;
  accountCode: string;
  accountId: number | null;
  active: boolean;
  isDefault: boolean;
  sortOrder: number;
  bankName?: string;
  bankAccountNo?: string;
  direction?: PaymentMethodDirection;
}

const TAB_META: Record<
  PaymentMethodDirection,
  { title: string; subtitle: string; note: string; addLabel: string; emptyLabel: string }
> = {
  receive: {
    title: "วิธีรับเงิน",
    subtitle: "บัญชีธนาคาร/เงินสดที่รับจากลูกค้า — ใช้กับใบเสร็จ รับเงิน ใบวางบิล (AR)",
    note: "เมื่อบันทึกรับเงิน ระบบลงบัญชีเดบิตตามบัญชีที่ผูกไว้ในชุดรับเงินเท่านั้น",
    addLabel: "เพิ่มวิธีรับเงิน",
    emptyLabel: "ยังไม่มีวิธีรับเงิน",
  },
  pay: {
    title: "วิธีจ่ายเงิน",
    subtitle: "บัญชีธนาคาร/เงินสดที่จ่ายให้เจ้าหนี้ — ใช้กับใบสำคัญจ่าย จ่ายเงิน ซื้อ/ค่าใช้จ่าย (AP)",
    note: "เมื่อบันทึกจ่ายเงิน ระบบลงบัญชีเครดิตตามบัญชีที่ผูกไว้ในชุดจ่ายเงินเท่านั้น (แยกจากชุดรับ)",
    addLabel: "เพิ่มวิธีจ่ายเงิน",
    emptyLabel: "ยังไม่มีวิธีจ่ายเงิน",
  },
};

function PaymentMethodPanel({
  direction,
  companyId,
  accountsList,
  acctName,
}: {
  direction: PaymentMethodDirection;
  companyId: number | undefined;
  accountsList: any[];
  acctName: (a: any) => string;
}) {
  const meta = TAB_META[direction];
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<PaymentMethodRow | null>(null);
  const [addForm, setAddForm] = useState<PaymentMethodRow | null>(null);

  const { data: methods = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/payment-methods", companyId, direction],
    queryFn: async () => {
      const r = await fetch(paymentMethodsApiUrl(companyId!, direction), {
        credentials: "include",
        cache: "no-cache",
      });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
    enabled: !!companyId,
  });

  /** เงินสด/ธนาคารลงรายการได้ — รหัส 10xxxxxx ไม่รวมหัวข้อหมวด 144, 150 */
  const cashBankFilter = (a: any) =>
    (a.type === "asset" || a.type === "assets") && String(a.code || "").startsWith("10");

  const saveMutation = useMutation({
    mutationFn: async (data: PaymentMethodRow) => {
      const url = data.id ? `/api/payment-methods/${data.id}` : "/api/payment-methods";
      const method = data.id ? "PATCH" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...data, companyId, direction }),
      });
      if (!r.ok) {
        const ct = r.headers.get("content-type") || "";
        if (ct.includes("application/json")) throw new Error((await r.json()).message);
        throw new Error(`เซิร์ฟเวอร์ตอบสนองผิดพลาด (${r.status})`);
      }
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods", companyId, direction] });
      setEditingId(null);
      setEditForm(null);
      setAddForm(null);
      toast({ title: "บันทึกสำเร็จ", variant: "success" as any });
    },
    onError: (e: Error) => {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const r = await fetch(`/api/payment-methods/${id}`, { method: "DELETE", credentials: "include" });
      if (!r.ok) throw new Error("Failed");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods", companyId, direction] });
      toast({ title: "ลบสำเร็จ", variant: "success" as any });
    },
  });

  const startEdit = (m: any) => {
    setEditingId(m.id);
    setEditForm({
      id: m.id,
      name: m.name,
      nameTh: m.nameTh || "",
      accountCode: m.accountCode,
      accountId: m.accountId,
      active: m.active,
      isDefault: m.isDefault || false,
      sortOrder: m.sortOrder || 0,
      bankName: m.bankName || "",
      bankAccountNo: m.bankAccountNo || "",
      direction,
    });
    setAddForm(null);
  };

  const startAdd = () => {
    setAddForm({
      name: "",
      nameTh: "",
      accountCode: "",
      accountId: null,
      active: true,
      isDefault: false,
      sortOrder: (methods.length + 1) * 10,
      bankName: "",
      bankAccountNo: "",
      direction,
    });
    setEditingId(null);
    setEditForm(null);
  };

  return (
    <Card className="flexy-card">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div>
          <CardTitle className="text-base font-medium">{meta.title}</CardTitle>
          <p className="text-xs text-slate-500 mt-1">{meta.subtitle}</p>
        </div>
        <Button
          data-testid={`button-add-payment-method-${direction}`}
          size="sm"
          onClick={startAdd}
          className="bg-[#fb9678] hover:bg-[#fb9678]/90 text-white rounded-lg"
        >
          <Plus className="h-4 w-4 mr-1" /> {meta.addLabel}
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm table-fixed">
              <colgroup>
                <col className="w-[4%]" />
                <col className="w-[11%]" />
                <col className="w-[12%]" />
                <col className="w-[16%]" />
                <col className="w-[28%]" />
                <col className="w-[8%]" />
                <col className="w-[8%]" />
                <col className="w-[13%]" />
              </colgroup>
              <thead>
                <tr className="border-b bg-slate-50">
                  <th className="px-3 py-2 text-left font-medium text-slate-600">#</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-600">ชื่อ (EN)</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-600">ชื่อ (TH)</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-600">บัญชี</th>
                  <th className="px-3 py-2 text-left font-medium text-slate-600">ธนาคาร / เลขที่บัญชี</th>
                  <th className="px-3 py-2 text-center font-medium text-slate-600">เริ่มต้น</th>
                  <th className="px-3 py-2 text-center font-medium text-slate-600">เปิดใช้</th>
                  <th className="px-3 py-2 text-center font-medium text-slate-600">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {addForm && (
                  <tr className="border-b bg-green-50/50">
                    <td className="px-3 py-2 text-slate-400">ใหม่</td>
                    <td className="px-3 py-2">
                      <Input
                        data-testid={`input-new-name-${direction}`}
                        value={addForm.name}
                        onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                        className="h-8 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <Input
                        value={addForm.nameTh}
                        onChange={(e) => setAddForm({ ...addForm, nameTh: e.target.value })}
                        className="h-8 text-sm"
                      />
                    </td>
                    <td className="px-3 py-2 max-w-0">
                      <AccountCombobox
                        compact
                        accounts={accountsList}
                        value={addForm.accountCode}
                        onChange={(code, _name, acc) =>
                          setAddForm((prev) =>
                            prev ? { ...prev, accountCode: code, accountId: acc?.id ?? null } : prev,
                          )
                        }
                        filterFn={cashBankFilter}
                        testId="select-new-account"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-col gap-1 min-w-[11rem]">
                        <Input
                          value={addForm.bankName || ""}
                          onChange={(e) => setAddForm({ ...addForm, bankName: e.target.value })}
                          placeholder="ชื่อธนาคาร"
                          className="h-8 text-sm w-full"
                        />
                        <Input
                          value={addForm.bankAccountNo || ""}
                          onChange={(e) => setAddForm({ ...addForm, bankAccountNo: e.target.value })}
                          placeholder="เลขที่บัญชี"
                          className="h-8 text-sm w-full font-mono"
                        />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <Switch checked={addForm.isDefault} onCheckedChange={(v) => setAddForm({ ...addForm, isDefault: v })} />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <Switch checked={addForm.active} onCheckedChange={(v) => setAddForm({ ...addForm, active: v })} />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600" onClick={() => saveMutation.mutate(addForm)} disabled={saveMutation.isPending}>
                          <Save className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setAddForm(null)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
                {methods.map((m: any, idx: number) => (
                  <tr key={m.id} className={`border-b hover:bg-slate-50/50 ${editingId === m.id ? "bg-blue-50/50" : ""}`}>
                    {editingId === m.id && editForm ? (
                      <>
                        <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <Input value={editForm.name} onChange={(e) => setEditForm((p) => (p ? { ...p, name: e.target.value } : p))} className="h-8 text-sm" />
                        </td>
                        <td className="px-3 py-2">
                          <Input value={editForm.nameTh} onChange={(e) => setEditForm((p) => (p ? { ...p, nameTh: e.target.value } : p))} className="h-8 text-sm" />
                        </td>
                        <td className="px-3 py-2 max-w-0">
                          <AccountCombobox
                            compact
                            accounts={accountsList}
                            value={editForm.accountCode}
                            onChange={(code, _name, acc) =>
                              setEditForm((p) =>
                                p ? { ...p, accountCode: code, accountId: acc?.id ?? null } : p,
                              )
                            }
                            filterFn={cashBankFilter}
                            testId={`select-edit-account-${m.id}`}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex flex-col gap-1 min-w-[11rem]">
                            <Input
                              value={editForm.bankName || ""}
                              onChange={(e) => setEditForm((p) => (p ? { ...p, bankName: e.target.value } : p))}
                              placeholder="ชื่อธนาคาร"
                              className="h-8 text-sm w-full"
                            />
                            <Input
                              value={editForm.bankAccountNo || ""}
                              onChange={(e) => setEditForm((p) => (p ? { ...p, bankAccountNo: e.target.value } : p))}
                              placeholder="เลขที่บัญชี"
                              className="h-8 text-sm w-full font-mono"
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Switch checked={editForm.isDefault} onCheckedChange={(v) => setEditForm((p) => (p ? { ...p, isDefault: v } : p))} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Switch checked={editForm.active} onCheckedChange={(v) => setEditForm((p) => (p ? { ...p, active: v } : p))} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600" onClick={() => saveMutation.mutate(editForm)} disabled={saveMutation.isPending}>
                              <Save className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setEditingId(null); setEditForm(null); }}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                        <td className="px-3 py-2 font-medium">{m.name}</td>
                        <td className="px-3 py-2 text-slate-600">{m.nameTh || "-"}</td>
                        <td className="px-3 py-2 max-w-0">
                          {(() => {
                            const linked = accountsList.find((a: any) => a.code === m.accountCode);
                            return (
                              <span
                                className="inline-flex max-w-full truncate px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-mono"
                                title={linked ? `${linked.code} — ${acctName(linked)}` : m.accountCode}
                              >
                                {m.accountCode}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-600">
                          {m.bankName || m.bankAccountNo ? (
                            <>
                              {m.bankName && <div>{m.bankName}</div>}
                              {m.bankAccountNo && <div className="font-mono">{m.bankAccountNo}</div>}
                            </>
                          ) : (
                            <span className="text-slate-300">-</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">{m.isDefault && <Star className="h-4 w-4 text-yellow-500 mx-auto fill-yellow-500" />}</td>
                        <td className="px-3 py-2 text-center">
                          <span className={`inline-block w-2 h-2 rounded-full ${m.active ? "bg-green-500" : "bg-slate-300"}`} />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => startEdit(m)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-red-500"
                              onClick={() => {
                                if (confirm(`ลบ${meta.title}นี้?`)) deleteMutation.mutate(m.id);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
                {methods.length === 0 && !addForm && (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-slate-400">
                      {meta.emptyLabel}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-100">
          <p className="text-xs text-amber-700">
            <strong>หมายเหตุ ({paymentMethodDirectionLabel(direction)}):</strong> {meta.note}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PaymentMethodSettings() {
  const { acctName } = useLanguage();
  const { selectedCompanyId } = useCompany();

  const { data: accountsList = [] } = useQuery<any[]>({
    queryKey: ["/api/accounts", selectedCompanyId],
    queryFn: async () => {
      const r = await fetch(`/api/accounts?companyId=${selectedCompanyId}`, { credentials: "include" });
      if (!r.ok) return [];
      return r.json();
    },
    enabled: !!selectedCompanyId,
  });

  return (
    <Layout>
      <SettingsTabs />
      <div className="p-4 md:p-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#fb9678]/15 flex items-center justify-center">
            <Banknote className="h-5 w-5 text-[#fb9678]" />
          </div>
          <div>
            <h1 className="text-xl font-medium text-slate-800">ตั้งค่าวิธีรับ–จ่ายเงิน</h1>
            <p className="text-sm text-slate-500">
              แยกบัญชีธนาคารรับกับจ่าย — ลงบัญชีอัตโนมัติตามชุดที่เลือกในแต่ละทิศทาง
            </p>
          </div>
        </div>

        <Tabs defaultValue="receive" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-2 mb-4">
            <TabsTrigger value="receive" className="gap-2" data-testid="tab-payment-receive">
              <ArrowDownLeft className="h-4 w-4" /> รับเงิน
            </TabsTrigger>
            <TabsTrigger value="pay" className="gap-2" data-testid="tab-payment-pay">
              <ArrowUpRight className="h-4 w-4" /> จ่ายเงิน
            </TabsTrigger>
          </TabsList>
          <TabsContent value="receive">
            <PaymentMethodPanel direction="receive" companyId={selectedCompanyId} accountsList={accountsList} acctName={acctName} />
          </TabsContent>
          <TabsContent value="pay">
            <PaymentMethodPanel direction="pay" companyId={selectedCompanyId} accountsList={accountsList} acctName={acctName} />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
