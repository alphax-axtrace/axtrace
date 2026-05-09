/* ======================================================================
   src/i18n/dictionaries/th-TH/claims.ts
   ====================================================================== */

const claims = {
  /* ===== CORE ===== */
  title: "ตรวจสอบการเคลม",

  /* ===== STATUS ===== */
  pending: "รอดำเนินการ",
  pendingHod: "รอหัวหน้าอนุมัติ",
  pendingCeo: "รอ CEO อนุมัติ",
  approved: "อนุมัติแล้ว",
  rejected: "ปฏิเสธแล้ว",
  paid: "จ่ายแล้ว",
  incomplete: "ข้อมูลไม่ครบ",
  anomaly: "ความผิดปกติ",

  /* ===== VALIDATION ===== */
  policyValidation: "การตรวจสอบนโยบาย",
  missingDocuments: "เอกสารไม่ครบ",

  /* ===== ACTIONS ===== */
  approve: "อนุมัติ",
  reject: "ปฏิเสธ",
  review: "ตรวจสอบ",

  /* ===== META ===== */
  traceability: "การตรวจสอบย้อนกลับ",

  /* ===== EMPLOYEE DIRECTORY ===== */
  employeeDirectoryConfig: "การตั้งค่าไดเรกทอรีพนักงาน",
  addNewEmployeeMapping: "เพิ่มการจับคู่พนักงานใหม่",
  editSelectedEmployeeMapping: "แก้ไขการจับคู่พนักงานที่เลือก",
  employeeListing: "รายชื่อพนักงาน",

  phone: "โทรศัพท์",
  employeeId: "รหัสพนักงาน",
  employeeName: "ชื่อพนักงาน",
  status: "สถานะ",
  active: "ใช้งาน",

  new: "ใหม่",
  save: "บันทึก",
  update: "อัปเดต",
  saving: "กำลังบันทึก...",

  total: "ทั้งหมด",
  mappings: "การจับคู่",

  /* ===== PAGINATION ===== */
  page: "หน้า",
  prev: "ก่อนหน้า",
  next: "ถัดไป",
  showing: "กำลังแสดง",
  of: "จาก",

  /* ===== TABLE ===== */
  claimId: "รหัสการเคลม",
  employee: "พนักงาน",
  submitted: "ส่งเมื่อ",
  category: "หมวดหมู่",
  description: "รายละเอียด",
  amount: "จำนวนเงิน",
  client: "ลูกค้า",
  rejectedReason: "เหตุผลในการปฏิเสธ",

  /* ===== DRAWER ===== */
  claimDetail: "รายละเอียดการเคลม",
  summary: "สรุป",
  submittedLocal: "ส่งแล้ว (เวลาท้องถิ่น)",
  submittedBy: "ส่งโดย",
  currentApprovalStage: "ขั้นตอนอนุมัติปัจจุบัน",
  completedStages: "ขั้นตอนที่เสร็จสิ้น",
  financeStage: "การเงิน",
  receipt: "ใบเสร็จ",
  audit: "การตรวจสอบ",
  by: "โดย",

  employeeNamePlaceholder: "ชื่อพนักงาน",
  submittedByPlaceholder: "ส่งโดย",

  noReceiptPreviewUrl: "ไม่มีลิงก์แสดงตัวอย่างใบเสร็จ",
  noAuditRecords: "ไม่มีบันทึกการตรวจสอบ",

  copyFullClaimId: "คัดลอกรหัสการเคลมแบบเต็ม",

  markAsPaid: "ทำเครื่องหมายว่าจ่ายแล้ว",
  rejectClaim: "ปฏิเสธการเคลม",
  confirmReject: "ยืนยันการปฏิเสธ",

  rejectReasonHelp:
    "กรุณาระบุเหตุผล ข้อมูลนี้จะถูกบันทึกในการตรวจสอบ",
  rejectReasonRequired: "เหตุผลในการปฏิเสธ (จำเป็น)",

  approving: "กำลังอนุมัติ...",
  rejecting: "กำลังปฏิเสธ...",
  marking: "กำลังทำเครื่องหมาย...",

  /* ===== AUDIT ACTION LABELS ===== */
  submittedAction: "ส่งแล้ว",
  caseUpserted: "อัปเดตเคสแล้ว",
  remarkAdded: "เพิ่มหมายเหตุแล้ว",
  categorySelected: "เลือกหมวดหมู่แล้ว",

  /* ===== CATEGORY DISPLAY ===== */
  categoryOthers: "อื่น ๆ",
  categoryMeal: "อาหาร",
  categoryTransport: "การเดินทาง",
  categoryHotel: "โรงแรม",
  categoryWear: "เครื่องแต่งกาย",

  /* ===== ERRORS / STATES ===== */
  noEmployeeMappingsFound: "ไม่พบการจับคู่พนักงาน",
  failedToLoadEmployeeDirectory:
    "โหลดไดเรกทอรีพนักงานไม่สำเร็จ",
  failedToSaveEmployeeDirectory:
    "บันทึกไดเรกทอรีพนักงานไม่สำเร็จ",

  noClaimsFound: "ไม่พบรายการเคลม",
  failedToLoadClaims: "โหลดข้อมูลการเคลมไม่สำเร็จ",
  failedToLoadClaimDetail:
    "โหลดรายละเอียดการเคลมไม่สำเร็จ",

  approveFailed: "อนุมัติไม่สำเร็จ",
  rejectFailed: "ปฏิเสธไม่สำเร็จ",
  markPaidFailed: "ทำเครื่องหมายการจ่ายเงินไม่สำเร็จ",
  saveFailed: "บันทึกไม่สำเร็จ",
};

export default claims;