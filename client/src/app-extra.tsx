/**
 * app-extra.tsx — routes not in App.tsx (production source of truth).
 * Replit sync 2026-05-22: MES, material-issue, email-config, doc import pages.
 */

import { lazy, Suspense, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import ModuleRouteGuard from "@/components/module-route-guard";
import PackUpgradeWizard from "@/components/pack-upgrade-wizard";
import ManufacturingLayout from "@/components/manufacturing-layout";
import { BranchSelectPortal } from "@/contexts/branch-select-context";

const CreditNotePdf = lazy(() => import("@/pages/sales/credit-note-pdf"));
const CreditNoteShare = lazy(() => import("@/pages/sales/credit-note-share"));
const WhtCertShare = lazy(() => import("@/pages/purchases/wht-cert-share"));
const BillingNoteShare = lazy(() => import("@/pages/finance/billing-note-share"));
const ExchangeRateSettings = lazy(() => import("@/pages/settings/exchange-rate-settings"));
const InventoryTriggersPage = lazy(() => import("@/pages/settings/inventory-triggers"));
const ModuleUnavailablePage = lazy(() => import("@/pages/module-unavailable"));

const ManufacturingForm = lazy(() => import("@/pages/inventory/manufacturing-form"));
const BomFormPage = lazy(() => import("@/pages/inventory/bom-form"));
const PlatformEmailConfig = lazy(() => import("@/pages/platform/email-config"));

const MesWorkOrders = lazy(() => import("@/pages/manufacturing/mes-work-orders"));
const MesUnitDetail = lazy(() => import("@/pages/manufacturing/mes-unit-detail"));
const MesScanStation = lazy(() => import("@/pages/manufacturing/mes-scan-station"));
const ProcessScanStation = lazy(() => import("@/pages/manufacturing/process-scan-station"));
const NcrList = lazy(() => import("@/pages/manufacturing/ncr-list"));
const NcrForm = lazy(() => import("@/pages/manufacturing/ncr-form"));
const ProductionFinishList = lazy(() => import("@/pages/manufacturing/production-finish-list"));
const ProductionFinishForm = lazy(() => import("@/pages/manufacturing/production-finish-form"));
const MaterialIssueList = lazy(() => import("@/pages/inventory/material-issue-list"));
const MaterialIssueForm = lazy(() => import("@/pages/inventory/material-issue-form"));
const EmployeeQr = lazy(() => import("@/pages/inventory/employee-qr"));

const QuotationImport = lazy(() => import("@/pages/sales/quotation-import"));
const SalesOrderImport = lazy(() => import("@/pages/sales/sales-order-import"));
const TaxInvoiceImport = lazy(() => import("@/pages/sales/tax-invoice-import"));
const CreditNoteImport = lazy(() => import("@/pages/sales/credit-note-import"));
const ReceiptImport = lazy(() => import("@/pages/sales/receipt-import"));
const PurchaseRequestImport = lazy(() => import("@/pages/purchases/purchase-request-import"));
const PurchaseOrderImport = lazy(() => import("@/pages/purchases/purchase-order-import"));

function FullPageOverlay({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "white", zIndex: 9999, overflow: "auto" }}>
      {children}
    </div>
  );
}

function stripQuery(location: string) {
  return location.replace(/\?.*$/, "");
}

function matchCreditNotePdf(location: string): string | null {
  const m = stripQuery(location).match(/^\/sales\/credit-note\/pdf\/([^/]+)$/);
  return m ? m[1] : null;
}
function matchCreditNoteShare(location: string): string | null {
  const m = stripQuery(location).match(/^\/share\/credit-note\/([^/]+)$/);
  return m ? m[1] : null;
}
function matchWhtCertShare(location: string): string | null {
  const m = stripQuery(location).match(/^\/share\/wht-cert\/([^/]+)$/);
  return m ? m[1] : null;
}
function matchBillingNoteShare(location: string): string | null {
  const m = stripQuery(location).match(/^\/share\/billing-note\/([^/]+)$/);
  return m ? m[1] : null;
}

function matchMfgOrdersFormEdit(location: string): string | null {
  const m = stripQuery(location).match(/^\/manufacturing\/orders\/form\/(\d+)$/);
  return m ? m[1] : null;
}
function matchMfgBomEdit(location: string): string | null {
  const m = stripQuery(location).match(/^\/manufacturing\/bom\/edit\/(\d+)$/);
  return m ? m[1] : null;
}
function matchMesUnitDetail(location: string): string | null {
  const m = stripQuery(location).match(/^\/manufacturing\/mes\/(\d+)$/);
  return m ? m[1] : null;
}
function matchNcrFormEdit(location: string): string | null {
  const m = stripQuery(location).match(/^\/manufacturing\/ncr\/form\/(\d+)$/);
  return m ? m[1] : null;
}
function matchProductionFinishFormEdit(location: string): string | null {
  const m = stripQuery(location).match(/^\/manufacturing\/production-finish\/form\/(\d+)$/);
  return m ? m[1] : null;
}
function matchMaterialIssueFormEdit(location: string): string | null {
  const m = stripQuery(location).match(/^\/manufacturing\/material-issue\/form\/(\d+)$/);
  return m ? m[1] : null;
}

function Guards({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ModuleRouteGuard />
      <PackUpgradeWizard />
      {children}
    </>
  );
}

export default function AppExtra() {
  const { user, loading } = useAuth();
  const [location, setLocation] = useLocation();
  const path = stripQuery(location);

  const isEmployee =
    !loading &&
    user &&
    ((user as any).role === "employee" || (user as any).role === "cashier");

  const onAttendance =
    location === "/hr/attendance" ||
    location.startsWith("/hr/attendance?") ||
    location.startsWith("/hr/attendance/");

  const { data: roleData } = useQuery<{ modules: string[] }>({
    queryKey: ["/api/my-role-modules"],
    queryFn: async () => {
      const r = await fetch("/api/my-role-modules", { credentials: "include" });
      if (!r.ok) return { modules: [] };
      return r.json();
    },
    enabled: !!isEmployee && onAttendance,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!isEmployee || !onAttendance || !roleData) return;
    const flagKey = `app-extra-redirected-${(user as any).id}`;
    if (sessionStorage.getItem(flagKey)) return;
    const modules = roleData.modules ?? [];
    const nonHrModules = modules.filter((m: string) => m !== "hr" && m !== "settings");
    if (nonHrModules.length > 0) {
      sessionStorage.setItem(flagKey, "1");
      setLocation("/module-select");
    }
  }, [isEmployee, onAttendance, roleData, user, setLocation]);

  const pdfId = matchCreditNotePdf(location);
  const shareToken = matchCreditNoteShare(location);
  const whtShareToken = matchWhtCertShare(location);
  const bnShareToken = matchBillingNoteShare(location);

  if (pdfId) {
    return (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <CreditNotePdf idProp={pdfId} />
        </Suspense>
      </FullPageOverlay>
    );
  }
  if (shareToken) {
    return (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <CreditNoteShare tokenProp={shareToken} />
        </Suspense>
      </FullPageOverlay>
    );
  }
  if (whtShareToken) {
    return (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <WhtCertShare tokenProp={whtShareToken} />
        </Suspense>
      </FullPageOverlay>
    );
  }
  if (bnShareToken) {
    return (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <BillingNoteShare tokenProp={bnShareToken} />
        </Suspense>
      </FullPageOverlay>
    );
  }

  let overlay: React.ReactNode = null;

  if (path === "/settings/exchange-rate") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ExchangeRateSettings platformMode={true} />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path.startsWith("/module-unavailable")) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ModuleUnavailablePage />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/settings/inventory-triggers") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <InventoryTriggersPage />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/platform/email-config") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <PlatformEmailConfig />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/sales/quote/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <QuotationImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/sales/order/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <SalesOrderImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/sales/tax-invoice/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <TaxInvoiceImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/sales/credit-note/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <CreditNoteImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/sales/receipt/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ReceiptImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/purchases/pr/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <PurchaseRequestImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/purchases/po/import") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <PurchaseOrderImport />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/orders/form" || matchMfgOrdersFormEdit(location)) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ManufacturingForm Wrapper={ManufacturingLayout as any} basePath="/manufacturing/orders" />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/bom/new" || matchMfgBomEdit(location)) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <BomFormPage
            Wrapper={ManufacturingLayout as any}
            basePath="/manufacturing/bom"
            editIdProp={matchMfgBomEdit(location) || undefined}
          />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/mes-work-orders") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <MesWorkOrders />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (matchMesUnitDetail(location)) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <MesUnitDetail idProp={matchMesUnitDetail(location)!} />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/mes-scan") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <MesScanStation />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/process-scan") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ProcessScanStation />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/ncr") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <NcrList />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/ncr/form" || matchNcrFormEdit(location)) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <NcrForm idProp={matchNcrFormEdit(location) || undefined} />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/production-finish") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ProductionFinishList />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/production-finish/form" || matchProductionFinishFormEdit(location)) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <ProductionFinishForm idProp={matchProductionFinishFormEdit(location) || undefined} />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/material-issue") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <MaterialIssueList />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/material-issue/form" || matchMaterialIssueFormEdit(location)) {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <MaterialIssueForm idProp={matchMaterialIssueFormEdit(location) || undefined} />
        </Suspense>
      </FullPageOverlay>
    );
  } else if (path === "/manufacturing/employee-qr") {
    overlay = (
      <FullPageOverlay>
        <Suspense fallback={null}>
          <EmployeeQr />
        </Suspense>
      </FullPageOverlay>
    );
  }

  return (
    <Guards>
      <BranchSelectPortal />
      {overlay}
    </Guards>
  );
}
