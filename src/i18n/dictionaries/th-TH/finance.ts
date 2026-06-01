const finance = {
  title: "การดำเนินงานด้านการเงิน",
  subtitle:
    "ตรวจสอบใบแจ้งหนี้ AP การอนุมัติ เอกสาร และสถานะการชำระเงิน",

  searchPlaceholder:
    "ค้นหาใบแจ้งหนี้ ผู้ขาย ผู้รับเงิน หรือแผนก",

  invoice: "ใบแจ้งหนี้",
  invoices: "ใบแจ้งหนี้",

  filters: {
    allStatuses: "ทุกสถานะ",
    allStages: "ทุกขั้นตอน",
    allCurrencies: "ทุกสกุลเงิน",
  },

  sections: {
    actions: "การดำเนินการ",
    details: "รายละเอียดใบแจ้งหนี้",
    workflow: "กระบวนการอนุมัติ",
    documents: "เอกสาร",
    timeline: "ประวัติการอนุมัติ",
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
    accountCategory: "หมวดบัญชี",
    costCategory: "หมวดต้นทุน",
    description: "รายละเอียด",
    createdBy: "สร้างโดย",
    updatedBy: "แก้ไขโดย",
    submittedAt: "วันที่ส่ง",
    updatedAt: "วันที่แก้ไข",
  },

  actions: {
    submit: "ส่ง",
    approve: "อนุมัติ",
    reject: "ปฏิเสธ",
    clarify: "ขอข้อมูลเพิ่มเติม",
    mark_paid: "ทำเครื่องหมายว่าชำระแล้ว",
    noActions:
      "ไม่มีการดำเนินการที่พร้อมใช้งานสำหรับบทบาทของคุณ",
  },

  status: {
    DRAFT: "ฉบับร่าง",
    APPROVED: "อนุมัติแล้ว",
    PAID: "ชำระแล้ว",
    REJECTED: "ปฏิเสธแล้ว",
    CLARIFICATION_REQUIRED:
      "ต้องการข้อมูลเพิ่มเติม",
    PENDING_HOD:
      "รอการอนุมัติจากหัวหน้าแผนก",
    PENDING_EXECUTIVE:
      "รอการอนุมัติจากผู้บริหาร",
    PENDING_COMMITTEE_CALL:
      "รอการอนุมัติจากคณะกรรมการ",
    PENDING_FINANCE_REVIEW:
      "รอการตรวจสอบจากฝ่ายการเงิน",
    PENDING_FINANCE_AUTHORISATION:
      "รอการอนุมัติจากฝ่ายการเงิน",
    unknown: "ไม่ทราบ",
  },

  documents: {
    upload: "อัปโหลดเอกสาร",
    noDocuments: "ไม่มีเอกสาร",
    previewEnabled:
      "คลิกเอกสารเพื่อดูตัวอย่าง",
  },

  timeline: {
    noEvents: "ไม่มีประวัติการอนุมัติ",
  },

  empty: {
    noInvoices: "ไม่พบใบแจ้งหนี้",
    selectInvoice: "เลือกใบแจ้งหนี้",
  },
};

export default finance;