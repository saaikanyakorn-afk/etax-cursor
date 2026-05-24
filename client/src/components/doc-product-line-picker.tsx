import { useMemo, useState } from "react";
import { Copy, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  filterDocProducts,
  formatPickerPrice,
  type DocPickerProduct,
} from "@/lib/doc-product-picker";

export type DocProductLinePickerProps = {
  idx: number;
  products: DocPickerProduct[];
  productCode: string;
  productName: string;
  onProductCodeChange: (value: string) => void;
  onProductNameChange: (value: string) => void;
  onSelectProduct: (productId: number) => void;
  /** เมื่อลบรหัสจนว่าง — ล้าง productId ฯลฯ (เหมือน TIV) */
  onClearProduct?: () => void;
  formatPrice?: (price: string | number | null | undefined) => string;
  maxDropdownItems?: number;
  codeTestId?: string;
  nameTestId?: string;
  /** แสดงปุ่มคัดลอกแถวแทนไอคอนสินค้า (แยกจากปุ่มลบท้ายแถว) */
  onDuplicate?: () => void;
};

function ProductDropdown({
  products,
  maxItems,
  onPick,
  optionTestIdPrefix,
  formatPrice,
}: {
  products: DocPickerProduct[];
  maxItems: number;
  onPick: (p: DocPickerProduct) => void;
  optionTestIdPrefix: string;
  formatPrice?: (price: string | number | null | undefined) => string;
}) {
  if (products.length === 0) return null;
  return (
    <div className="absolute z-50 top-full left-0 mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto w-full min-w-[240px]">
      {products.slice(0, maxItems).map((p) => {
        const priceLabel = formatPickerPrice(p.price, formatPrice);
        return (
          <button
            key={p.id}
            type="button"
            data-testid={`${optionTestIdPrefix}-${p.id}`}
            className="w-full text-left px-3 py-2 text-xs hover:bg-sky-50 border-b last:border-b-0"
            onMouseDown={(e) => {
              e.preventDefault();
              onPick(p);
            }}
          >
            <div className="font-medium">
              {p.code ? `[${p.code}] ` : ""}
              {p.name}
            </div>
            {(p.nameEn || p.nameZh) && (
              <span className="text-slate-400 text-[10px]">
                {p.nameEn}
                {p.nameEn && p.nameZh ? " / " : ""}
                {p.nameZh}
              </span>
            )}
            {priceLabel && (
              <span className="text-slate-400 text-[10px] ml-1">฿{priceLabel}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/**
 * ช่องรหัส + ชื่อสินค้า พร้อม autocomplete แบบเดียวกัน (โฟกัสหรือพิมพ์แล้วเลือกจากรายการ)
 */
export function DocProductLinePicker({
  idx,
  products,
  productCode,
  productName,
  onProductCodeChange,
  onProductNameChange,
  onSelectProduct,
  onClearProduct,
  formatPrice,
  maxDropdownItems = 20,
  codeTestId,
  nameTestId,
  onDuplicate,
}: DocProductLinePickerProps) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<"code" | "name">("code");
  const [draftCode, setDraftCode] = useState<string | undefined>(undefined);
  const [draftName, setDraftName] = useState<string | undefined>(undefined);

  const codeDisplay = draftCode !== undefined ? draftCode : productCode;
  const nameDisplay = draftName !== undefined ? draftName : productName;
  const searchQuery = anchor === "code" ? codeDisplay : nameDisplay;

  const filtered = useMemo(
    () => filterDocProducts(products, searchQuery, maxDropdownItems),
    [products, searchQuery, maxDropdownItems],
  );

  const closeSoon = () => {
    window.setTimeout(() => setOpen(false), 200);
  };

  const pick = (p: DocPickerProduct) => {
    onSelectProduct(p.id);
    setDraftCode(undefined);
    setDraftName(undefined);
    setOpen(false);
  };

  const showDropdown = open && filtered.length > 0;

  return (
    <>
      <td className="px-1 pt-1.5">
        <div className="relative">
          <div className="flex items-center gap-1">
            {onDuplicate ? (
              <Button
                type="button"
                data-testid={`button-duplicate-item-${idx}`}
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0 text-sky-500 hover:text-sky-500 hover:bg-transparent"
                onClick={onDuplicate}
                title="คัดลอกแถว"
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Package className="h-3.5 w-3.5 text-sky-500 flex-shrink-0" aria-hidden />
            )}
            <Input
              data-testid={codeTestId ?? `input-product-code-${idx}`}
              className="h-7 text-xs border-dashed w-full min-w-0 px-1.5 flex-1"
              placeholder="เลือกหรือพิมพ์รหัส..."
              value={codeDisplay}
              onChange={(e) => {
                const val = e.target.value;
                setDraftCode(val);
                setAnchor("code");
                setOpen(true);
                onProductCodeChange(val);
                if (!val.trim()) onClearProduct?.();
              }}
              onFocus={() => {
                setAnchor("code");
                setOpen(true);
              }}
              onBlur={closeSoon}
            />
          </div>
          {showDropdown && anchor === "code" && (
            <ProductDropdown
              products={filtered}
              maxItems={maxDropdownItems}
              onPick={pick}
              optionTestIdPrefix={`product-option-${idx}`}
              formatPrice={formatPrice}
            />
          )}
        </div>
      </td>
      <td className="px-1 pt-1.5">
        <div className="relative">
          <textarea
            data-testid={nameTestId ?? `input-product-name-${idx}`}
            className="w-full min-w-0 text-xs border border-dashed rounded px-2 py-1.5 resize-y min-h-[32px] focus:outline-none focus:ring-1 focus:ring-sky-400 bg-transparent"
            rows={2}
            placeholder="พิมพ์ชื่อสินค้า/บริการ"
            value={nameDisplay}
            onChange={(e) => {
              const val = e.target.value;
              setDraftName(val);
              setAnchor("name");
              setOpen(true);
              onProductNameChange(val);
            }}
            onFocus={() => {
              setAnchor("name");
              setOpen(true);
            }}
            onBlur={closeSoon}
          />
          {showDropdown && anchor === "name" && (
            <ProductDropdown
              products={filtered}
              maxItems={maxDropdownItems}
              optionTestIdPrefix={`product-name-option-${idx}`}
              formatPrice={formatPrice}
            />
          )}
        </div>
      </td>
    </>
  );
}
