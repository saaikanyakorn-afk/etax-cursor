import Layout from "@/components/layout";
import { Button } from "@/components/ui/button";
import { ShieldOff } from "lucide-react";
import { Link, useSearch } from "wouter";
import { moduleDisplayLabel } from "@shared/permissions";

export default function ModuleUnavailablePage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const moduleKey = params.get("module") || "";
  const from = params.get("from") || "";

  return (
    <Layout>
      <div className="max-w-lg mx-auto p-8 mt-12 text-center">
        <ShieldOff className="h-12 w-12 text-amber-500 mx-auto mb-4" />
        <h1 className="text-xl font-bold mb-2" data-testid="text-module-unavailable-title">
          ไม่มีสิทธิ์เข้าโมดูลนี้
        </h1>
        <p className="text-sm text-muted-foreground mb-4">
          {moduleKey
            ? `โมดูล "${moduleDisplayLabel(moduleKey)}" ไม่อยู่ในแพ็กขององค์กร หรือบทบาทของคุณไม่ได้รับสิทธิ์`
            : "แพ็กหรือสิทธิ์ของคุณไม่ครอบคลุมหน้านี้"}
        </p>
        {from && (
          <p className="text-xs text-slate-400 mb-6 break-all">เส้นทาง: {from}</p>
        )}
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Link href="/dashboard">
            <Button variant="outline">กลับแดชบอร์ด</Button>
          </Link>
          <Link href="/settings/module-pricing">
            <Button style={{ background: "#fb9678" }} className="text-white hover:opacity-90" data-testid="button-module-upgrade">
              ดูแพ็กโมดูล
            </Button>
          </Link>
          <Link href="/settings/upgrade">
            <Button variant="outline" data-testid="button-module-upgrade-plan">
              อัปเกรดแพ็กเกจ
            </Button>
          </Link>
          <Link href="/settings/users">
            <Button variant="secondary" data-testid="button-module-permissions">
              ตั้งสิทธิผู้ใช้
            </Button>
          </Link>
        </div>
      </div>
    </Layout>
  );
}
