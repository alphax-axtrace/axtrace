const payroll = {
  title: "ผู้ช่วยจัดการเงินเดือน",
  subtitle: "ตรวจสอบรอบเงินเดือน การตรวจสอบข้อมูล ตัวอย่างข้อมูล และการส่งออก Excel",
  placeholder:
    "โครงสร้างพื้นที่ทำงานของระบบเงินเดือนพร้อมแล้ว ส่วนของรอบเงินเดือน การตรวจสอบ ตัวอย่างข้อมูล และการส่งออกจะเชื่อมต่อในลำดับถัดไป",

  actions: {
    refresh: "รีเฟรช",
    createCycle: "สร้างรอบเงินเดือน",
    generatePayroll: "สร้างข้อมูลเงินเดือน",
    validate: "ตรวจสอบข้อมูล",
    generatePreview: "สร้างตัวอย่างข้อมูล",
    export: "ส่งออก",
    exportExcel: "ส่งออก Excel",
    close: "ปิด",
    retry: "ลองใหม่",
  },

  cycle: {
    title: "รอบเงินเดือน",
    selected: "รอบที่เลือก",
    noCycle: "ยังไม่ได้เลือกรอบเงินเดือน",
    noCycleDescription: "สร้างหรือเลือกรอบเงินเดือนเพื่อเริ่มต้น",
    startDate: "วันที่เริ่มต้น",
    endDate: "วันที่สิ้นสุด",
    status: "สถานะ",
    rule: "กฎรอบเงินเดือน",
    currency: "สกุลเงิน",
    nextCycle: "รอบถัดไป",
  },

  toolbar: {
    status: "สถานะ",
    payType: "ประเภทค่าจ้าง",
    search: "ค้นหาพนักงาน รหัส แพ็กเกจการทำงาน หรือคำเตือน...",
    all: "ทั้งหมด",
  },

  filters: {
    all: "ทั้งหมด",
    ready: "พร้อม",
    warning: "คำเตือน",
    blocked: "ถูกบล็อก",
    monthly: "รายเดือน",
    hourly: "รายชั่วโมง",
    daily: "รายวัน",
  },

  summary: {
    ready: "พร้อม",
    warning: "คำเตือน",
    blocked: "ถูกบล็อก",
    readiness: "ความพร้อมของระบบเงินเดือน",
    noSummary: "ยังไม่มีสรุปผลการตรวจสอบ",
  },

  validation: {
    title: "สรุปผลการตรวจสอบ",
    issues: "ปัญหาการตรวจสอบ",
    issueCount: "จำนวนปัญหา",
    blockerCount: "จำนวนรายการที่ถูกบล็อก",
    snapshotCount: "จำนวนพนักงานใน Snapshot",
    canGeneratePreview: "สามารถสร้างตัวอย่างข้อมูลได้",

    packageMissing: {
      title: "ไม่พบแพ็กเกจเงินเดือน",
      description: "กำหนดแพ็กเกจเงินเดือนก่อนส่งออกข้อมูลเงินเดือน",
    },
    payTypeMissing: {
      title: "ไม่พบประเภทค่าจ้าง",
      description: "กำหนดประเภทค่าจ้างในข้อมูลหลักของพนักงาน",
    },
    monthlySalaryMissing: {
      title: "ไม่พบเงินเดือน",
      description: "กรอกเงินเดือนของพนักงานในข้อมูลหลักของพนักงาน",
    },
    hourlyRateMissing: {
      title: "ไม่พบอัตราค่าจ้างรายชั่วโมง",
      description: "กรอกอัตราค่าจ้างรายชั่วโมงของพนักงานในข้อมูลหลักของพนักงาน",
    },
    workingPackageMissing: {
      title: "ไม่พบแพ็กเกจการทำงาน",
      description: "กำหนดแพ็กเกจการทำงานก่อนสร้างข้อมูลเงินเดือน",
    },
    unknownIssue: {
      title: "พบปัญหาเกี่ยวกับเงินเดือน",
      description: "ตรวจสอบการตั้งค่าระบบเงินเดือนของพนักงานก่อนส่งออก",
    },
  },

  preview: {
    title: "ตัวอย่างข้อมูลเงินเดือน",
    emptyTitle: "ยังไม่มีตัวอย่างข้อมูลเงินเดือน",
    emptyDescription: "กรุณาตรวจสอบข้อมูลและสร้างตัวอย่างข้อมูลก่อน",
  },

  table: {
    worker: "พนักงาน",
    workerId: "รหัสพนักงาน",
    payrollPackage: "แพ็กเกจการทำงาน",
    payType: "ประเภทค่าจ้าง",
    workedHours: "ชั่วโมงทำงาน",
    workedDays: "วันทำงาน",
    assignmentCount: "จำนวนกะงาน",
    grossPay: "รายได้รวม",
    netPay: "รายได้สุทธิ",
    status: "สถานะ",
    warnings: "คำเตือน",
    actions: "การดำเนินการ",
    view: "ดู",
  },

  drawer: {
    title: "ข้อมูลเงินเดือนพนักงาน",
    overview: "ภาพรวม",
    earnings: "รายได้",
    deductions: "รายการหัก",
    details: "รายละเอียด",
    history: "ประวัติ",
    noWorker: "ยังไม่ได้เลือกพนักงาน",
  },

  export: {
    title: "ส่งออก",
    history: "ประวัติการส่งออก",
    filename: "ชื่อไฟล์",
    createdAt: "สร้างเมื่อ",
    createdBy: "สร้างโดย",
    workerCount: "พนักงาน",
    readyCount: "พร้อม",
    warningCount: "คำเตือน",
    blockedCount: "ถูกบล็อก",
    grossTotal: "ยอดรวมรายได้",
    netTotal: "ยอดรวมสุทธิ",
    status: "สถานะ",
    format: "รูปแบบ",
    downloadReady: "พร้อมดาวน์โหลด",
    exportedWithIssues: "ส่งออกพร้อมปัญหาการตรวจสอบ",
    noHistory: "ยังไม่มีประวัติการส่งออก",
    noHistoryDescription: "ประวัติการส่งออกจะแสดงที่นี่หลังจากสร้างข้อมูลเงินเดือน",
  },

  state: {
    loading: "กำลังโหลดข้อมูลเงินเดือน...",
    exporting: "กำลังส่งออก...",
    errorTitle: "ไม่สามารถโหลดข้อมูลเงินเดือนได้",
  },

  common: {
    workingPackage: {
      days: "{{count}} วัน",
    },
  },

  attendance: {
    title: "สรุปการเข้างาน",
    scheduled: "จัดตารางแล้ว",
    off: "หยุด",
    npl: "ลาโดยไม่รับค่าจ้าง",
    scheduledWorkingDays: "จำนวนวันทำงานที่จัดตาราง",
    weeklyOffDays: "วันหยุดประจำสัปดาห์",
    noPayLeaveDays: "วันลาโดยไม่รับค่าจ้าง",
    annualLeaveDays: "วันลาพักร้อน",
    medicalLeaveDays: "วันลาป่วย",
    publicHolidayPaidDays: "วันหยุดนักขัตฤกษ์ที่ได้รับค่าจ้าง",
    unknownAttendanceDays: "จำนวนวันเข้างานที่ไม่ทราบ",
  }
};

export default payroll;