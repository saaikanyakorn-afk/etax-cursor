/**
 * Canonical import targets — headers must match existing import template API routes.
 * Used by Data Migration Hub to map any source Excel/CSV into etaxerp format.
 */

export type ImportTargetCategory =
  | "master"
  | "sales"
  | "purchases"
  | "accounting"
  | "inventory"
  | "manufacturing";

export interface ImportTargetField {
  key: string;
  header: string;
  required?: boolean;
  aliases: string[];
}

export interface ImportTargetSchema {
  id: string;
  label: string;
  labelEn?: string;
  category: ImportTargetCategory;
  phase: number;
  phaseLabel: string;
  description: string;
  templateUrl: string;
  importPagePath: string;
  fields: ImportTargetField[];
  /** Fields to forward-fill when empty (typical document exports) */
  forwardFillKeys?: string[];
  maxRows?: number;
}

function docSalesFields(): ImportTargetField[] {
  return [
    { key: "docNo", header: "เลขที่เอกสาร", aliases: ["doc_no", "docno", "เลขที่", "เลขที่ใบ", "invoice_no", "inv_no", "document_no", "no", "number", "เลขที่เอกสาร"] },
    { key: "date", header: "วันที่เอกสาร", required: true, aliases: ["date", "doc_date", "วันที่", "invoice_date", "วันที่เอกสาร", "order_date"] },
    { key: "dueDate", header: "วันครบกำหนด", aliases: ["due_date", "duedate", "วันครบกำหนด", "due", "payment_due"] },
    { key: "customerCode", header: "รหัสลูกค้า", aliases: ["customer_code", "cust_code", "รหัสลูกค้า", "code", "contact_code", "c_code", "รหัส"] },
    { key: "customerName", header: "ชื่อลูกค้า", required: true, aliases: ["customer_name", "cust_name", "ชื่อลูกค้า", "name", "contact_name", "company_name", "ชื่อ", "ลูกค้า"] },
    { key: "taxId", header: "เลขประจำตัวผู้เสียภาษี", aliases: ["tax_id", "taxid", "เลขภาษี", "tin", "เลขประจำตัวผู้เสียภาษี", "tax_no"] },
    { key: "address", header: "ที่อยู่ลูกค้า", aliases: ["address", "ที่อยู่", "ที่อยู่ลูกค้า", "customer_address"] },
    { key: "branch", header: "สาขา", aliases: ["branch", "สาขา", "branch_name"] },
    { key: "contactPerson", header: "ผู้ติดต่อ", aliases: ["contact_person", "ผู้ติดต่อ", "attention"] },
    { key: "phone", header: "โทรศัพท์", aliases: ["phone", "tel", "telephone", "โทรศัพท์", "mobile"] },
    { key: "email", header: "อีเมล", aliases: ["email", "e-mail", "อีเมล"] },
    { key: "creditDays", header: "เครดิต(วัน)", aliases: ["credit_days", "credit", "เครดิต", "เครดิต(วัน)", "payment_terms"] },
    { key: "productCode", header: "รหัสสินค้า", aliases: ["product_code", "item_code", "sku", "รหัสสินค้า", "code", "รหัส"] },
    { key: "productName", header: "ชื่อสินค้า/บริการ", required: true, aliases: ["product_name", "item_name", "description", "ชื่อสินค้า", "ชื่อสินค้า/บริการ", "รายการ", "item"] },
    { key: "lineDesc", header: "รายละเอียด", aliases: ["line_desc", "detail", "รายละเอียด", "remarks_line"] },
    { key: "qty", header: "จำนวน", required: true, aliases: ["qty", "quantity", "จำนวน", "amount_qty"] },
    { key: "unit", header: "หน่วย", aliases: ["unit", "uom", "หน่วย", "unit_name"] },
    { key: "unitPrice", header: "ราคาต่อหน่วย", required: true, aliases: ["unit_price", "price", "ราคา", "ราคาต่อหน่วย", "rate"] },
    { key: "discount", header: "ส่วนลด", aliases: ["discount", "ส่วนลด", "disc"] },
    { key: "vatType", header: "ประเภท VAT", aliases: ["vat_type", "vat", "ประเภท vat", "ประเภท VAT", "tax_type"] },
    { key: "wht", header: "ภาษีหัก ณ ที่จ่าย", aliases: ["wht", "withholding", "ภาษีหัก ณ ที่จ่าย", "หัก ณ ที่จ่าย"] },
    { key: "priceMode", header: "โหมดราคา", aliases: ["price_mode", "vat_mode", "โหมดราคา", "included", "excluded"] },
    { key: "notes", header: "หมายเหตุ", aliases: ["notes", "note", "remark", "หมายเหตุ", "memo"] },
    { key: "ref", header: "อ้างอิง", aliases: ["ref", "reference", "อ้างอิง", "ref_no"] },
  ];
}

function docPurchaseFields(vendorHeader = "ชื่อผู้จำหน่าย"): ImportTargetField[] {
  return [
    { key: "docNo", header: "เลขที่เอกสาร", aliases: ["doc_no", "เลขที่", "เลขที่เอกสาร", "po_no", "ap_no"] },
    { key: "date", header: "วันที่เอกสาร", required: true, aliases: ["date", "วันที่", "วันที่เอกสาร", "doc_date"] },
    { key: "dueDate", header: "วันครบกำหนด", aliases: ["due_date", "วันครบกำหนด"] },
    { key: "vendorName", header: vendorHeader, required: true, aliases: ["vendor_name", "supplier", "ชื่อผู้ขาย", "ชื่อผู้จำหน่าย", "vendor", "supplier_name", "ชื่อ"] },
    { key: "taxId", header: "เลขประจำตัวผู้เสียภาษี", aliases: ["tax_id", "taxid", "เลขภาษี", "เลขประจำตัวผู้เสียภาษี"] },
    { key: "address", header: vendorHeader === "ชื่อผู้จำหน่าย" ? "ที่อยู่ผู้จำหน่าย" : "ที่อยู่ผู้ขาย", aliases: ["address", "ที่อยู่"] },
    { key: "branch", header: "สาขา", aliases: ["branch", "สาขา"] },
    { key: "taxInvoiceNo", header: "เลขที่ใบกำกับภาษี", aliases: ["tax_invoice_no", "เลขที่ใบกำกับ", "เลขที่ใบกำกับภาษี", "vendor_inv"] },
    { key: "productCode", header: "รหัสสินค้า", aliases: ["product_code", "sku", "รหัสสินค้า", "item_code"] },
    { key: "productName", header: "ชื่อสินค้า", required: true, aliases: ["product_name", "ชื่อสินค้า", "item_name", "รายการ"] },
    { key: "lineDesc", header: "รายละเอียด", aliases: ["detail", "รายละเอียด", "description"] },
    { key: "qty", header: "จำนวน", required: true, aliases: ["qty", "quantity", "จำนวน"] },
    { key: "unit", header: "หน่วย", aliases: ["unit", "หน่วย"] },
    { key: "unitPrice", header: "ราคาต่อหน่วย", required: true, aliases: ["unit_price", "price", "ราคาต่อหน่วย"] },
    { key: "discount", header: "ส่วนลด", aliases: ["discount", "ส่วนลด"] },
    { key: "vatType", header: "ประเภท VAT", aliases: ["vat_type", "vat", "ประเภท VAT"] },
    { key: "wht", header: "ภาษีหัก ณ ที่จ่าย", aliases: ["wht", "withholding", "ภาษีหัก ณ ที่จ่าย"] },
    { key: "priceMode", header: "โหมดราคา", aliases: ["price_mode", "โหมดราคา"] },
    { key: "notes", header: "หมายเหตุ", aliases: ["notes", "หมายเหตุ"] },
    { key: "ref", header: "อ้างอิง", aliases: ["ref", "อ้างอิง"] },
  ];
}

const SALES_FF = ["docNo", "date", "dueDate", "customerCode", "customerName", "taxId", "address", "branch", "contactPerson", "phone", "email", "creditDays", "wht", "priceMode", "notes", "ref"];

export const IMPORT_TARGET_SCHEMAS: ImportTargetSchema[] = [
  {
    id: "contacts",
    label: "คู่ค้า (ลูกค้า/ผู้ขาย)",
    category: "master",
    phase: 1,
    phaseLabel: "ข้อมูลหลัก",
    description: "รายชื่อลูกค้าและผู้ขาย — นำเข้าที่เมนูคู่ค้า",
    templateUrl: "/api/contacts/import/template",
    importPagePath: "/contacts",
    maxRows: 5000,
    fields: [
      { key: "code", header: "รหัสคู่ค้า", required: true, aliases: ["code", "รหัส", "รหัสคู่ค้า", "contact_code", "customer_code", "vendor_code", "id", "no"] },
      { key: "name", header: "ชื่อคู่ค้า", required: true, aliases: ["name", "ชื่อ", "ชื่อคู่ค้า", "company_name", "customer_name", "vendor_name"] },
      { key: "nameEn", header: "ชื่ออังกฤษ", aliases: ["name_en", "english_name", "ชื่ออังกฤษ"] },
      { key: "nameZh", header: "ชื่อจีน", aliases: ["name_zh", "chinese_name", "ชื่อจีน"] },
      { key: "type", header: "ประเภท", aliases: ["type", "ประเภท", "contact_type", "customer/vendor"] },
      { key: "taxId", header: "เลขภาษี", aliases: ["tax_id", "taxid", "เลขภาษี", "เลขประจำตัวผู้เสียภาษี", "tin"] },
      { key: "branch", header: "สาขา", aliases: ["branch", "สาขา"] },
      { key: "address", header: "ที่อยู่", aliases: ["address", "ที่อยู่"] },
      { key: "phone", header: "โทรศัพท์", aliases: ["phone", "tel", "โทรศัพท์", "mobile"] },
      { key: "email", header: "อีเมล", aliases: ["email", "อีเมล"] },
      { key: "contactPerson", header: "ผู้ติดต่อ", aliases: ["contact_person", "ผู้ติดต่อ"] },
      { key: "creditDays", header: "เครดิต", aliases: ["credit_days", "credit", "เครดิต", "เครดิต(วัน)"] },
      { key: "notes", header: "หมายเหตุ", aliases: ["notes", "remark", "หมายเหตุ"] },
    ],
  },
  {
    id: "products",
    label: "สินค้าและบริการ",
    category: "master",
    phase: 1,
    phaseLabel: "ข้อมูลหลัก",
    description: "รหัสสินค้า ราคา สต๊อกเปิด — นำเข้าที่เมนูสินค้า",
    templateUrl: "/api/products/import/template",
    importPagePath: "/inventory/products",
    maxRows: 10000,
    fields: [
      { key: "code", header: "รหัสสินค้า", required: true, aliases: ["code", "รหัสสินค้า", "sku", "product_code", "item_code", "รหัส"] },
      { key: "name", header: "ชื่อสินค้า", required: true, aliases: ["name", "ชื่อสินค้า", "product_name", "item_name", "ชื่อ"] },
      { key: "nameEn", header: "ชื่ออังกฤษ", aliases: ["name_en", "english_name"] },
      { key: "nameZh", header: "ชื่อจีน", aliases: ["name_zh"] },
      { key: "category", header: "หมวดหมู่", aliases: ["category", "หมวดหมู่", "type"] },
      { key: "description", header: "รายละเอียด", aliases: ["description", "รายละเอียด"] },
      { key: "unit", header: "หน่วย", aliases: ["unit", "หน่วย", "uom"] },
      { key: "price", header: "ราคาขาย", aliases: ["price", "ราคาขาย", "sell_price", "sale_price"] },
      { key: "cost", header: "ต้นทุน", aliases: ["cost", "ต้นทุน", "purchase_price"] },
      { key: "vatIncluded", header: "รวมVAT", aliases: ["vat_included", "รวมvat", "รวม VAT", "vat"] },
      { key: "barcode", header: "บาร์โค้ด", aliases: ["barcode", "บาร์โค้ด", "ean"] },
      { key: "accountCode", header: "รหัสบัญชี", aliases: ["account_code", "รหัสบัญชี", "gl_code"] },
      { key: "warehouseName", header: "ชื่อคลัง", aliases: ["warehouse", "warehouse_name", "ชื่อคลัง", "คลัง"] },
      { key: "stockQty", header: "จำนวนคงเหลือ", aliases: ["stock", "qty", "quantity", "จำนวนคงเหลือ", "on_hand", "balance"] },
    ],
  },
  {
    id: "accounts",
    label: "ผังบัญชี (COA)",
    category: "accounting",
    phase: 1,
    phaseLabel: "ข้อมูลหลัก",
    description: "บัญชีแยกประเภท — นำเข้าที่หน้าผังบัญชี",
    templateUrl: "/api/accounts/import/template",
    importPagePath: "/coa",
    fields: [
      { key: "code", header: "รหัสบัญชี", required: true, aliases: ["code", "account_code", "รหัสบัญชี", "gl_code", "เลขที่บัญชี"] },
      { key: "nameEn", header: "ชื่อบัญชี (English)", aliases: ["name_en", "name", "account_name", "english"] },
      { key: "nameTh", header: "ชื่อบัญชี (ไทย)", required: true, aliases: ["name_th", "ชื่อบัญชี", "ชื่อบัญชี (ไทย)", "name_thai"] },
      { key: "type", header: "ประเภท", required: true, aliases: ["type", "ประเภท", "account_type", "asset", "liability"] },
      { key: "parentCode", header: "Parent Code", aliases: ["parent_code", "parent", "parent code", "บัญชีแม่"] },
    ],
  },
  {
    id: "invoice",
    label: "ใบแจ้งหนี้",
    category: "sales",
    phase: 3,
    phaseLabel: "เอกสารขาย",
    description: "หลายแถวต่อหนึ่งใบ — แถวแรกมีหัวเอกสาร แถวถัดไปเว้นหัวว่างได้",
    templateUrl: "/api/invoices/import/template",
    importPagePath: "/sales/invoice-import",
    forwardFillKeys: SALES_FF,
    maxRows: 10000,
    fields: docSalesFields(),
  },
  {
    id: "quotation",
    label: "ใบเสนอราคา",
    category: "sales",
    phase: 3,
    phaseLabel: "เอกสารขาย",
    description: "รูปแบบเดียวกับใบแจ้งหนี้",
    templateUrl: "/api/quotations/import/template",
    importPagePath: "/sales/quotation-import",
    forwardFillKeys: SALES_FF,
    fields: docSalesFields(),
  },
  {
    id: "sales_order",
    label: "ใบสั่งขาย",
    category: "sales",
    phase: 3,
    phaseLabel: "เอกสารขาย",
    templateUrl: "/api/sales-orders/import/template",
    importPagePath: "/sales/sales-order-import",
    forwardFillKeys: SALES_FF,
    fields: docSalesFields(),
  },
  {
    id: "tax_invoice",
    label: "ใบกำกับภาษี",
    category: "sales",
    phase: 3,
    phaseLabel: "เอกสารขาย",
    templateUrl: "/api/tax-invoices/import/template",
    importPagePath: "/sales/tax-invoice-import",
    forwardFillKeys: SALES_FF,
    fields: docSalesFields(),
  },
  {
    id: "receipt",
    label: "ใบเสร็จรับเงิน",
    category: "sales",
    phase: 3,
    phaseLabel: "เอกสารขาย",
    templateUrl: "/api/receipts/import/template",
    importPagePath: "/sales/receipt-import",
    forwardFillKeys: SALES_FF,
    fields: docSalesFields(),
  },
  {
    id: "credit_note",
    label: "ใบลดหนี้",
    category: "sales",
    phase: 3,
    phaseLabel: "เอกสารขาย",
    templateUrl: "/api/credit-notes/import/template",
    importPagePath: "/sales/credit-note-import",
    forwardFillKeys: SALES_FF,
    fields: docSalesFields(),
  },
  {
    id: "purchase_invoice",
    label: "ใบซื้อ / ใบแจ้งหนี้ซื้อ",
    category: "purchases",
    phase: 3,
    phaseLabel: "เอกสารซื้อ",
    templateUrl: "/api/purchase-invoices/import/template",
    importPagePath: "/purchases/purchase-import",
    forwardFillKeys: ["docNo", "date", "dueDate", "vendorName", "taxId", "address", "branch", "taxInvoiceNo", "wht", "priceMode", "notes", "ref"],
    fields: docPurchaseFields(),
  },
  {
    id: "purchase_order",
    label: "ใบสั่งซื้อ",
    category: "purchases",
    phase: 3,
    phaseLabel: "เอกสารซื้อ",
    templateUrl: "/api/purchase-orders/import/template",
    importPagePath: "/purchases/purchase-order-import",
    forwardFillKeys: ["docNo", "date", "dueDate", "vendorName", "taxId", "address", "branch", "notes", "ref"],
    fields: docPurchaseFields(),
  },
  {
    id: "purchase_request",
    label: "ใบขอซื้อ",
    category: "purchases",
    phase: 3,
    phaseLabel: "เอกสารซื้อ",
    templateUrl: "/api/purchase-requests/import/template",
    importPagePath: "/purchases/purchase-request-import",
    forwardFillKeys: ["docNo", "date", "vendorName", "notes"],
    fields: docPurchaseFields(),
  },
  {
    id: "expense",
    label: "ค่าใช้จ่าย",
    category: "purchases",
    phase: 3,
    phaseLabel: "เอกสารซื้อ",
    templateUrl: "/api/expenses/import/template",
    importPagePath: "/purchases/expense-import",
    forwardFillKeys: ["docNo", "date", "dueDate", "vendorName", "taxId", "address", "branch", "taxInvoiceNo", "wht", "priceMode", "notes", "ref"],
    fields: [
      ...docPurchaseFields().filter(f => !["productCode", "productName", "qty", "unit", "unitPrice", "discount"].includes(f.key)),
      { key: "accountCode", header: "รหัสบัญชี", aliases: ["account_code", "รหัสบัญชี", "gl_code", "expense_code"] },
      { key: "accountName", header: "ชื่อบัญชี", aliases: ["account_name", "ชื่อบัญชี"] },
      { key: "lineDesc", header: "รายละเอียด", required: true, aliases: ["description", "รายละเอียด", "detail"] },
      { key: "amount", header: "จำนวนเงิน", required: true, aliases: ["amount", "จำนวนเงิน", "total", "ยอด", "price"] },
    ],
  },
  {
    id: "mes_work_order",
    label: "MES — ใบสั่งผลิต (แบตเตอรี่)",
    category: "manufacturing",
    phase: 2,
    phaseLabel: "การผลิต",
    description: "สร้างใบสั่งผลิตจากระบบเดิม — ส่งเข้า MES ได้จากศูนย์ย้ายข้อมูล",
    templateUrl: "/api/data-migration/template/mes_work_order",
    importPagePath: "/manufacturing/mes-work-orders",
    fields: [
      { key: "woNo", header: "เลขที่ใบสั่งผลิต", aliases: ["wo_no", "work_order", "เลขที่", "order_no", "เลขที่ใบสั่งผลิต"] },
      { key: "brand", header: "แบรนด์", aliases: ["brand", "แบรนด์", "ยี่ห้อ"] },
      { key: "productName", header: "ชื่อผลิตภัณฑ์", required: true, aliases: ["product_name", "product", "ชื่อผลิตภัณฑ์", "ชื่อสินค้า", "model_name"] },
      { key: "model", header: "รุ่น", aliases: ["model", "รุ่น", "spec", "รุ่น/สเปค"] },
      { key: "quantity", header: "จำนวนที่ผลิต", required: true, aliases: ["quantity", "qty", "จำนวน", "จำนวนที่ผลิต", "planned_qty"] },
      { key: "notes", header: "หมายเหตุ", aliases: ["notes", "remark", "หมายเหตุ"] },
    ],
  },
  {
    id: "mes_unit",
    label: "MES — Master QR / หน่วยผลิต",
    category: "manufacturing",
    phase: 2,
    phaseLabel: "การผลิต",
    description: "ย้าย Master QR และ Serial จากระบบเดิม",
    templateUrl: "/api/data-migration/template/mes_unit",
    importPagePath: "/manufacturing/mes-work-orders",
    forwardFillKeys: ["woNo", "brand", "productName", "model"],
    fields: [
      { key: "woNo", header: "เลขที่ใบสั่งผลิต", aliases: ["wo_no", "work_order", "เลขที่ใบสั่งผลิต"] },
      { key: "masterQr", header: "Master QR Code", required: true, aliases: ["master_qr", "qr", "qr_code", "master qr", "barcode", "traveler"] },
      { key: "unitNo", header: "ลำดับหน่วย", aliases: ["unit_no", "unit", "ลำดับ", "seq", "ลำดับหน่วย"] },
      { key: "serialNumber", header: "Serial Number", aliases: ["serial", "serial_number", "sn", "serial number"] },
      { key: "brand", header: "แบรนด์", aliases: ["brand", "แบรนด์"] },
      { key: "productName", header: "ชื่อผลิตภัณฑ์", aliases: ["product_name", "ชื่อผลิตภัณฑ์"] },
      { key: "model", header: "รุ่น", aliases: ["model", "รุ่น"] },
      { key: "status", header: "สถานะ", aliases: ["status", "สถานะ", "state"] },
    ],
  },
  {
    id: "mes_assembly_part",
    label: "MES — ประวัติผูกชิ้นส่วน",
    category: "manufacturing",
    phase: 2,
    phaseLabel: "การผลิต",
    description: "Cell / BMS / Screen ที่ผูกกับ Master QR",
    templateUrl: "/api/data-migration/template/mes_assembly_part",
    importPagePath: "/manufacturing/mes/scan",
    fields: [
      { key: "masterQr", header: "Master QR Code", required: true, aliases: ["master_qr", "parent_qr", "master qr"] },
      { key: "partType", header: "ประเภทชิ้นส่วน", required: true, aliases: ["part_type", "type", "ประเภท", "cell", "bms", "screen"] },
      { key: "partQr", header: "QR ชิ้นส่วน", required: true, aliases: ["part_qr", "child_qr", "serial", "part_serial", "qr ชิ้นส่วน"] },
      { key: "employeeCode", header: "รหัสพนักงาน", aliases: ["employee_code", "operator", "รหัสพนักงาน", "emp_id"] },
      { key: "assembledAt", header: "วันที่ผูก", aliases: ["date", "assembled_at", "timestamp", "วันที่ผูก"] },
      { key: "notes", header: "หมายเหตุ", aliases: ["notes", "หมายเหตุ"] },
    ],
  },
  {
    id: "mfg_serial",
    label: "Serial Numbers (การผลิต)",
    category: "manufacturing",
    phase: 2,
    phaseLabel: "การผลิต",
    description: "หมายเลข Serial ชิ้นส่วน/FG",
    templateUrl: "/api/data-migration/template/mfg_serial",
    importPagePath: "/manufacturing/serial-numbers",
    fields: [
      { key: "serialNumber", header: "Serial Number", required: true, aliases: ["serial", "serial_number", "sn", "barcode"] },
      { key: "productCode", header: "รหัสสินค้า", required: true, aliases: ["product_code", "sku", "รหัสสินค้า", "item_code"] },
      { key: "status", header: "สถานะ", aliases: ["status", "สถานะ", "available", "assembled", "finished_good"] },
      { key: "warehouseName", header: "ชื่อคลัง", aliases: ["warehouse", "คลัง", "warehouse_name"] },
      { key: "notes", header: "หมายเหตุ", aliases: ["notes", "หมายเหตุ"] },
    ],
  },
];

export function getImportTargetSchema(id: string): ImportTargetSchema | undefined {
  return IMPORT_TARGET_SCHEMAS.find(s => s.id === id);
}

export const MIGRATION_PHASES = [
  { phase: 1, label: "ข้อมูลหลัก", hint: "คู่ค้า → สินค้า → ผังบัญชี" },
  { phase: 2, label: "การผลิต / MES", hint: "ใบสั่งผลิต → Master QR → ชิ้นส่วน" },
  { phase: 3, label: "เอกสารธุรกรรม", hint: "เรียงตามวันที่ เก่า → ใหม่" },
] as const;
