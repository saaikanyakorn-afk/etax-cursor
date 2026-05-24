import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

/** ความกว้างคอลัมน์ตารางรายการเอกสาร — ใช้ร่วมกันทุกฟอร์มขาย/ซื้อ */
export function DocLineItemsColgroup({ showWarehouse }: { showWarehouse?: boolean }) {
  return (
    <colgroup>
      <col style={{ width: "2rem" }} />
      <col style={{ width: "10%" }} />
      <col />
      <col style={{ width: "3.25rem" }} />
      <col style={{ width: "6.75rem" }} />
      <col style={{ width: "4rem" }} />
      <col style={{ width: "3.25rem" }} />
      {showWarehouse ? <col style={{ width: "4.5rem" }} /> : null}
      <col style={{ width: "6.75rem" }} />
      <col style={{ width: "3.25rem" }} />
    </colgroup>
  );
}

export function DocLineItemActions({
  onRemove,
  disableRemove,
}: {
  onRemove: () => void;
  disableRemove?: boolean;
}) {
  return (
    <td className="doc-col-actions align-top py-1.5 px-0">
      <div className="doc-line-actions">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 text-[#f94d4d] hover:text-white hover:bg-[#f94d4d]"
          onClick={onRemove}
          disabled={disableRemove}
          title="ลบแถว"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </td>
  );
}
