/**
 * ตัวอย่างหน้าเลือกโมดูล — ETAXCENTER (etaxcenter.com)
 * เจ้าของสำนักงานเห็นทุกโมดูล | สลับดูแบบลูกค้าร้องได้
 */
import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { useQuery } from "@tanstack/react-query";
import {
  Building2, Calculator, ShoppingCart, Monitor, Users, LayoutGrid,
  Fuel, BarChart3, Warehouse, Lock, Sparkles, LogOut, Home,
  Factory, FileText, CreditCard, Truck, Kanban,
} from "lucide-react";

type ModuleTier = "core" | "internal" | "sell" | "ready";

interface EtaxModuleCard {
  key: string;
  label: string;
  labelEn: string;
  icon: typeof Calculator;
  color: string;
  bgColor: string;
  href: string;
  tier: ModuleTier;
  tierLabel: string;
}

const ETAX_MODULES: EtaxModuleCard[] = [
  { key: "accounting", label: "ระบบบัญชี", labelEn: "Accounting Core", icon: Calculator, color: "#539BFF", bgColor: "bg-blue-50", href: "/dashboard/analytical", tier: "core", tierLabel: "คอร์" },
  { key: "firm-mgmt", label: "บริหารสำนักงาน", labelEn: "Firm Management", icon: Building2, color: "#05b187", bgColor: "bg-green-50", href: "/firm-mgmt/dashboard", tier: "internal", tierLabel: "ใช้เอง" },
  { key: "etax-hub", label: "บอร์ดงาน", labelEn: "Work Board", icon: Kanban, color: "#8b5cf6", bgColor: "bg-violet-50", href: "/etax-hub/board", tier: "internal", tierLabel: "ใช้เอง · ไม่ขาย" },
  { key: "ecommerce", label: "อีคอมเมิร์ซ", labelEn: "E-Commerce", icon: ShoppingCart, color: "#fb9678", bgColor: "bg-orange-50", href: "/ecommerce/dashboard", tier: "sell", tierLabel: "ขายให้ลูกค้า" },
  { key: "pos", label: "ขายหน้าร้าน", labelEn: "POS", icon: Monitor, color: "#03c9d7", bgColor: "bg-cyan-50", href: "/pos-hub/dashboard", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "hr", label: "ทรัพยากรบุคคล", labelEn: "HR", icon: Users, color: "#05b187", bgColor: "bg-green-50", href: "/hr/dashboard", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "manufacturing", label: "การผลิต", labelEn: "Manufacturing", icon: Factory, color: "#6366f1", bgColor: "bg-indigo-50", href: "/manufacturing/dashboard", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "sales", label: "ขายสินค้า/บริการ", labelEn: "Sales", icon: FileText, color: "#f97316", bgColor: "bg-orange-50", href: "/sales/invoice", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "purchases", label: "จัดซื้อ/ค่าใช้จ่าย", labelEn: "Purchases", icon: CreditCard, color: "#a855f7", bgColor: "bg-purple-50", href: "/purchases/invoice", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "inventory", label: "คลังสินค้า", labelEn: "Inventory", icon: Warehouse, color: "#65a30d", bgColor: "bg-lime-50", href: "/inventory/list", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "ci", label: "วิเคราะห์ข้อมูล", labelEn: "Intelligence", icon: BarChart3, color: "#6366f1", bgColor: "bg-indigo-50", href: "/ci/executive", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "gas-station", label: "ปั๊มน้ำมัน", labelEn: "Gas Station", icon: Fuel, color: "#f59e0b", bgColor: "bg-amber-50", href: "/gas-station/daily-sales", tier: "ready", tierLabel: "มีแล้ว" },
  { key: "delivery", label: "ระบบจัดส่ง", labelEn: "Delivery", icon: Truck, color: "#10b981", bgColor: "bg-emerald-50", href: "/ecommerce/delivery", tier: "ready", tierLabel: "มีแล้ว" },
];

const TIER_ORDER: ModuleTier[] = ["core", "internal", "sell", "ready"];

const TIER_SECTION: Record<ModuleTier, { title: string; desc: string }> = {
  core: { title: "คอร์ — บัญชี", desc: "ทุกแพ็กต้องมี — สรุปยอดจากร้านเข้ามาทำบัญชีรายเดือน" },
  internal: { title: "สำนักงาน — ใช้เอง (ยังไม่ขาย)", desc: "จัดการลูกค้า ~400 ราย + บอร์ดควบคุมงาน" },
  sell: { title: "ขายให้ลูกค้าร้อง (รอบแรก)", desc: "แพ็กตามจำนวนร้าน / ออเดอร์ / ฟีเจอร์ → ecom.etaxcenter.com" },
  ready: { title: "มีในระบบแล้ว — เจ้าของเปิดใช้ได้", desc: "POS · HR · ผลิต · ขาย · ซื้อ · คลัง ฯลฯ — ยังไม่ใส่แพ็กขายรอบแรก แต่โค้ดพร้อม" },
};

/** ลูกค้าร้องที่ซื้อแพ็ก eCom เห็นแค่นี้ */
const STORE_CUSTOMER_KEYS = new Set(["ecommerce"]);

function isOwnerRole(role: string | undefined): boolean {
  return role === "admin" || role === "super_admin" || role === "manager";
}

function tierBadgeClass(tier: ModuleTier): string {
  switch (tier) {
    case "core": return "bg-blue-100 text-blue-800";
    case "internal": return "bg-violet-100 text-violet-800";
    case "sell": return "bg-orange-100 text-orange-800";
    case "ready": return "bg-teal-100 text-teal-800";
    default: return "bg-gray-100 text-gray-600";
  }
}

export default function EtaxcenterModuleSelectPage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [viewAsStore, setViewAsStore] = useState(false);

  const { data: authData } = useQuery<any>({
    queryKey: ["/api/auth/me"],
    enabled: !!user,
  });

  const ownerView = isOwnerRole((user as any)?.role) && !viewAsStore;
  const companyName = authData?.tenant?.name || authData?.company?.name || "ETAXCENTER";

  const visibleModules = ownerView
    ? ETAX_MODULES
    : ETAX_MODULES.filter((m) => STORE_CUSTOMER_KEYS.has(m.key));

  const lockedWhenStore = ETAX_MODULES.filter((m) => !STORE_CUSTOMER_KEYS.has(m.key));

  const modulesByTier = (tier: ModuleTier) => visibleModules.filter((m) => m.tier === tier);

  const renderCard = (card: EtaxModuleCard, locked: boolean) => {
    const Icon = card.icon;
    if (locked) {
      return (
        <button
          key={card.key}
          type="button"
          onClick={() => setLocation("/settings/upgrade")}
          className="bg-white rounded-xl border border-dashed border-gray-200 p-4 text-center opacity-55 hover:opacity-90 relative"
        >
          <Lock className="w-3 h-3 text-gray-300 absolute top-2 right-2" />
          <div className="w-11 h-11 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-2">
            <Icon className="w-5 h-5 text-gray-400" />
          </div>
          <p className="text-sm font-semibold text-gray-500">{card.label}</p>
          <p className="text-[10px] text-gray-400">{card.labelEn}</p>
        </button>
      );
    }
    return (
      <button
        key={card.key}
        type="button"
        onClick={() => setLocation(card.href)}
        className="bg-white rounded-xl border border-gray-200 p-4 text-center hover:shadow-lg hover:-translate-y-0.5 transition-all relative"
      >
        {ownerView && (
          <span className={`absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded-full font-medium ${tierBadgeClass(card.tier)}`}>
            {card.tierLabel}
          </span>
        )}
        <div className={`w-11 h-11 ${card.bgColor} rounded-xl flex items-center justify-center mx-auto mb-2 mt-1`}>
          <Icon className="w-5 h-5" style={{ color: card.color }} />
        </div>
        <p className="text-sm font-semibold text-gray-800">{card.label}</p>
        <p className="text-[10px] text-gray-400">{card.labelEn}</p>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-4xl w-full mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-medium mb-3">
            ตัวอย่าง ETAXCENTER · etaxcenter.com
          </div>
          <LayoutGrid className="w-7 h-7 text-[#fb9678] mx-auto mb-2" />
          <h1 className="text-2xl font-bold text-gray-800">เลือกโมดูล</h1>
          <p className="text-sm text-gray-500 mt-1">{companyName}</p>
          <p className="text-xs text-gray-400 mt-1">
            {ownerView
              ? `มุมมองเจ้าของ — เห็นทั้งหมด ${ETAX_MODULES.length} โมดูล`
              : `มุมมองลูกค้าร้อง — เข้าได้ ${visibleModules.length} โมดูล`}
          </p>
        </div>

        {isOwnerRole((user as any)?.role) && (
          <div className="flex justify-center mb-6">
            <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 text-sm">
              <button
                type="button"
                onClick={() => setViewAsStore(false)}
                className={`px-4 py-2 rounded-lg transition-colors ${!viewAsStore ? "bg-[#fb9678] text-white" : "text-gray-600"}`}
              >
                เจ้าของ (เห็นทุก)
              </button>
              <button
                type="button"
                onClick={() => setViewAsStore(true)}
                className={`px-4 py-2 rounded-lg transition-colors ${viewAsStore ? "bg-[#fb9678] text-white" : "text-gray-600"}`}
              >
                ลูกค้าร้อง (เฉพาะ eCom)
              </button>
            </div>
          </div>
        )}

        {ownerView ? (
          TIER_ORDER.map((tier) => {
            const items = modulesByTier(tier);
            if (items.length === 0) return null;
            const sec = TIER_SECTION[tier];
            return (
              <section key={tier} className="mb-8">
                <h2 className="text-sm font-bold text-gray-700 mb-0.5">{sec.title}</h2>
                <p className="text-xs text-gray-400 mb-3">{sec.desc}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {items.map((c) => renderCard(c, false))}
                </div>
              </section>
            );
          })
        ) : (
          <>
            <section className="mb-6">
              <h2 className="text-sm font-bold text-gray-700 mb-3">โมดูลของคุณ</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {visibleModules.map((c) => renderCard(c, false))}
              </div>
            </section>
            <section>
              <h2 className="text-sm font-bold text-gray-400 mb-3">โมดูลอื่น (สมัครเพิ่ม)</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {lockedWhenStore.map((c) => renderCard(c, true))}
              </div>
            </section>
          </>
        )}

        <p className="text-center text-[11px] text-gray-400 mt-6">
          บอร์ดงาน = ควบคุมงานภายในสำนักงาน · ไม่รวมในแพ็กขายลูกค้าร้อง
        </p>

        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            type="button"
            onClick={() => setLocation("/module-select")}
            className="text-sm text-gray-500 hover:text-gray-800 underline"
          >
            กลับหน้าเลือกโมดูลเดิม
          </button>
          <button
            type="button"
            onClick={() => setLocation("/landing")}
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-500 border rounded-xl hover:bg-gray-50"
          >
            <Home className="w-4 h-4" /> หน้าแรก
          </button>
          {user && (
            <button
              type="button"
              onClick={async () => { await logout(); setLocation("/landing"); }}
              className="flex items-center gap-2 px-4 py-2 text-sm text-red-500 border border-red-200 rounded-xl hover:bg-red-50"
            >
              <LogOut className="w-4 h-4" /> ออกจากระบบ
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
