import { Badge } from "@/components/ui/badge";
import { getSalesDocStatusLabel, getSalesPaymentStatusLabel } from "@shared/sales-doc-status";

type Props = {
  status?: string | null;
  kind?: "doc" | "payment";
  className?: string;
};

/** ป้ายสถานะเอกสารขาย — ใช้ร่วมทุกหน้ารายการ */
export default function DocStatusBadge({ status, kind = "doc", className = "" }: Props) {
  const meta = kind === "payment" ? getSalesPaymentStatusLabel(status) : getSalesDocStatusLabel(status);
  return (
    <Badge variant="outline" className={`${meta.color} ${className}`}>
      {meta.label}
    </Badge>
  );
}
