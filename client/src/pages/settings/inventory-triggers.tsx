import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "@/components/layout";
import SettingsTabs from "@/components/settings-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCompany } from "@/lib/company-context";
import { Warehouse, PackagePlus, PackageMinus, Info, Package, Save, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";

interface InventoryTriggers {
  gr_approve: boolean;
  purchase_invoice_stock: boolean;
  invoice_deduct: boolean;
  credit_note_return: boolean;
  pos_sale_deduct: boolean;
  pos_void_restore: boolean;
  ecommerce_shipping_out: boolean;
  manufacturing_complete: boolean;
  goods_requisition_deduct: boolean;
}

type CompanyInventoryForm = {
  inventoryCostingMethod: string;
  inventoryAccountingMethod: string;
  stockEntrySource: string;
  ecomAutoReceiveStock: boolean;
};

const TRIGGER_GROUPS = [
  {
    label: "รับสินค้าเข้า — เอกสารอื่น / คลัง",
    color: "bg-green-50 border-green-200",
    badgeColor: "bg-green-100 text-green-700",
    icon: PackagePlus,
    iconColor: "text-green-600",
    items: [
      {
        key: "gr_approve",
        label: "ใบรับสินค้า (GR) — อัปเดตคลัง",
        desc: "เมื่อเลือกรับเข้าที่ GR ด้านบน: เปิด = เพิ่มยอดในคลังที่เลือกในแถว (สต๊อกการ์ดยังบันทึกตามปกติ)",
      },
      {
        key: "purchase_invoice_stock",
        label: "เอกสารซื้อ (AP) — อัปเดตคลัง",
        desc: "เมื่อเลือกรับเข้าที่ AP ด้านบน: เปิด = เพิ่มยอดในคลังที่เลือกในแถว",
      },
      { key: "credit_note_return", label: "ใบลดหนี้ (รับสินค้าคืน)", desc: "ใบลดหนี้ที่เปิดรับสินค้าคืน → เพิ่มสต๊อกคลัง" },
      { key: "pos_void_restore", label: "POS — Void บิล", desc: "ยกเลิกบิล POS → คืนสต๊อกกลับคลัง" },
    ],
  },
  {
    label: "ตัดสินค้าออก",
    color: "bg-orange-50 border-orange-200",
    badgeColor: "bg-orange-100 text-orange-700",
    icon: PackageMinus,
    iconColor: "text-orange-600",
    items: [
      {
        key: "invoice_deduct",
        label: "ใบกำกับภาษี (TIV)",
        desc: "ออก/อนุมัติ TIV → ตัดสต๊อก (IV เป็นลูกหนี้ ไม่ตัด)",
      },
      { key: "pos_sale_deduct", label: "POS — บันทึกการขาย", desc: "บันทึกบิลขาย POS → หักสต๊อกออกจากคลัง" },
      { key: "ecommerce_shipping_out", label: "Ecommerce — จัดส่ง", desc: "ออเดอร์สถานะกำลังจัดส่ง → หักสต๊อก" },
      { key: "goods_requisition_deduct", label: "ใบเบิกสินค้า", desc: "อนุมัติใบเบิก → หักสต๊อกออกจากคลัง" },
    ],
  },
  {
    label: "ทั้งรับและตัด",
    color: "bg-blue-50 border-blue-200",
    badgeColor: "bg-blue-100 text-blue-700",
    icon: Warehouse,
    iconColor: "text-blue-600",
    items: [
      {
        key: "manufacturing_complete",
        label: "ใบสั่งผลิต — ผลิตเสร็จ",
        desc: "หักวัตถุดิบ (คลังต้นทาง) + เพิ่มสำเร็จรูป (คลังปลายทาง)",
      },
    ],
  },
];

export default function InventorySettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { selectedCompanyId, companies } = useCompany();
  const company = companies.find((c) => c.id === selectedCompanyId) || null;

  const { data: permData } = useQuery<any>({
    queryKey: ["/api/permissions/me", selectedCompanyId],
    queryFn: async () => {
      const params = selectedCompanyId ? `?companyId=${selectedCompanyId}` : "";
      const r = await fetch(`/api/permissions/me${params}`, { credentials: "include" });
      if (!r.ok) return null;
      return r.json();
    },
    staleTime: 60000,
  });
  const hasPurchasesModule = permData?.role === "admin" || permData?.permissions?.purchases !== false;

  const [companyForm, setCompanyForm] = useState<CompanyInventoryForm>({
    inventoryCostingMethod: "moving_average",
    inventoryAccountingMethod: "none",
    stockEntrySource: "gr",
    ecomAutoReceiveStock: false,
  });
  const [triggers, setTriggers] = useState<InventoryTriggers | null>(null);

  useEffect(() => {
    if (company) {
      setCompanyForm({
        inventoryCostingMethod: (company as any).inventoryCostingMethod || "moving_average",
        inventoryAccountingMethod: (company as any).inventoryAccountingMethod || "none",
        stockEntrySource: (company as any).stockEntrySource || "gr",
        ecomAutoReceiveStock: (company as any).ecomAutoReceiveStock || false,
      });
    }
  }, [company]);

  const { data: triggersData, isLoading: triggersLoading } = useQuery<InventoryTriggers>({
    queryKey: ["/api/settings/inventory-triggers", selectedCompanyId],
    queryFn: async () => {
      const r = await fetch(`/api/settings/inventory-triggers?companyId=${selectedCompanyId}`, { credentials: "include" });
      if (!r.ok) throw new Error("โหลดการตั้งค่าไม่สำเร็จ");
      return r.json();
    },
    enabled: !!selectedCompanyId,
  });

  useEffect(() => {
    if (triggersData) setTriggers(triggersData);
  }, [triggersData]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedCompanyId || !triggers) throw new Error("ไม่พบบริษัท");
      const [companyRes, triggersRes] = await Promise.all([
        fetch(`/api/companies/${selectedCompanyId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(companyForm),
        }),
        fetch(`/api/settings/inventory-triggers?companyId=${selectedCompanyId}`, {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(triggers),
        }),
      ]);
      if (!companyRes.ok) {
        const err = await companyRes.json().catch(() => ({}));
        throw new Error(err.message || "บันทึกนโยบายคลังไม่สำเร็จ");
      }
      if (!triggersRes.ok) throw new Error("บันทึกทริกเกอร์ไม่สำเร็จ");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/companies"] });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/inventory-triggers", selectedCompanyId] });
      toast({ title: "บันทึกการตั้งค่าคลังสินค้าสำเร็จ" });
    },
    onError: (e: any) => toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" }),
  });

  const handleToggle = (key: keyof InventoryTriggers, value: boolean) => {
    setTriggers((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const loading = !company || triggersLoading || !triggers;

  return (
    <Layout>
      <SettingsTabs />
      <div className="p-6 max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Warehouse className="h-5 w-5 text-amber-600" />
            ตั้งค่าคลังสินค้า
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            นโยบายรับเข้า + ทริกเกอร์เอกสาร — สองส่วนทำงานร่วมกัน (ดูคำอธิบายด้านล่าง)
          </p>
        </div>

        <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm text-blue-800">
          <Info className="h-4 w-4 mt-0.5 shrink-0" />
          <div className="space-y-2">
            <p>
              <strong>เอกสารรับเข้า</strong> = เลือกว่า GR หรือ AP เป็นต้นทางบันทึกสต๊อกการ์ดและยอดรวม
            </p>
            <p>
              <strong>ทริกเกอร์</strong> = เปิด/ปิดการอัปเดตยอดแยกคลัง และเอกสารอื่น (ขาย POS E-com เบิก ฯลฯ)
              — ไม่ซ้ำกันเพราะทำคนละชั้น
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-muted-foreground">กำลังโหลด...</div>
        ) : (
          <>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Package className="h-4 w-4 text-amber-600" />
                  นโยบายสต๊อก (ระดับบริษัท)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-gray-700 mb-2">วิธีคำนวณต้นทุน (TAS 2)</p>
                  <div className="flex flex-col md:flex-row gap-2">
                    {(
                      [
                        { id: "moving_average", label: "ถัวเฉลี่ยเคลื่อนที่" },
                        { id: "fifo", label: "เข้าก่อนออกก่อน" },
                        { id: "specific", label: "ระบุเฉพาะเจาะจง" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCompanyForm((p) => ({ ...p, inventoryCostingMethod: m.id }))}
                        className={`flex-1 rounded-lg border-2 p-3 text-left text-sm ${
                          companyForm.inventoryCostingMethod === m.id
                            ? "border-amber-400 bg-amber-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t">
                  <p className="text-xs font-medium text-gray-700 mb-2">เอกสารรับสต๊อกเข้า (สต๊อกการ์ด + ยอดรวม)</p>
                  <p className="text-xs text-muted-foreground mb-2">
                    เลือกอย่างใดอย่างหนึ่ง — อีกฝั่งจะไม่รับสต๊อกอัตโนมัติ
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setCompanyForm((p) => ({ ...p, stockEntrySource: "gr" }))}
                      className={`flex-1 rounded-lg border-2 p-3 text-left text-sm ${
                        companyForm.stockEntrySource === "gr"
                          ? "border-cyan-400 bg-cyan-50"
                          : "border-gray-200"
                      }`}
                    >
                      <span className="font-semibold">ใบรับสินค้า (GR)</span>
                      <p className="text-xs text-muted-foreground mt-1">อนุมัติ GR = รับเข้า</p>
                    </button>
                    {hasPurchasesModule && (
                      <button
                        type="button"
                        onClick={() => setCompanyForm((p) => ({ ...p, stockEntrySource: "purchase_invoice" }))}
                        className={`flex-1 rounded-lg border-2 p-3 text-left text-sm ${
                          companyForm.stockEntrySource === "purchase_invoice"
                            ? "border-indigo-400 bg-indigo-50"
                            : "border-gray-200"
                        }`}
                      >
                        <span className="font-semibold">เอกสารซื้อ (AP)</span>
                        <p className="text-xs text-muted-foreground mt-1">บันทึก AP = รับเข้า</p>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <div>
                    <p className="text-sm font-medium">รับสต๊อกอัตโนมัติ (E-Commerce)</p>
                    <p className="text-xs text-muted-foreground">Sync ออเดอร์ → สร้าง GR และรับสต๊อก</p>
                  </div>
                  <Switch
                    checked={companyForm.ecomAutoReceiveStock}
                    onCheckedChange={(v) => setCompanyForm((p) => ({ ...p, ecomAutoReceiveStock: v }))}
                  />
                </div>
              </CardContent>
            </Card>

            {TRIGGER_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <Card key={group.label} className={`border ${group.color}`}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Icon className={`h-4 w-4 ${group.iconColor}`} />
                      ทริกเกอร์ — {group.label}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {group.items.map((item) => {
                      const key = item.key as keyof InventoryTriggers;
                      const enabled = triggers[key] ?? true;
                      const dimGr =
                        key === "gr_approve" && companyForm.stockEntrySource !== "gr";
                      const dimAp =
                        key === "purchase_invoice_stock" &&
                        companyForm.stockEntrySource !== "purchase_invoice";
                      return (
                        <div
                          key={item.key}
                          className={`flex items-start justify-between gap-4 ${dimGr || dimAp ? "opacity-50" : ""}`}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium text-sm">{item.label}</span>
                              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${group.badgeColor} border-0`}>
                                {enabled ? "เปิด" : "ปิด"}
                              </Badge>
                              {dimGr && (
                                <Badge variant="outline" className="text-[10px]">
                                  ไม่ใช้ — รับเข้าที่ AP
                                </Badge>
                              )}
                              {dimAp && (
                                <Badge variant="outline" className="text-[10px]">
                                  ไม่ใช้ — รับเข้าที่ GR
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                          </div>
                          <Switch
                            checked={enabled}
                            disabled={saveMutation.isPending}
                            onCheckedChange={(v) => handleToggle(key, v)}
                          />
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              );
            })}

            <div className="flex justify-end">
              <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                บันทึกทั้งหมด
              </Button>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
