const shiftAction = {
  title: "การดำเนินการกะ",
  subtitle: "ตรวจสอบและจัดการการตอบกลับของพนักงาน",

  waitingForWorkerResponse: "รอการตอบกลับจากพนักงาน",
  waitingForWorkerResponseHelp:
    "ส่งการแจ้งเตือน WhatsApp แล้ว กำลังรอการตอบกลับจากพนักงาน",

  workerConfirmed: "พนักงานยืนยันแล้ว",
  workerConfirmedHelp:
    "พนักงานยืนยันกะนี้ผ่าน WhatsApp แล้ว",

  readyToNotify: "พร้อมแจ้งเตือน",
  readyToNotifyHelp:
    "กำหนดกะเรียบร้อยและพร้อมแจ้งเตือนพนักงาน",

  retryingWorkerResponse: "กำลังส่งซ้ำเพื่อรอการตอบกลับ",
  retryingWorkerResponseHelp:
    "กำลังส่งการแจ้งเตือน WhatsApp ซ้ำหลังจากความพยายามก่อนหน้าล้มเหลว",

  attempt: "ครั้งที่",
  attemptOf: "ครั้งที่ {current} จาก {total}",

  noAttempt: "ไม่มีการส่ง",

  pending: "รอดำเนินการ",
  confirmed: "ยืนยันแล้ว",
  ready: "พร้อม",
  retrying: "กำลังส่งซ้ำ",
  unknown: "ไม่ทราบ",

  acceptShift: "ยอมรับกะ",
  acceptShiftHelp:
    "ยืนยันพนักงานคนนี้สำหรับกะ",

  rejectShift: "ปฏิเสธกะ",
  rejectShiftHelp:
    "พนักงานไม่พร้อมปฏิบัติงาน",

  resendMessage: "ส่งข้อความอีกครั้ง",

  replaceWorker: "เปลี่ยนพนักงาน",
  replaceWorkerHelp:
    "เลือกพนักงานที่มีสิทธิ์คนอื่นเพื่อแทนที่การมอบหมายปัจจุบัน",

  replaceWorkerExpandedHelp:
    "การเลือกพนักงานใหม่จะแทนที่การมอบหมายปัจจุบัน",

  expand: "ขยาย",
  close: "ปิด",

  expanded: "ขยายแล้ว",
  collapsed: "ย่อแล้ว",

  cancelReplace: "ยกเลิกการเปลี่ยน",

  replacingCurrentWorker:
    "กำลังแทนที่ (พนักงานปัจจุบัน)",

  bestMatch: "ตรงที่สุด",
  recommended: "แนะนำ",
  available: "พร้อมใช้งาน",
  score: "คะแนน",

  closestMatchToRoleSkills:
    "ตรงกับบทบาทและทักษะมากที่สุด",

  availableForEntireShift:
    "พร้อมตลอดทั้งกะ",

  selectAsReplacement:
    "เลือกเป็นผู้แทน",

  alternativeWorkers:
    "พนักงานทางเลือก",

  blockedWorkers:
    "พนักงานที่ถูกบล็อก",

  select: "เลือก",

  viewAllAlternatives:
    "ดูทางเลือกทั้งหมด {count} ราย",

  viewAllBlocked:
    "ดูรายการที่ถูกบล็อกทั้งหมด {count} ราย",

  shiftTimeline:
    "ลำดับเหตุการณ์กะ",

  planned: "วางแผนแล้ว",

  assigned: "มอบหมายแล้ว",

  whatsappSent:
    "ส่ง WhatsApp แล้ว",

  waitingForResponse:
    "รอการตอบกลับ",

  now: "ตอนนี้",

  accepted: "ตอบรับแล้ว",

  completed: "เสร็จสิ้น",

  currentAssignment:
    "การมอบหมายปัจจุบัน",

  currentWorker:
    "พนักงานปัจจุบัน",

  shiftContext:
    "ข้อมูลกะ",

  outlet: "สาขา",

  role: "บทบาท",

  date: "วันที่",

  time: "เวลา",

  slotId: "รหัสสล็อต",

  zone: "โซน",

  actionsInfo:
    "ข้อมูลการดำเนินการ",

  maxAttempts:
    "จำนวนครั้งสูงสุด",

  currentAttempt:
    "ครั้งปัจจุบัน",

  dispatchState:
    "สถานะการส่ง",

  allowedActions:
    "การดำเนินการที่อนุญาต",

  assignedBy:
    "มอบหมายโดย",

  lastUpdated:
    "อัปเดตล่าสุด",

  auditTrail:
    "ประวัติการตรวจสอบ",

  viewAll:
    "ดูทั้งหมด",

  whatsappSentAttempt:
    "ส่ง WhatsApp แล้ว (ครั้งที่ {attempt})",

  assignedToWorker:
    "มอบหมายให้ {worker}",

  manualSlotCreated:
    "สร้างสล็อตด้วยตนเอง",

  bySystem:
    "โดยระบบ",

  bySupervisor:
    "โดยหัวหน้างาน",

  removeShift:
    "ลบกะ",

  removeShiftHelp:
    "ลบกะนี้ออกจากตาราง",

  tip:
    "การยอมรับ / ปฏิเสธ จะอัปเดตสถานะกะโดยอัตโนมัติตามการดำเนินการของคุณ",

  searchWorkerPlaceholder:
    "ค้นหารหัสพนักงาน ชื่อ นายจ้าง หรือประเภทใบอนุญาต...",

  completedAutoRemark:
    "ทำเครื่องหมายเสร็จสิ้นอัตโนมัติหลังเวลาสิ้นสุดกะ",

  needsSupervisorFollowUp:
    "ต้องติดตามโดยหัวหน้างาน",

  needsSupervisorFollowUpHelp:
    "กะนี้ต้องได้รับการตรวจสอบจากหัวหน้างานก่อนดำเนินการต่อ",

  workerRejected:
    "พนักงานปฏิเสธ",

  workerRejectedHelp:
    "พนักงานปฏิเสธกะนี้ จำเป็นต้องมีการติดตามโดยหัวหน้างาน",

  alreadyNotified:
    "แจ้งเตือนแล้ว",

  alreadyNotifiedHelp:
    "มีการแจ้งเตือนการมอบหมายนี้ให้พนักงานแล้ว",

  actionUnavailable:
    "ไม่สามารถดำเนินการได้",

  actionUnavailableHelp:
    "การดำเนินการนี้ถูกจำกัดโดยกฎการส่ง",

  dispatchUnavailable:
    "ไม่สามารถส่งได้",

  dispatchUnavailableHelp:
    "สถานะการส่งไม่พร้อมใช้งานสำหรับการมอบหมายนี้",

  needsReview:
    "ต้องตรวจสอบ",

  rejected:
    "ปฏิเสธ",

  alreadyNotifiedBadge:
    "แจ้งเตือนแล้ว",

  blocked:
    "ถูกบล็อก",

  notCompleted:
    "ยังไม่เสร็จสิ้น",

  offDisplayOnly:
    "วัน OFF",

  offDisplayOnlyHelp:
    "นี่คือกะ OFF สำหรับแสดงผลเท่านั้น",

  offDisplayOnlyBadge:
    "OFF",

  displayOnly:
    "แสดงผลเท่านั้น",

  displayOnlyBadge:
    "แสดงผลเท่านั้น",

  displayOnlyShift:
    "กะแสดงผลเท่านั้น",

  displayOnlyShiftHelp:
    "กะนี้ไม่ต้องการการตอบกลับจากพนักงาน",
};

export default shiftAction;