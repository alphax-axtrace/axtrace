/* ======================================================================
   src/i18n/dictionaries/th-TH/common.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-09
   - ADD: Thai (th-TH) localization for shared common dictionary
   - KEEP: full key parity with en/common.ts
   - KEEP: AxTrace operational wording consistency
   - KEEP: no logic impact, dictionary-only addition
   ====================================================================== */

const common = {
  /* ===== CORE ACTIONS ===== */
  language: "ภาษา",
  save: "บันทึก",
  cancel: "ยกเลิก",
  close: "ปิด",
  clear: "ล้าง",
  open: "เปิด",
  loading: "กำลังโหลด...",
  settings: "การตั้งค่า",
  search: "ค้นหา",
  available: "พร้อมใช้งาน",
  reload: "โหลดใหม่",
  confirm: "ยืนยัน",
  notify: "แจ้งเตือน",
  generate: "สร้าง",
  publish: "เผยแพร่",
  run: "ดำเนินการ",
  back: "ย้อนกลับ",
  next: "ถัดไป",
  prev: "ก่อนหน้า",
  edit: "แก้ไข",
  update: "อัปเดต",
  delete: "ลบ",
  add: "เพิ่ม",

  /* ===== STATUS ===== */
  ready: "พร้อม",
  thinking: "กำลังคิด...",
  saving: "กำลังบันทึก...",
  copied: "คัดลอกแล้ว",

  /* ===== MODE ===== */
  conversational: "สนทนา",
  operational: "ปฏิบัติการ",

  /* ===== MODE (UI LABELS) ===== */
  interactionMode: "โหมดการทำงาน",
  structuredExecution: "การดำเนินงานแบบมีโครงสร้างและการกำกับดูแล",
  mode: "โหมด",

  /* ===== DESCRIPTIVE TEXT ===== */
  guidedDialogue: "บทสนทนาแบบมีแนวทางเพื่อข้อมูลเชิงลึก",

  /* ===== CHAT / PANEL ===== */
  jumpToLatest: "ไปยังข้อความล่าสุด",
  tip: "เคล็ดลับ",
  appLabel: "แอป",
  newLabel: "ใหม่",
  noAnswerReturned: "ไม่มีคำตอบที่ส่งกลับ",
  errorOccurred: "เกิดข้อผิดพลาด",
  assetInsight: "ข้อมูลเชิงลึกของสินทรัพย์",
  confidence: "ความเชื่อมั่น",
  copyJson: "คัดลอก JSON",
  keyFindings: "ประเด็นสำคัญ",
  recommendedActions: "คำแนะนำในการดำเนินการ",
  copyMessage: "คัดลอกข้อความ",
  copy: "คัดลอก",
  executeTaskPlaceholder: "ดำเนินงาน...",
  sendHelperText:
    "กด Enter เพื่อส่ง • Shift+Enter ขึ้นบรรทัดใหม่ • ↑ เรียกงานล่าสุด",

  /* ===== COMPOSER ===== */
  collapse: "ย่อ",
  expand: "ขยาย",
  executing: "กำลังดำเนินการ…",
  running: "กำลังทำงาน",
  runningSelected: "กำลังรันคำสั่งที่เลือก…",
  runPinnedTask: "รันงานที่ปักหมุด",
  unpin: "เลิกปักหมุด",
  unpinTask: "เลิกปักหมุดงาน",
  rerunTask: "รันงานอีกครั้ง",
  pin: "ปักหมุด",
  pinTask: "ปักหมุดงาน",
  sharedTasksHint:
    "งานที่แชร์ • แตะเพื่อรัน • ปักหมุดเพื่อแสดงงานเสมอ • ↑ เรียกงานล่าสุด",
  send: "ส่ง",

  /* ===== INSPECTOR / PAGING ===== */
  showMore: "แสดงเพิ่มเติม",
  showing: "กำลังแสดง",
  showLessReset: "แสดงน้อยลง (รีเซ็ต)",
  updating: "กำลังอัปเดต…",
  page: "หน้า",
  total: "ทั้งหมด",
  of: "จาก",

  /* ===== GENERIC META ===== */
  by: "โดย",

  cruDocuments: {
    attachments: "เอกสาร",

    attachmentsHelp: "แนบเอกสารใบแจ้งหนี้ก่อนบันทึกร่าง",

    addFiles: "เพิ่มไฟล์",

    dropzoneTitle: "เลือกเอกสาร",

    dropzoneHelp: "เลือกหลายไฟล์และดูตัวอย่างขณะกรอกแบบฟอร์ม",

    preview: "ดูตัวอย่าง",

    previewPanel: "ตัวอย่าง",

    noDocumentSelected: "ยังไม่ได้เลือกเอกสาร",

    selectDocumentToPreview: "เลือกเอกสารเพื่อดูตัวอย่างที่นี่",

    document: "เอกสาร",

    open: "เปิด",

    openDocument: "เปิดเอกสาร",

    previewUnavailable: "ไม่สามารถแสดงตัวอย่างเอกสารได้",

    pdfPreviewUnavailable: "ไม่สามารถแสดงตัวอย่าง PDF ได้",

    previewNotSupported: "ไม่รองรับการแสดงตัวอย่างไฟล์ประเภทนี้",

    loadingPreview: "กำลังโหลดตัวอย่าง...",

    uploadInvoiceDocuments: "อัปโหลดเอกสารใบแจ้งหนี้",

    uploadInvoiceDocumentsHelp: "ลากและวางไฟล์ที่นี่ หรือเลือกไฟล์ด้วยตนเอง",
  },
  select: "เลือก",
  expandAll: "ขยายทั้งหมด",
  collapseAll: "ยุบทั้งหมด",
  apply: "นำไปใช้",
  axQueue: {
    reviewQueueTitle: "คิวตรวจสอบ AI",
    filtersTitle: "ตัวกรอง",

    expandAll: "ขยายทั้งหมด",
    collapseAll: "ยุบทั้งหมด",
    clearAll: "ล้างทั้งหมด",
    statsTitle: "สถิติ",
    filters: {
      intentAll: "ประเภท: ทั้งหมด",
      outletAll: "สาขา: ทั้งหมด",
      workerAll: "พนักงาน: ทั้งหมด",
      sourceAll: "แหล่งข้อมูล: ทั้งหมด",
    },

    type: {
      finance: "การเงิน",
      ops: "ปฏิบัติการ",
      control: "ศูนย์ควบคุม",
      system: "ระบบ",
    },

    status: {
      open: "เปิด",
      pending: "อยู่ระหว่างตรวจสอบ",
      resolved: "แก้ไขแล้ว",
    },

    empty: "ไม่มีรายการในคิว",
    clearFilters: "ล้างตัวกรอง",
    activeFilters: "ตัวกรองที่ใช้งานอยู่",
  },

  sortBy: "เรียงตาม",

  sortNewest: "ใหม่ล่าสุด",
  sortOldest: "เก่าสุด",
  sortRecentlyUpdated: "อัปเดตล่าสุด",

  sortPriority: "ลำดับความสำคัญ",
  sortStatus: "สถานะ",

  sortAmount: "จำนวนเงิน",
  sortDueDate: "วันครบกำหนดชำระ",
  sortStage: "ขั้นตอนการอนุมัติ",
};

export default common;
