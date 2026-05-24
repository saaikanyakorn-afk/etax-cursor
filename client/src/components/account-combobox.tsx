import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  accountMatchesSearch,
  prepareAccountsForPicker,
  type AccountChartRow,
} from "@shared/account-chart";

export interface AccountOption extends AccountChartRow {
  id: number;
  code: string;
  name?: string;
  nameTh?: string;
  isHeader?: boolean;
}

type AccountComboboxBaseProps = {
  accounts: AccountOption[];
  value?: string | number;
  testId?: string;
  placeholder?: string;
  disabled?: boolean;
  size?: "sm" | "default";
  /** @deprecated ใช้ size="sm" */
  compact?: boolean;
  topOption?: { value: string; label: string };
  className?: string;
  label?: string;
  detailOnly?: boolean;
  codePrefix?: string;
  filterFn?: (a: AccountOption) => boolean;
};

type AccountComboboxProps = AccountComboboxBaseProps &
  (
    | { onSelect: (acc: AccountOption) => void; onChange?: never }
    | {
        onChange: (code: string, name?: string, acc?: AccountOption) => void;
        onSelect?: never;
      }
    | {
        onSelect: (acc: AccountOption) => void;
        onChange?: (code: string, name?: string, acc?: AccountOption) => void;
      }
  );

function useFilteredAccounts(
  accounts: AccountOption[],
  opts: Pick<AccountComboboxBaseProps, "detailOnly" | "codePrefix" | "filterFn">,
) {
  return useMemo(() => {
    let list = accounts;
    if (opts.detailOnly || opts.codePrefix) {
      list = prepareAccountsForPicker(accounts, {
        detailOnly: opts.detailOnly,
        codePrefix: opts.codePrefix,
      }) as AccountOption[];
    } else {
      list = accounts.filter((a) => !a.isHeader);
    }
    if (opts.filterFn) list = list.filter(opts.filterFn);
    return list;
  }, [accounts, opts.detailOnly, opts.codePrefix, opts.filterFn]);
}

function pickAccount(
  acc: AccountOption,
  acctName: (a: AccountChartRow) => string,
  handlers: {
    onSelect?: (acc: AccountOption) => void;
    onChange?: (code: string, name?: string, acc?: AccountOption) => void;
  },
) {
  const name = acctName(acc);
  handlers.onChange?.(acc.code, name, acc);
  handlers.onSelect?.(acc);
}

export function AccountCombobox({
  accounts,
  value,
  onSelect,
  onChange,
  testId,
  placeholder = "พิมพ์เพื่อค้นหาบัญชี...",
  disabled = false,
  size = "default",
  compact = false,
  topOption,
  className,
  label,
  detailOnly,
  codePrefix,
  filterFn,
}: AccountComboboxProps) {
  const [open, setOpen] = useState(false);
  const { acctName } = useLanguage();
  const resolvedSize = compact || size === "sm" ? "sm" : "default";

  const sorted = useFilteredAccounts(accounts, { detailOnly, codePrefix, filterFn });

  const selected =
    typeof value === "number"
      ? accounts.find((a) => a.id === value)
      : typeof value === "string" && value !== "" && value !== topOption?.value
        ? accounts.find((a) => a.code === value)
        : undefined;

  const isTopOption = topOption !== undefined && value === topOption.value;

  const displayText = isTopOption
    ? topOption.label
    : selected
      ? `${selected.code} - ${acctName(selected)}`
      : placeholder;

  const isValueSelected = isTopOption || !!selected;

  const handlePick = (acc: AccountOption) => {
    pickAccount(acc, acctName, { onSelect, onChange });
    setOpen(false);
  };

  const popover = (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          data-testid={testId}
          disabled={disabled}
          className={cn(
            "flex w-full items-center justify-between rounded-md border border-input bg-background ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
            resolvedSize === "sm" ? "h-8 px-2 py-1 text-xs" : "h-9 px-3 py-2 text-sm",
            !isValueSelected && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate">{displayText}</span>
          <ChevronsUpDown className="ml-1 h-3 w-3 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0" align="start">
        <Command>
          <CommandInput placeholder="ค้นหารหัสหรือชื่อบัญชี..." className="h-8 text-xs" />
          <CommandList>
            <CommandEmpty className="py-3 text-center text-xs text-muted-foreground">
              ไม่พบบัญชี
            </CommandEmpty>
            <CommandGroup className="max-h-[240px] overflow-auto">
              {topOption && (
                <CommandItem
                  key={`__top__${topOption.value}`}
                  value={`__top__ ${topOption.label}`}
                  onSelect={() => {
                    handlePick({
                      id: -1,
                      code: topOption.value,
                      name: topOption.label,
                      nameTh: topOption.label,
                    });
                  }}
                  className="text-xs"
                >
                  <Check className={cn("mr-1.5 h-3 w-3", isTopOption ? "opacity-100" : "opacity-0")} />
                  <span className="text-slate-600">{topOption.label}</span>
                </CommandItem>
              )}
              {sorted.map((acc) => {
                const isSelected =
                  typeof value === "number" ? acc.id === value : acc.code === value;
                return (
                  <CommandItem
                    key={acc.id}
                    value={`${acc.code} ${acc.nameTh || ""} ${acc.name || ""}`}
                    onSelect={() => handlePick(acc)}
                    className="text-xs"
                  >
                    <Check className={cn("mr-1.5 h-3 w-3", isSelected ? "opacity-100" : "opacity-0")} />
                    <span className="font-medium text-slate-700 dark:text-slate-200">{acc.code}</span>
                    <span className="ml-1.5 text-slate-500 dark:text-slate-400">{acctName(acc)}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );

  if (label) {
    return (
      <div>
        <Label className="mb-1 block">{label}</Label>
        {popover}
      </div>
    );
  }
  return popover;
}

/** เลือกบัญชีด้วย account id (ตารางสมุดรายวัน ฯลฯ) */
export function AccountComboboxById({
  accounts,
  value,
  onSelect,
  ...rest
}: Omit<AccountComboboxBaseProps, "value"> & {
  value?: number;
  onSelect: (id: number) => void;
}) {
  return (
    <AccountCombobox
      accounts={accounts}
      value={value}
      onSelect={(acc) => onSelect(acc.id)}
      {...rest}
    />
  );
}

/** ฟอร์มที่ส่งคืนรหัส + ชื่อบัญชี */
export function AccountComboboxField({
  accounts,
  value,
  onChange,
  label,
  placeholder,
  ...rest
}: Omit<AccountComboboxBaseProps, "value" | "onSelect" | "onChange"> & {
  value?: string;
  onChange: (code: string, name: string) => void;
}) {
  return (
    <AccountCombobox
      accounts={accounts}
      value={value}
      label={label}
      placeholder={placeholder}
      onChange={(code, name) => onChange(code, name || code)}
      {...rest}
    />
  );
}

/** ช่องรหัส/ชื่อบัญชีในตาราง (inline autocomplete) */
export function AccountPickerInline({
  accounts,
  value = "",
  accountName,
  displayValue,
  mode,
  onChange,
  className,
}: {
  accounts: AccountOption[];
  value?: string;
  accountName?: string;
  displayValue?: string;
  mode: "code" | "name";
  onChange: (code: string, name: string) => void;
  className?: string;
}) {
  const { acctName } = useLanguage();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<string | undefined>(undefined);

  const matched = useMemo(
    () => accounts.find((a) => a.code === value),
    [accounts, value],
  );
  const resolvedName = displayValue ?? accountName ?? (matched ? acctName(matched) : "");

  const shown =
    draft !== undefined ? draft : mode === "code" ? value : resolvedName;

  const filtered = useMemo(() => {
    const q = String(shown || "").trim();
    if (!q) return accounts.slice(0, 25);
    return accounts.filter((a) => accountMatchesSearch(a, q)).slice(0, 25);
  }, [accounts, shown]);

  const closeSoon = () => {
    window.setTimeout(() => setOpen(false), 200);
  };

  const pick = (acc: AccountOption) => {
    const name = acctName(acc);
    onChange(acc.code, name);
    setDraft(undefined);
    setOpen(false);
  };

  return (
    <div className="relative">
      <Input
        className={cn("h-8 text-xs border-dashed font-mono", mode === "name" && "font-sans", className)}
        value={shown}
        placeholder={mode === "code" ? "รหัส..." : "ชื่อบัญชี..."}
        onChange={(e) => {
          const v = e.target.value;
          setDraft(v);
          setOpen(true);
          if (mode === "code") {
            const exact = accounts.find((a) => a.code === v.trim());
            if (exact) onChange(exact.code, acctName(exact));
          }
        }}
        onFocus={() => setOpen(true)}
        onBlur={closeSoon}
      />
      {open && filtered.length > 0 && (
        <div className="absolute z-50 top-full left-0 mt-1 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto w-full min-w-[220px]">
          {filtered.map((acc) => (
            <button
              key={acc.id}
              type="button"
              className="w-full text-left px-2 py-1.5 text-xs hover:bg-sky-50 border-b last:border-b-0"
              onMouseDown={(e) => {
                e.preventDefault();
                pick(acc);
              }}
            >
              <span className="font-medium font-mono">{acc.code}</span>
              <span className="ml-1.5 text-slate-500">{acctName(acc)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
