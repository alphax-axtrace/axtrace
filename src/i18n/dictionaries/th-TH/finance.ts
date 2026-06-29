const finance = {
  title: "การดำเนินงานด้านการเงิน",
  subtitle: "ตรวจสอบใบแจ้งหนี้ AP การอนุมัติ เอกสาร และสถานะการชำระเงิน",

  searchPlaceholder: "ค้นหาใบแจ้งหนี้ ผู้ขาย ผู้รับเงิน หรือแผนก",

  invoice: "ใบแจ้งหนี้",
  invoices: "ใบแจ้งหนี้",

  filters: {
    allStatuses: "ทุกสถานะ",
    allStages: "ทุกขั้นตอน",
    allCurrencies: "ทุกสกุลเงิน",
    allEntities: "ทุกนิติบุคคล",
    allDepartments: "ทุกแผนก",
  },
  create: {
    title: "ใบแจ้งหนี้ AP ใหม่",
    subtitle: "สร้างร่างใบแจ้งหนี้และแนบเอกสารประกอบ",
    saveDraft: "บันทึกร่าง",
    savingDraft: "กำลังบันทึกร่าง...",
    requiredError: "กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน",
  },
  sections: {
    actions: "การดำเนินการ",
    details: "รายละเอียดใบแจ้งหนี้",
    workflow: "ขั้นตอนการอนุมัติ",
    documents: "เอกสาร",
    timeline: "ประวัติการอนุมัติ",
    createFields: "ข้อมูลใบแจ้งหนี้",
    invoiceBasics: "ข้อมูลใบแจ้งหนี้",
    datesAndAmounts: "วันที่และจำนวนเงิน",
    accounting: "การบัญชี",
    notes: "หมายเหตุ",
  },

  fields: {
    invoiceRef: "เลขอ้างอิงใบแจ้งหนี้",
    invoiceNumber: "เลขที่ใบแจ้งหนี้",
    vendor: "ผู้ขาย",
    payee: "ผู้รับเงิน",
    status: "สถานะ",
    currentStage: "ขั้นตอนปัจจุบัน",
    amount: "จำนวนเงิน",
    currency: "สกุลเงิน",
    dueDate: "วันครบกำหนด",
    plannedPaymentDate: "วันที่วางแผนชำระเงิน",
    billingDate: "วันที่ออกใบแจ้งหนี้",
    department: "แผนก",
    group: "กลุ่ม",
    accountCode: "รหัสบัญชี",
    accountCategory: "หมวดหมู่บัญชี",
    costCategory: "หมวดหมู่ค่าใช้จ่าย",
    description: "รายละเอียด",
    createdBy: "สร้างโดย",
    updatedBy: "แก้ไขโดย",
    submittedAt: "ส่งเมื่อ",
    updatedAt: "อัปเดตเมื่อ",
    entity: "หน่วยงาน",
    subtotal: "ยอดรวมก่อนภาษี",
    tax: "ภาษี",
    totalAmount: "ยอดรวมทั้งหมด",
    gstClaimable: "สามารถเคลม GST ได้",
    project: "โครงการ",
    itemisationMode: "รูปแบบรายการ",
    taxAmount: "จำนวนภาษี",
  },
  itemisation: {
    simple: "ใบแจ้งหนี้แบบทั่วไป",
    multiLine: "ใบแจ้งหนี้หลายรายการ",
    multiLineEnabled: "เปิดใช้งานรายการหลายบรรทัดแล้ว ตารางรายการจะแสดงที่นี่",
    lineItems: "รายการย่อย",
    description: "รายละเอียด",
    category: "หมวดหมู่",
    department: "แผนก",
    amount: "จำนวนเงิน",
  },
  actions: {
    submit: "ส่ง",
    approve: "อนุมัติ",
    reject: "ปฏิเสธ",
    clarify: "ขอคำชี้แจง",
    mark_paid: "ทำเครื่องหมายว่าชำระแล้ว",
    noActions: "ไม่มีการดำเนินการสำหรับบทบาทของคุณ",
  },

  status: {
    DRAFT: "ฉบับร่าง",
    APPROVED: "อนุมัติแล้ว",
    PAID: "ชำระแล้ว",
    REJECTED: "ปฏิเสธแล้ว",
    CLARIFICATION_REQUIRED: "ต้องการคำชี้แจง",
    PENDING_HOD: "รอการอนุมัติจากหัวหน้าแผนก",
    PENDING_EXECUTIVE: "รอการอนุมัติจากผู้บริหาร",
    PENDING_COMMITTEE_CALL: "รอการอนุมัติจากคณะกรรมการ",
    PENDING_FINANCE_REVIEW: "รอการตรวจสอบทางการเงิน",
    PENDING_FINANCE_AUTHORISATION: "รอการอนุมัติทางการเงิน",
    unknown: "ไม่ทราบ",
  },

  documents: {
    upload: "อัปโหลดเอกสาร",
    noDocuments: "ไม่มีเอกสาร",
    previewEnabled: "คลิกเอกสารเพื่อดูตัวอย่าง",
  },

  timeline: {
    noEvents: "ไม่มีประวัติการอนุมัติ",
  },

  empty: {
    noInvoices: "ไม่พบใบแจ้งหนี้",
    selectInvoice: "เลือกใบแจ้งหนี้",
  },

  processing: "กำลังดำเนินการ...",
  loadingPreview: "กำลังโหลดตัวอย่าง...",
  uploadInvoiceDocuments: "อัปโหลดเอกสารใบแจ้งหนี้",
  uploadInvoiceDocumentsHelp:
    "อัปโหลดใบแจ้งหนี้ ใบสั่งซื้อ ใบส่งสินค้า หรือเอกสารประกอบอื่น ๆ",

  workflowStages: {
    DRAFT: "ฉบับร่าง",
    HOD: "อนุมัติโดยหัวหน้าแผนก",
    EXECUTIVE: "อนุมัติโดยผู้บริหาร",
    COMMITTEE_CALL: "พิจารณาโดยคณะกรรมการ",
    FINANCE_REVIEW: "ตรวจสอบโดยฝ่ายการเงิน",
    FINANCE_AUTHORISATION: "อนุมัติโดยฝ่ายการเงิน",
    PAID: "ชำระเงินแล้ว",
  },

  validation: {
    invoiceDocumentRequired: "ต้องแนบเอกสารใบแจ้งหนี้",

    invoiceDocumentRequiredHelp:
      "กรุณาอัปโหลดเอกสารใบแจ้งหนี้ก่อนส่งใบแจ้งหนี้นี้",

    missingRequiredDocuments: "เอกสารที่จำเป็นไม่ครบถ้วน",

    uploadRequiredDocuments: "กรุณาอัปโหลดเอกสารที่จำเป็นทั้งหมดก่อนส่ง",
    requiredBeforeSubmission: "จำเป็นก่อนส่ง",
  },
};

export default finance;
