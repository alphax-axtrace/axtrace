/* ======================================================================
   src/i18n/dictionaries/th-TH/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28 (FULL EN 1-1 COVERAGE)
   - ADD: full 1-1 mapping from zh-CN scheduler.ts
   - FIX: all missing EN keys from i18n check
   - KEEP: exact structure parity with zh-CN
   - RESULT: 100% EN ↔ ZH parity target

   2026-03-28 (TOP-LEVEL PARITY FIX)
   - ADD: missing top-level datePicker block
   - ADD: missing top-level admin block
   - ADD: missing top-level adminSummary block
   - ADD: missing top-level masterData block
   - FIX: preserve existing workspace.datePicker and workspace.admin
   - RESULT: resolves remaining missing EN keys reported by check:i18n

   2026-03-29
   - ADD: top-level demo story i18n block
   - FIX: support default / coverage / dispatch / fulfillment story keys
   - KEEP: no scheduler workflow logic change

   2026-04-09
   - FIX: merge duplicate common block
   - FIX: add workers master-data mobile / drawer / filter i18n keys
   - RESULT: resolves raw key rendering like scheduler.common.edit
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "ตัวจัดตาราง",
  weeklySchedule: "ตารางรายสัปดาห์",
  coverage: "ความครอบคลุม",
  confidence: "ความเชื่อมั่น",
  rerun: "รันอีกครั้ง",
  autoAssign: "จัดสรรอัตโนมัติ",
  publish: "เผยแพร่",
  confirmNotify: "ยืนยันและแจ้งเตือน",
  noShift: "ไม่มีกะ",
  board: "บอร์ด",
  shifts: "กะ",
  workers: "พนักงาน",
  fairness: "ความเป็นธรรม",
  conflicts: "ข้อขัดแย้ง",
  insights: "ข้อมูลเชิงลึก",

  /* ===== SHELL / HEADER ===== */
  calendar: "ปฏิทินจัดตาราง",
  masterDataLabel: "ข้อมูลหลัก",
  backToWorkspace: "กลับไปยัง Workspace",
  masterDataDescription: "ข้อมูลหลักของ Scheduler สำหรับ tenant ปัจจุบัน:",
  workspaceDescription: "Workspace จัดตารางรายสัปดาห์สำหรับ tenant ปัจจุบัน:",
  reloadData: "โหลดข้อมูลใหม่",

  /* ===== COMMON ===== */
common: {
  hours: "ชั่วโมง",
  hourShort: "ชม.",
  tenant: "Tenant",
  edit: "แก้ไข",
  disable: "ปิดใช้งาน",
  previous: "ก่อนหน้า",
  next: "ถัดไป",
  moreActions: "การดำเนินการเพิ่มเติม",
    enable: "เปิดใช้งาน",
    enabling: "กำลังเปิดใช้งาน...",

  // 🔥 ADD THESE
  close: "ปิด",
  cancel: "ยกเลิก",
  saving: "กำลังบันทึก...",
},

  /* ===== DEMO ===== */
  demo: {
    default: {
      badge: "เดโม",
      title: "ภาพรวมการจัดตารางรายสัปดาห์",
      subtitle:
        "ดูและจัดการการจัดสรรกำลังคนรายสัปดาห์ด้วยการมองเห็นครบถ้วน",
      kpi: {
        primary: {
          label: "ความครอบคลุม",
          value: "สมดุล",
        },
        secondary: {
          label: "การมองเห็น",
          value: "ทั้งสัปดาห์",
        },
        highlight: {
          label: "จุดโฟกัส",
          value: "ความชัดเจนในการปฏิบัติการ",
        },
      },
      microcopy: "",
      cards: {
        coverage: {
          label: "ความครอบคลุม",
          hint: "กะที่จัดสรรเทียบกับกะทั้งหมด",
        },
        openShift: {
          label: "กะว่าง",
          hint: "ส่วนที่ยังไม่ได้จัดสรร",
        },
        attention: {
          label: "ต้องให้ความสนใจ",
          hint: "ช่องว่างเร่งด่วนหรือมีความเสี่ยง",
        },
        confidence: {
          label: "ความเชื่อมั่น",
          hint: "ค่าประเมิน AI",
        },
      },
    },

    coverage: {
      badge: "เรื่องราวความครอบคลุม",
      title: "ความครอบคลุมกำลังคนรายสัปดาห์ที่สมดุล",
      subtitle:
        "แสดงให้เห็นว่า Scheduler ช่วยให้ผู้วางแผนเห็นภาพความครอบคลุมรายสัปดาห์ชัดเจน และระบุช่องว่างหรือภาระเกินได้ง่ายขึ้น",
      kpi: {
        primary: {
          label: "สุขภาพความครอบคลุม",
          value: "สมดุล",
        },
        secondary: {
          label: "การมองเห็นของผู้วางแผน",
          value: "ทั้งสัปดาห์",
        },
        highlight: {
          label: "จุดโฟกัส",
          value: "ความชัดเจนของการจัดสรรรายสัปดาห์",
        },
      },
      microcopy: "เข้าใจความครอบคลุมรายสัปดาห์ได้ทันที",
      cards: {
        coverage: {
          label: "สุขภาพความครอบคลุม",
          hint: "สมดุลกำลังคน",
        },
        openShift: {
          label: "ช่องว่างที่เปิดอยู่",
          hint: "ช่องว่างความครอบคลุม",
        },
        attention: {
          label: "ความเสี่ยง",
          hint: "จัดสรรน้อย/มากเกินไป",
        },
        confidence: {
          label: "ความเสถียร",
          hint: "ความเชื่อมั่นในการวางแผน",
        },
      },
    },

    dispatch: {
      badge: "การจัดส่งงาน",
      title: "ตอบสนองกะภายในวันเดียวได้เร็วขึ้น",
      subtitle:
        "แสดงให้เห็นว่ากะว่าง การจัดสรรใหม่อย่างรวดเร็ว และการมองเห็นของผู้ปฏิบัติการช่วยลดความล่าช้าในการประสานงาน",
      kpi: {
        primary: {
          label: "ความเร็วในการตอบสนอง",
          value: "< 10 นาที",
        },
        secondary: {
          label: "การมองเห็นกะว่าง",
          value: "สด",
        },
        highlight: {
          label: "จุดโฟกัส",
          value: "การจัดสรรใหม่อย่างรวดเร็ว",
        },
      },
      microcopy: "โฟกัสการกู้คืนกะแบบเรียลไทม์",
      cards: {
        coverage: {
          label: "ความเร็วในการตอบสนอง",
          hint: "เวลาที่ใช้จัดสรร",
        },
        openShift: {
          label: "เปิดอยู่ตอนนี้",
          hint: "ช่องว่างที่ต้องแก้ทันที",
        },
        attention: {
          label: "เร่งด่วน",
          hint: "ต้องดำเนินการ",
        },
        confidence: {
          label: "ความเชื่อมั่นในการจัดส่งงาน",
          hint: "ความพร้อมแบบเรียลไทม์",
        },
      },
    },

    fulfillment: {
      badge: "การเติมเต็มกะ",
      title: "ความเชื่อมั่นในการเติมเต็มกะที่แข็งแรงขึ้น",
      subtitle:
        "แสดงให้เห็นว่าการมองเห็นของผู้วางแผนและความครอบคลุมพนักงานแบบมีโครงสร้างช่วยเพิ่มความเชื่อมั่นในการเติมเต็มกะตลอดสัปดาห์",
      kpi: {
        primary: {
          label: "ความเชื่อมั่นในการเติมเต็ม",
          value: "สูง",
        },
        secondary: {
          label: "ความสม่ำเสมอของความครอบคลุม",
          value: "เสถียร",
        },
        highlight: {
          label: "จุดโฟกัส",
          value: "ความมั่นใจว่างานครบถ้วน",
        },
      },
      microcopy: "ทำให้มั่นใจว่าทุกกะถูกเติมเต็ม",
      cards: {
        coverage: {
          label: "อัตราการเติมเต็ม",
          hint: "ความครบถ้วนของการจัดสรร",
        },
        openShift: {
          label: "ยังไม่เติมเต็ม",
          hint: "ช่องที่เหลือ",
        },
        attention: {
          label: "ช่องว่าง",
          hint: "ต้องเติมเต็ม",
        },
        confidence: {
          label: "ความเชื่อมั่นในการเติมเต็ม",
          hint: "โอกาสเสร็จสมบูรณ์",
        },
      },
    },
  },

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "สร้าง",
    fix: "ปรับ",
    publish: "เผยแพร่",
    confirm: "ยืนยัน",
  },

  /* ===== BOARD ===== */
  boardUI: {
    addShift: "เพิ่มกะ",
    moveHere: "ย้ายมาที่นี่",
    showingWorkersTotal: "แสดงพนักงาน {{shown}} จากทั้งหมด {{total}} คน",
    shift: "กะ",
    outlet: "Outlet",
    worker: "พนักงาน",
    workers: "พนักงาน",

    assign: "จัดสรร",
    assigned: "จัดสรรแล้ว",
    unassigned: "ยังไม่ได้จัดสรร",

    openShift: "กะว่าง",
    openShifts: "กะว่าง",

    off: "OFF",
    noShift: "ไม่มีกะ",

    dragHint: "ลากเพื่อย้ายหรือสลับ (วันเดียวกัน)",
    dropHere: "วางที่นี่เพื่อจัดสรร",
    sameDayOnly: "เฉพาะวันเดียวกัน",
    differentDay: "คนละวัน",

    drawerTitle: "จัดสรรกะว่าง",
    drawerSubtitle: "เลือกพนักงานที่เหมาะสมที่สุดและไปยังกะถัดไป",
    nextShift: "กะถัดไป",

    focusedDay: "วันที่โฟกัส",

    empty: {
      noWorkers: "ไม่มีพนักงานที่ตรงกับการค้นหาปัจจุบัน",
      noShifts: "ไม่มีกะว่าง",
      noMatch: "ไม่มีกะที่ตรงกัน",
      noWorkersFilter: "ไม่มีพนักงานที่ตรงกับตัวกรองปัจจุบัน",
      tryAdjust: "ลองปรับการค้นหาหรือตัวกรอง",
      noFixedShifts: "ยังไม่มีกะประจำ",
    },

    status: {
      allCovered: "ครอบคลุมทั้งหมด",
      needAttention: "ต้องให้ความสนใจ",
      noUrgentIssues: "ไม่มีปัญหาเร่งด่วน",
    },

    today: "วันนี้",
    focused: "โฟกัส",
  },

  /* ===== NAV ===== */
  navigation: {
    previousWeek: "สัปดาห์ก่อนหน้า",
    nextWeek: "สัปดาห์ถัดไป",
    thisWeek: "สัปดาห์นี้",
    today: "วันนี้",
  },

  /* ===== HEADER / META ===== */
  header: {
    worker: "พนักงาน",
    assignedSlots: "ช่องกะที่จัดสรรแล้ว",
    openShifts: "กะว่าง",
    page: "หน้า",
    of: "จาก",
  },

  /* ===== FILTER ===== */
  filters: {
    searchWorker: "ค้นหาชื่อหรือรหัสพนักงาน",
    searchShift: "ค้นหา outlet / กะ",
  },

  /* ===== PAGINATION ===== */
  pagination: {
    previous: "ก่อนหน้า",
    next: "ถัดไป",
    showing: "กำลังแสดง",
    loadingMore: "กำลังโหลดเพิ่มเติม...",
  },

  /* ===== ACTION LABELS ===== */
  actions: {
    assignOpenShift: "จัดสรรกะ",
    rerun: "รันอีกครั้ง",
  },

  /* ===== STATUS ===== */
  status: {
    ready: "พร้อม",
    unavailable: "ไม่พร้อมใช้งาน",
    assigning: "กำลังจัดสรร...",
    publishing: "กำลังเผยแพร่...",
    sending: "กำลังส่ง...",
    rerunning: "กำลังรันอีกครั้ง...",
    loadingPreview: "กำลังโหลดตัวอย่าง...",
  },

  /* ===== WORKSPACE ===== */
  workspace: {
    config: "การตั้งค่า",
    week: "สัปดาห์",
    cutoff: "เวลาตัดรอบ",
    remaining: "ยังไม่ได้จัดสรรที่เหลือ",

    dateRange: "ช่วงวันที่",
    dateRangeDescription: "เลือกช่วงสัปดาห์สำหรับจัดตาราง",
    range: "ช่วง",
    rangeHelper: "เลือกตามสัปดาห์ (จันทร์–อาทิตย์)",
    displayOnlyMode: "โหมดแสดงผลเท่านั้น",

    tenant: "Tenant",
    locked: "ล็อกแล้ว",

    filters: "ตัวกรอง",
    filterDescription: "กรองบอร์ดและกะว่าง",

    workerType: "ประเภทพนักงาน",
    zone: "โซน",
    outlet: "Outlet",
    status: "สถานะ",
    all: "ทั้งหมด",

    rules: "กฎ",
    rulesDescription: "ข้อจำกัดการจัดตาราง",

    enforceTrainedOutlet: "เฉพาะ Outlet ที่ผ่านการฝึก",
    enforceTrainedOutletHelper: "จัดสรรเฉพาะพนักงานที่ผ่านการฝึก",

    enforceBannedOutlet: "กฎ Outlet ต้องห้าม",
    enforceBannedOutletHelper: "หลีกเลี่ยง outlet ต้องห้าม",

    enforceHalalRule: "กฎฮาลาล",
    enforceHalalRuleHelper: "ปฏิบัติตามข้อจำกัดฮาลาล",

    enforceStudentCap: "ขีดจำกัดนักเรียน",
    enforceStudentCapHelper: "จำกัดการจัดสรรนักเรียน",

    weights: "น้ำหนักคะแนน",
    weightsDescription: "ปรับลำดับความสำคัญคะแนน",

    fairnessHelper: "ปรับสมดุลภาระงาน",
    distance: "ระยะทาง",
    distanceHelper: "พิจารณาระยะทางของพนักงาน",
    discipline: "วินัย",
    disciplineHelper: "ให้ความสำคัญกับคะแนนวินัย",

    actions: "การดำเนินการ",
    actionsDescription: "ดำเนินการจัดตาราง",

    loadDemo: "โหลดข้อมูลเดโม",
    generateSlots: "สร้างช่องกะ",

    aiModelEstimate: "ค่าประเมิน AI",
    unassigned: "ยังไม่ได้จัดสรร",

    messages: {
      highRisk: "กะที่ยังไม่ได้จัดสรรและมีความเสี่ยงสูง",
      remaining: "กะที่ยังไม่ได้จัดสรร",
      ready: "ตารางพร้อมเผยแพร่",
    },

    notify: {
      description: "คุณกำลังจะแจ้งเตือนพนักงาน",
      ready: "พร้อม (พนักงาน)",
      skipped: "ข้าม (พนักงาน)",
      sent: "ส่งแล้ว",
      failed: "ล้มเหลว",
      warning: "การแจ้งเตือนจะส่งหลังจากยืนยันเท่านั้น",
      none: "ไม่มีผู้รับ",
      noPhone: "ไม่มีหมายเลขโทรศัพท์",
      reason: "เหตุผล",
      missingTenantOrDate: "ขาด tenant หรือวันที่",
      previewFailed: "ดูตัวอย่างไม่สำเร็จ",
    },

    datePicker: {
      selectWeek: "เลือกสัปดาห์",
      selectedRange: "ช่วงที่เลือก",
      quickSelect: "เลือกด่วน",
      clickDateToSelectWeek: "คลิกวันที่ใดก็ได้เพื่อเลือกจันทร์–อาทิตย์",
      openWeeklyDatePicker: "เปิดตัวเลือกสัปดาห์",
      weeklySelectionHelper: "เลือกตามสัปดาห์",

      thisWeek: "สัปดาห์นี้",
      thisWeekHelper: "จันทร์–อาทิตย์ปัจจุบัน",

      nextWeek: "สัปดาห์ถัดไป",
      nextWeekHelper: "จันทร์–อาทิตย์ถัดไป",

      previousWeek: "สัปดาห์ก่อนหน้า",
      previousWeekHelper: "สัปดาห์เต็มก่อนหน้า",

      thisMonth: "เดือนนี้",
      thisMonthHelper: "เดือนปัจจุบัน",

      lastMonth: "เดือนก่อน",
      lastMonthHelper: "เดือนก่อนหน้า",
      selectedWeek: "สัปดาห์ที่เลือก",
    },

    admin: {
      title: "ผู้ดูแล Scheduler",
      description: "ดูข้อมูลหลักและสร้างตาราง",
      workspaceTitle: "Workspace Scheduler",
      workspaceDescription: "วางแผน ดู และปรับตาราง",
      backToAdmin: "กลับไปยังผู้ดูแล",

      loading: "กำลังโหลด...",
      generating: "กำลังสร้าง...",
      generateSchedule: "สร้างตาราง",

      scheduleStatus: "สถานะตาราง",

      masterData: "ข้อมูลหลัก",
      schedulesTable: "ตาราง Schedule",

      viewMasterData: "ดูข้อมูลหลัก",
      viewSchedulesTable: "ดูตาราง",

      searchMasterData: "ค้นหาข้อมูลหลัก",
      searchWorkersOutlet: "ค้นหาพนักงาน / Outlet",

      pending: "รอดำเนินการ",
      confirmed: "ยืนยันแล้ว",
      declined: "ปฏิเสธแล้ว",
      allResponse: "ทุกการตอบกลับ",

      addWorker: "เพิ่มพนักงาน",
      editSelected: "แก้ไขรายการที่เลือก",
      delete: "ลบ",

      save: "บันทึก",
      cancel: "ยกเลิก",

      active: "ใช้งาน",
      inactive: "ไม่ใช้งาน",

      fullTime: "เต็มเวลา",
      partTime: "พาร์ทไทม์",

      na: "-",

      workerLabel: "ป้ายพนักงาน",
      workerLabelAutoGenerated: "สร้างอัตโนมัติ",
      workerNo: "รหัสพนักงาน",
      workerName: "ชื่อพนักงาน",

      employer: "นายจ้าง",
      permitType: "ประเภทใบอนุญาต",
      paymentType: "ประเภทการจ่ายเงิน",
      preferredLocation: "สถานที่ที่ต้องการ",

      phone: "โทรศัพท์",
      remark: "หมายเหตุ",

      selectEmployer: "เลือกนายจ้าง",
      selectPermitType: "เลือกประเภทใบอนุญาต",
      selectPaymentType: "เลือกประเภทการจ่ายเงิน",
      selectPreferredLocation: "เลือกสถานที่ที่ต้องการ",

      workerNameRequired: "ต้องระบุชื่อพนักงาน",
      workerTypeRequired: "ต้องระบุประเภทพนักงาน",

      workerNoExists: "รหัสพนักงานมีอยู่แล้ว: {code}",

      deleteWorkerConfirm: "ลบ {name}?",
      failedToDeleteWorker: "ลบพนักงานไม่สำเร็จ",
      failedToSaveWorker: "บันทึกพนักงานไม่สำเร็จ",

      failedToLoadMasterData: "โหลดข้อมูลหลักไม่สำเร็จ",
      failedToLoadResults: "โหลดผลลัพธ์ตารางไม่สำเร็จ",
      failedToGenerateSchedule: "สร้างตารางไม่สำเร็จ",

      noMasterDataMatch: "ไม่มีข้อมูลหลักที่ตรงกัน",
      noAssignmentsMatch: "ไม่มีการจัดสรรที่ตรงกัน",

      defaultRangeHelper: "ค่าเริ่มต้นคือสัปดาห์ปัจจุบัน (จันทร์–อาทิตย์)",

      outlets: "Outlets",
      requirements: "ข้อกำหนด",
      availability: "ความพร้อม",

      schedules: "ตาราง",

      restaurant: "ร้านอาหาร",
      response: "การตอบกลับ",

      resend: "ส่งอีกครั้ง",
      change: "เปลี่ยน",

      yes: "ใช่",
      no: "ไม่ใช่",

      date: "วันที่",
      name: "ชื่อ",
      id: "ID",
      priority: "ลำดับความสำคัญ",
      headcount: "จำนวนคน",
      skill: "ทักษะ",
      available: "พร้อม",
      preferredShift: "กะที่ต้องการ",
      availabilityRecords: "รายการ",

      zone: "โซน",
      type: "ประเภท",
    },
  },

  /* ===== DATE RANGE PICKER ===== */
  datePicker: {
    selectWeek: "เลือกสัปดาห์",
    selectedRange: "ช่วงที่เลือก",
    quickSelect: "เลือกด่วน",
    clickDateToSelectWeek: "คลิกวันที่ใดก็ได้เพื่อเลือกจันทร์–อาทิตย์",
    openWeeklyDatePicker: "เปิดตัวเลือกสัปดาห์",
    weeklySelectionHelper: "เลือกตามสัปดาห์ (จันทร์–อาทิตย์)",

    thisWeek: "สัปดาห์นี้",
    thisWeekHelper: "จันทร์–อาทิตย์ปัจจุบัน",

    nextWeek: "สัปดาห์ถัดไป",
    nextWeekHelper: "จันทร์–อาทิตย์ถัดไป",

    previousWeek: "สัปดาห์ก่อนหน้า",
    previousWeekHelper: "สัปดาห์เต็มก่อนหน้า",

    thisMonth: "เดือนนี้",
    thisMonthHelper: "เดือนปัจจุบัน",

    lastMonth: "เดือนก่อน",
    lastMonthHelper: "เดือนก่อนหน้า",
  },

  /* ===== ADMIN ===== */
  admin: {
    title: "ผู้ดูแล Scheduler",
    description: "ดูข้อมูลหลักและสร้างตาราง",
    workspaceTitle: "Workspace Scheduler",
    workspaceDescription: "วางแผน ดู และปรับตาราง",
    backToAdmin: "กลับไปยังผู้ดูแล",

    loading: "กำลังโหลด...",
    generating: "กำลังสร้าง...",
    generateSchedule: "สร้างตาราง",

    scheduleStatus: "สถานะตาราง",

    masterData: "ข้อมูลหลัก",
    schedulesTable: "ตาราง Schedule",

    viewMasterData: "ดูข้อมูลหลัก",
    viewSchedulesTable: "ดูตาราง Schedule",

    searchMasterData: "ค้นหาข้อมูลหลัก",
    searchWorkersOutlet: "ค้นหาพนักงาน / Outlet",

    pending: "รอดำเนินการ",
    confirmed: "ยืนยันแล้ว",
    declined: "ปฏิเสธแล้ว",
    allResponse: "ทุกการตอบกลับ",

    addWorker: "เพิ่มพนักงาน",
    editSelected: "แก้ไขรายการที่เลือก",
    delete: "ลบ",

    save: "บันทึก",
    cancel: "ยกเลิก",

    active: "ใช้งาน",
    inactive: "ไม่ใช้งาน",

    fullTime: "เต็มเวลา",
    partTime: "พาร์ทไทม์",

    na: "-",

    workerLabel: "ป้ายพนักงาน",
    workerLabelAutoGenerated: "สร้างอัตโนมัติ",
    workerNo: "รหัสพนักงาน",
    workerName: "ชื่อพนักงาน",

    employer: "นายจ้าง",
    permitType: "ประเภทใบอนุญาต",
    paymentType: "ประเภทการจ่ายเงิน",
    preferredLocation: "สถานที่ที่ต้องการ",

    phone: "โทรศัพท์",
    remark: "หมายเหตุ",

    selectEmployer: "เลือกนายจ้าง",
    selectPermitType: "เลือกประเภทใบอนุญาต",
    selectPaymentType: "เลือกประเภทการจ่ายเงิน",
    selectPreferredLocation: "เลือกสถานที่ที่ต้องการ",

    workerNameRequired: "ต้องระบุชื่อพนักงาน",
    workerTypeRequired: "ต้องระบุประเภทพนักงาน",

    workerNoExists: "รหัสพนักงานมีอยู่แล้ว: {code}",

    deleteWorkerConfirm: "ลบ {name}?",
    failedToDeleteWorker: "ลบพนักงานไม่สำเร็จ",
    failedToSaveWorker: "บันทึกพนักงานไม่สำเร็จ",

    failedToLoadMasterData: "โหลดข้อมูลหลักไม่สำเร็จ",
    failedToLoadResults: "โหลดผลลัพธ์ตารางไม่สำเร็จ",
    failedToGenerateSchedule: "สร้างตารางไม่สำเร็จ",

    noMasterDataMatch: "ไม่มีข้อมูลหลักที่ตรงกัน",
    noAssignmentsMatch: "ไม่มีการจัดสรรที่ตรงกัน",

    defaultRangeHelper: "ค่าเริ่มต้นคือสัปดาห์ปัจจุบัน (จันทร์–อาทิตย์)",

    outlets: "Outlets",
    requirements: "ข้อกำหนด",
    availability: "ความพร้อม",

    schedules: "ตาราง",

    restaurant: "ร้านอาหาร",
    response: "การตอบกลับ",

    resend: "ส่งอีกครั้ง",
    change: "เปลี่ยน",

    yes: "ใช่",
    no: "ไม่ใช่",

    date: "วันที่",
    name: "ชื่อ",
    id: "ID",
    priority: "ลำดับความสำคัญ",
    headcount: "จำนวนคน",
    skill: "ทักษะ",
    available: "พร้อม",
    preferredShift: "กะที่ต้องการ",
    availabilityRecords: "รายการ",

    zone: "โซน",
    type: "ประเภท",
  },

  /* ===== TOOLTIPS ===== */
  tooltips: {
    jumpToNextUnassigned: "ข้ามไปยังรายการยังไม่ได้จัดสรรถัดไป",
    noOtherUnassignedSlot: "ไม่มีช่องที่ยังไม่ได้จัดสรรอื่น",
    movedToNextOpenShift: "ย้ายไปยังกะว่างถัดไป",
    jumpedToCriticalIssue: "ข้ามไปยังปัญหาวิกฤต",
    focusMode: "โหมดโฟกัส",
    exitFocusMode: "ออกจากโหมดโฟกัส",
    expandConfigPanel: "ขยายแผงการตั้งค่า",
    collapseConfigPanel: "ย่อแผงการตั้งค่า",
    expandOpenShiftsPanel: "ขยายแผงกะว่าง",
    collapseOpenShiftsPanel: "ย่อแผงกะว่าง",
    openScheduleConfig: "เปิดการตั้งค่าตาราง",
    openShiftsPanel: "เปิดแผงกะว่าง",
    noScheduleChangesToPublish: "ไม่มีการเปลี่ยนแปลงให้เผยแพร่",
    publishBeforeNotificationConfirmation: "เผยแพร่ก่อนแจ้งเตือน",
    noWorkersEligibleToNotify: "ไม่มีพนักงานที่เข้าเกณฑ์",
    reviewAndConfirmWorkerNotifications: "ตรวจสอบการแจ้งเตือน",
    jumpToFirstCriticalIssue: "ข้ามไปยังปัญหาวิกฤตแรก",
  },

  /* ===== TOAST ===== */
  toast: {
    autoAssignCompleted: "จัดสรรอัตโนมัติเสร็จสิ้น",
    publishedSuccessfully: "เผยแพร่สำเร็จ",
    prePublishCheck: "ตรวจสอบก่อนเผยแพร่",
    whatsAppDispatchCompleted: "ส่ง WhatsApp แล้ว",
    assignedRecommendedWorker: "จัดสรรพนักงานที่แนะนำแล้ว",
    manualOverrideApplied: "ใช้การ override แบบ manual แล้ว",
    highRiskOverride: "override ความเสี่ยงสูง",
    movedToNextOpenShift: "ย้ายไปยังกะว่างถัดไป",
    jumpedToCriticalIssue: "ข้ามไปยังปัญหาวิกฤต",
  },

  /* ===== AUDIT ===== */
  audit: {
    scheduleUpdated: "อัปเดตตารางแล้ว",
    manualAssignmentUpdated: "อัปเดตการจัดสรร manual แล้ว",
    manualUnassignmentUpdated: "อัปเดตการยกเลิกจัดสรร manual แล้ว",
    boardMoveSwapUpdated: "อัปเดตการย้าย/สลับบนบอร์ดแล้ว",
    sourceSlot: "ช่องต้นทาง",
    targetWorker: "พนักงานปลายทาง",
    day: "วัน",
    autoAssign: "จัดสรรอัตโนมัติ",
    prePublishCheck: "ตรวจสอบก่อนเผยแพร่",
    publishBlocked: "เผยแพร่ถูกบล็อก",
    publishSchedule: "เผยแพร่ตาราง",
    whatsAppDispatch: "ส่งงานผ่าน WhatsApp",
    manualAssign: "จัดสรร manual",
    manualUnassign: "ยกเลิกจัดสรร manual",
  },

  /* ===== ERRORS ===== */
  errors: {
    tenantRequiredForAutoAssign: "ต้องมี tenant สำหรับจัดสรรอัตโนมัติ",
    autoAssignFailed: "จัดสรรอัตโนมัติล้มเหลว",
    cannotPublishSchedule: "ไม่สามารถเผยแพร่ตารางได้",
    tenantRequiredForPublish: "ต้องมี tenant สำหรับเผยแพร่",
    publishFailed: "เผยแพร่ล้มเหลว",
    tenantDateRequiredForWhatsApp: "ต้องมี tenant + วันที่",
    whatsAppSendFailed: "ส่ง WhatsApp ล้มเหลว",
    whatsAppDispatchFailed: "ส่งงาน WhatsApp ล้มเหลว",
    loadMasterFailed: "โหลดข้อมูลหลักไม่สำเร็จ",
    loadScheduleFailed: "โหลดตารางไม่สำเร็จ",
    loadWorkspaceFailed: "โหลด workspace ไม่สำเร็จ",
    tenantResolutionFailed: "ไม่สามารถระบุ tenant ได้",
  },

  /* ===== DAYS ===== */
  days: {
    mon: "จันทร์",
    tue: "อังคาร",
    wed: "พุธ",
    thu: "พฤหัส",
    fri: "ศุกร์",
    sat: "เสาร์",
    sun: "อาทิตย์",
  },

  /* ===== ADMIN SUMMARY ===== */
  adminSummary: {
    pagination: {
      showing: "กำลังแสดง",
      of: "จาก",
      page: "หน้า",
    },
    actions: {
      prev: "ก่อนหน้า",
      next: "ถัดไป",
    },
    common: {
      yes: "ใช่",
      no: "ไม่ใช่",
    },
    sections: {
      workers: "พนักงาน",
      outlets: "Outlets",
      requirements: "ข้อกำหนด",
      availability: "ความพร้อม",
locationSubtitle: "ข้อมูลที่อยู่ ประเทศ เขตเวลา และรหัสไปรษณีย์",
operatingSubtitle: "วันทำการ เวลาทำการ และช่วงเวลาปฏิบัติงาน",
requirementSubtitle: "ข้อกำหนดด้านทักษะ จำนวนพนักงาน และหมายเหตุข้อกำหนด",
    },
    workers: {
      id: "ID",
      name: "ชื่อ",
      type: "ประเภท",
      zone: "โซน",
      maxHours: "ชั่วโมงสูงสุด",
    },
    outlets: {
      id: "ID",
      name: "ชื่อ",
      zone: "โซน",
      halal: "ฮาลาล",
    },
    requirements: {
      outlet: "Outlet",
      dow: "วัน",
      shift: "กะ",
      start: "เริ่ม",
      end: "สิ้นสุด",
      headcount: "จำนวนคน",
    },
    availability: {
      workerId: "รหัสพนักงาน",
      date: "วันที่",
      available: "พร้อม",
      preferredShift: "กะที่ต้องการ",
    },
    empty: {
      workers: "ไม่มีรายการพนักงาน",
      outlets: "ไม่มีรายการ outlet",
      requirements: "ไม่มีรายการข้อกำหนด",
      availability: "ไม่มีรายการความพร้อม",
    },

  },

  /* ===== MASTER DATA ===== */
  masterData: {
  tabs: {
    workers: "พนักงาน",
    outlets: "Outlets",
    requirements: "ข้อกำหนด",
  },
  outlets: {
    title: "ข้อมูลหลัก Outlet",
    recordsLoaded: "โหลดรายการ LOCATION แล้ว {{count}} รายการ",
    addOutlet: "+ เพิ่ม Outlet",
    searchPlaceholder: "ค้นหาชื่อหรือรหัส Outlet...",
  },
  badges: {
    masterData: "ข้อมูลหลัก",
    requiresReview: "ต้องตรวจสอบ",
  },    
    workers: {
      title: "พนักงาน",
      subtitle: "ข้อมูลหลักพนักงานแบบอ่านอย่างเดียวสำหรับตรวจสอบ MVP shell",
      addWorker: "+ เพิ่มพนักงาน",
      empty: "ไม่พบพนักงาน",
fixedOutlet: "สาขาประจำ",
floater: "พนักงานลอยตัว",
fourDay: "4 วัน",
fiveDay: "5 วัน",
sixDay: "6 วัน",
      columns: {
        workerName: "ชื่อพนักงาน",
        workerId: "รหัสพนักงาน",
        employmentType: "ประเภทการจ้างงาน",
assignmentMode: "รูปแบบประจำงาน",
workingPackage: "แพ็กเกจงาน",
        status: "สถานะ",
        preferredLocation: "สถานที่ที่ต้องการ",
        reliability: "ความน่าเชื่อถือ",
        skills: "ทักษะ",
        actions: "การดำเนินการ",
        worker: "พนักงาน",
        name: "ชื่อ",
        phoneNumber: "หมายเลขโทรศัพท์",
        fixedLocation: "สถานที่ประจำ",
        joinDate: "วันที่เข้าร่วม",
        endDate: "วันที่สิ้นสุด",
        preferredLanguage: "ภาษาที่ต้องการ",
        gender: "เพศ",
type: "ประเภท",
fixedShifts: "กะประจำ",
      },
      status: {
        active: "ใช้งาน",
        inactive: "ไม่ใช้งาน",
      },
      readiness: {
        title: "ความพร้อมของพนักงาน",
        activeWorkers: "พนักงานที่ใช้งาน",
        requireReview: "พนักงานต้องตรวจสอบก่อนจัดตาราง",
        filterRisk: "กรองพนักงานเสี่ยง →",
      },
      kpis: {
        active: "ใช้งาน",
        inactive: "ไม่ใช้งาน",
        watch: "เฝ้าระวัง",
        risk: "ความเสี่ยง",
      },
languages: {
  en: "อังกฤษ",
  zh: "จีน",
  ms: "มาเลย์",
},
outlets: {
  moreCount: "+{{count}}",
  searchPlaceholder: "ค้นหา outlet...",
  noOutletFound: "ไม่พบ outlet",
  primary: "หลัก",
  noFixedOutlet: "ไม่มี outlet ประจำ",
},      
      searchPlaceholder:
        "ค้นหาด้วยชื่อพนักงาน รหัส โทรศัพท์ สถานที่ หรือทักษะ...",
      indexed: "พนักงานถูกทำดัชนี",
    filters: {
      title: "ตัวกรอง",
      subtitle: "ปรับกรองรายการพนักงานเพื่อการตรวจสอบที่เร็วขึ้น", // ✅ ADD HERE
      apply: "ใช้", // ✅ ADD HERE

      collapse: "ย่อตัวกรอง",
      expand: "ขยายตัวกรอง",
      employment: "การจ้างงาน",
      status: "สถานะ",
      reliability: "ความน่าเชื่อถือ",
      preferredLocation: "สถานที่ที่ต้องการ",

      allTypes: "ทุกประเภท",
      fullTime: "เต็มเวลา",
      partTime: "พาร์ทไทม์",

      allStatuses: "ทุกสถานะ",
      allSignals: "ทุกสัญญาณ",
      allLocations: "ทุกสถานที่",
    },

    quickFilters: {
      title: "ตัวกรองด่วน",
      activeOnly: "เฉพาะที่ใช้งาน",
      inactiveOnly: "เฉพาะที่ไม่ใช้งาน",
      riskOnly: "เฉพาะความเสี่ยง",
    },
      reliability: {
        good: "น่าเชื่อถือ",
        warning: "เฝ้าระวัง",
        risk: "ความเสี่ยง",
      },
      records: {
        title: "รายการพนักงาน",
        subtitle:
          "ตรวจสอบรายการกำลังคน สิทธิ์ และสัญญาณ governance",
      },
      noSkillsRecorded: "ไม่มีการบันทึกทักษะ",
      emptyStates: {
        noWorkersTitle: "ยังไม่มีพนักงาน",
        noWorkersDescription:
          "ยังไม่มีข้อมูลหลักพนักงานสำหรับ tenant นี้ เพิ่มพนักงานคนแรกเพื่อเริ่มสร้างฐานกำลังคน",
        noMatchingTitle: "ไม่มีพนักงานที่ตรงกัน",
        noMatchingDescription:
          "ไม่มีพนักงานที่ตรงกับการค้นหาและตัวกรองปัจจุบัน ลองขยายการค้นหาหรือล้างตัวกรองที่ใช้งานอยู่",
        clearFilters: "ล้างตัวกรอง",
      },
      errors: {
        load: "โหลดพนักงานไม่สำเร็จ",
        save: "บันทึกพนักงานไม่สำเร็จ",
        disable: "ปิดใช้งานพนักงานไม่สำเร็จ",
        requiredNameAndId: "ต้องระบุชื่อพนักงานและรหัสพนักงาน",
      },
      drawer: {
        profile: "โปรไฟล์พนักงาน",
        profileSubtitle:
          "มุมมองรายละเอียดพนักงานแบบมีโครงสร้างสำหรับ governance กำลังคน",
        scheduling: "การจัดตาราง",
        eligible: "มีสิทธิ์สำหรับการจัดตาราง",
        excluded: "ถูกยกเว้นจากการจัดตาราง",
        governance: "Governance",
        skillsRecorded: "ทักษะที่บันทึกไว้",
        profileOverview: "ภาพรวมโปรไฟล์",
        profileOverviewSubtitle:
          "ข้อมูลตัวตนหลักของพนักงานและช่องอ้างอิงสำหรับผู้จัดการ",
        employmentMatching: "การจ้างงานและการจับคู่",
        employmentMatchingSubtitle:
          "คุณลักษณะที่ใช้สำหรับการจัดวาง การตรวจสอบของแอดมิน และการจับคู่พนักงาน",
        workerId: "รหัสพนักงาน",
        employment: "การจ้างงาน",
        permitType: "ประเภทใบอนุญาต",
        preferredLanguage: "ภาษาที่ต้องการ",
        employer: "นายจ้าง",
        paymentType: "ประเภทการจ่ายเงิน",
        school: "โรงเรียน",
        phone: "โทรศัพท์",
        preferredLocations: "สถานที่ที่ต้องการ",
        joinDate: "วันที่เข้าร่วม",
        endDate: "วันที่สิ้นสุด",
        gender: "เพศ",
        schedulingStatus: "สถานะการจัดตาราง",
        reliabilityDiscipline: "ความน่าเชื่อถือและวินัย",
        reliabilityDisciplineSubtitle:
          "สรุป governance สำหรับการควบคุมและตรวจสอบกำลังคน",
        complaints: "ข้อร้องเรียน",
        noResponse: "ไม่ตอบกลับ",
        attendance: "การเข้างาน",
        notes: "หมายเหตุ",
        notesSubtitle:
          "หมายเหตุผู้จัดการและบริบทสำหรับการจัดการกำลังคน",
        noRemarks: "ไม่มีหมายเหตุผู้จัดการที่บันทึกไว้",
        timeline: "ไทม์ไลน์กิจกรรม",
        timelineSubtitle:
          "สัญญาณ governance ล่าสุดของพนักงานสำหรับให้ผู้จัดการตรวจสอบเร็ว",
        editWorker: "แก้ไขพนักงาน",
        disabling: "กำลังปิดใช้งาน...",
        disable: "ปิดใช้งาน",
availability: "เวลาว่างทำงาน",
availabilitySubtitle: "ข้อมูลเวลาว่างล่าสุดที่พนักงานส่งมา",
loadingAvailability: "กำลังโหลดเวลาว่าง...",
noAvailabilitySubmitted: "ยังไม่มีการส่งเวลาว่าง",
      },
form: {
fixedAssignments: {
  title: "การมอบหมายประจำ",
  subtitle:
    "กำหนดสาขา กะ และวันทำงานประจำสำหรับพนักงานนี้",

  empty: "ยังไม่มีการมอบหมายประจำ",

  add: "เพิ่มการมอบหมาย",
  remove: "ลบการมอบหมาย",

  fields: {
    outlet: "สาขา",
    shift: "กะ",
    day: "วัน",
    manualTime: "เวลาแบบกำหนดเอง",
  },

  placeholders: {
    outlet: "เลือกสาขา",
  },
},
  header: {
    newWorker: "พนักงานใหม่",
    workerProfile: "โปรไฟล์พนักงาน",
    createTitle: "สร้างโปรไฟล์พนักงาน",
    editTitle: "แก้ไขโปรไฟล์พนักงาน",
    subtitle:
      "ตัวแก้ไขข้อมูลหลักพนักงานแบบมีโครงสร้างสำหรับการจ้างงาน การจับคู่ และความพร้อมในการสื่อสาร",
  },

  sections: {
fixedAssignmentShifts: {
  title: "กะงานประจำ",
  subtitle: "กำหนดกะประจำของสาขาสำหรับพนักงานประจำ",
},
    basic: {
      title: "ข้อมูลพื้นฐาน",
      subtitle: "ตัวตนหลักของพนักงานและการควบคุมแอดมิน",
   
    },
    employment: {
      title: "ข้อมูลการจ้างงาน",
      subtitle:
        "ข้อมูลการจ้างงาน ใบอนุญาต นายจ้าง และช่องทางสื่อสาร",
    },
    matching: {
      title: "ข้อมูลการจับคู่",
      subtitle:
        "ความชอบ outlet ทักษะ และคุณลักษณะการจับคู่พนักงาน",
    },
    preferences: {
      title: "ความต้องการเพิ่มเติม",
      subtitle: "คุณลักษณะพนักงานเพิ่มเติมสำหรับบริบทการวางแผนที่ดีขึ้น",
    },
    notes: {
      title: "หมายเหตุ",
      subtitle:
        "บริบทสำหรับผู้จัดการเท่านั้น หมายเหตุการปฏิบัติการ หรือหมายเหตุพิเศษ",
    },
  },

  fields: {
    workerName: "ชื่อพนักงาน",
    workerId: "รหัสพนักงาน",
    status: "สถานะ",
    employmentType: "ประเภทการจ้างงาน",
    permitType: "ประเภทใบอนุญาต",
    employer: "นายจ้าง",
    paymentType: "ประเภทการจ่ายเงิน",
    school: "โรงเรียน",
    phone: "โทรศัพท์",
    joinDate: "วันที่เข้าร่วม",
    endDate: "วันที่สิ้นสุด",
    remarks: "หมายเหตุ",
    skills: "ทักษะ",
    preferredLocations: "สถานที่ที่ต้องการ",
    preferredLanguage: "ภาษาที่ต้องการ",
    gender: "เพศ",
  },

  hints: {
    lockedInEditMode: "ล็อกในโหมดแก้ไข",
    adminOnly: "แสดงเฉพาะใน workflow แอดมิน",
    skillsImproveMatching: "ใช้เพื่อคุณภาพการจับคู่ตาราง",
    firstTagPrimary: "แท็กแรกจะเป็นรายการหลัก",
  },

  placeholders: {
    workerName: "กรอกชื่อพนักงาน",
    workerId: "กรอกรหัสพนักงาน",
    permitType: "เลือกหรือเพิ่มประเภทใบอนุญาต",
    employer: "เลือกหรือเพิ่มนายจ้าง",
    paymentType: "เลือกหรือเพิ่มประเภทการจ่ายเงิน",
    school: "เลือกหรือเพิ่มโรงเรียน",
    phone: "+65 91234567",
    remarks: "เพิ่มหมายเหตุผู้จัดการหรือหมายเหตุพนักงาน",
    typeLocation: "พิมพ์สถานที่แล้วกด Enter",
    addAnotherLocation: "เพิ่มสถานที่อื่น",
    typeSkill: "พิมพ์ทักษะแล้วกด Enter",
    addAnotherSkill: "เพิ่มทักษะอื่น",
    selectLanguage: "เลือกภาษา",
    selectGender: "เลือกเพศ",
  },

  actions: {
    createWorker: "สร้างพนักงาน",
    saveChanges: "บันทึกการเปลี่ยนแปลง",

    addShift: "เพิ่มกะ",
    removeShift: "ลบกะ",
  },

  footer: {
    createHint: "สร้างโปรไฟล์พนักงานที่ชัดเจนก่อนจัดสรรกะ",
    editHint: "การเปลี่ยนแปลงจะอัปเดตโปรไฟล์หลักของพนักงาน",
  },

  language: {
    english: "อังกฤษ",
    chinese: "จีน",
    malay: "มาเลย์",
    tamil: "ทมิฬ",
  },

  gender: {
    male: "ชาย",
    female: "หญิง",
  },

  primary: "หลัก",
  add: "เพิ่ม",
  addMore: "เพิ่มอีก...",
  preferredLocationsHelp:
    "แท็กแรกจะถูกใช้เป็นสถานที่ที่ต้องการหลักเพื่อความเข้ากันได้กับ backend",
  skillsHelp:
    "ทักษะช่วยเพิ่มคุณภาพการจับคู่พนักงานกับกะและความแม่นยำของคำแนะนำในอนาคต",
  removeItemAria: "ลบ {{item}}",
},      
    },
  },

  /* ===== MINI (WECHAT / DOUBAO UI) ===== */
  mini: {
    title: "ปฏิทินจัดตาราง",
    subtitle: "ประสบการณ์ WeChat mini",

    back: "ย้อนกลับ",
    toggleLanguage: "สลับภาษา",

    tools: "เครื่องมือ",
    close: "ปิด",
    closeToolsSheet: "ปิดแผ่นเครื่องมือ",

    toolsTitle: "เครื่องมือ",
    toolsSubtitle: "การดำเนินการด่วนและจุดเข้า Workspace",

    chooseWeek: "เลือกสัปดาห์",
    chooseWeekDescription: "สลับสัปดาห์และช่วงวันที่จัดตารางปัจจุบัน",

    filters: "ตัวกรอง",
    filtersDescription: "ตรวจสอบตัวกรองพนักงาน outlet และตาราง",

    masterData: "ข้อมูลหลัก",
    masterDataDescription: "เปิด workspace ข้อมูลหลัก",

    insights: "ข้อมูลเชิงลึก",
    insightsDescription: "ตรวจสอบความครอบคลุม ความเสี่ยง และคำแนะนำ",

    scheduleConfig: "การตั้งค่า",
    scheduleConfigDescription: "ตรวจสอบกฎและการตั้งค่าจัดตารางที่ใช้งาน",

    refresh: "รีเฟรช",
    refreshDescription: "โหลดมุมมอง workspace ปัจจุบันใหม่",
  },

  /* ===== MINI DETAIL (WECHAT / DOUBAO UI) ===== */
  miniDetail: {
    title: "รายละเอียดกะ",
    subtitle: "ตรวจสอบคำแนะนำ ความเชื่อมั่น และการดำเนินการถัดไป",

    close: "ปิด",
    closeSheet: "ปิดแผ่นรายละเอียด",

    emptyTitle: "ยังไม่ได้เลือกรายละเอียด",
    emptyDescription: "เลือกกะหรือการ์ดเพื่อตรวจสอบรายละเอียด",

    shiftDetail: "รายละเอียดกะ",
    outlet: "Outlet",
    recommendedWorker: "พนักงานที่แนะนำ",

    aiRecommendation: "คำแนะนำ AI",
    confidence: "ความเชื่อมั่น",
    remarks: "หมายเหตุ",

    keyInsights: "ข้อมูลเชิงลึกสำคัญ",
    constraints: "ข้อจำกัด",

    assign: "จัดสรร",
    swap: "สลับ",
    override: "Override",

    noRecommendation: "ไม่มีคำแนะนำ",
    noRecommendationReason: "ไม่มีเหตุผลคำแนะนำ",
    noInsights: "ไม่มีข้อมูลเชิงลึก",
    noConstraints: "ไม่พบข้อจำกัด",
    notAvailable: "N/A",
  },

  week: {
    this: "สัปดาห์นี้",
    next: "สัปดาห์ถัดไป",
    last: "สัปดาห์ที่แล้ว",
  },

  quickAdd: {
    title: "เพิ่มด่วน",
    subtitle: "สร้างกะ OFF หรือปัญหาวินัยอย่างรวดเร็ว",
    editTitle: "แก้ไขกะ",
    editSubtitle: "อัปเดตกะ หยุด หรือปัญหาวินัยอย่างรวดเร็ว",
    workerSummaryMode: "โหมดเพิ่มด่วน",

    modeLabel: "ประเภท",
    modeShift: "กะ",
    modeOff: "OFF",
    modeDisciplineIssue: "วินัย",

    outletLabel: "Outlet",
    outletRequiredSuffix: "*",
    outletSearchPlaceholder: "ค้นหา outlet ด้วยชื่อหรือรหัส",
    outletNotRequired: "ไม่จำเป็นสำหรับปัญหาวินัย",
    outletDisabledPlaceholder: "ไม่ต้องใช้ Outlet",
    outletSelected: "เลือกแล้ว",

    startLabel: "เวลาเริ่ม",
    endLabel: "เวลาสิ้นสุด",

    durationLabel: "ระยะเวลาด่วน",
    durationHint: "แตะเพื่อเติมเวลาสิ้นสุดอัตโนมัติ",
    duration3: "+3h",
    duration5: "+5h",
    duration7: "+7h",
    duration75: "+7.5h",
    duration8: "+8h",
    duration9: "+9h",
    duration11: "+11h",
    duration12: "+12h",

    remarksLabel: "หมายเหตุ",
    remarksPlaceholder: "หมายเหตุเพิ่มเติม",

    footerHint: "เพิ่มด่วนจะอัปเดตบอร์ดทันที",
    cancelButton: "ยกเลิก",
    saveButton: "บันทึก",
    savingButton: "กำลังบันทึก...",

    validationRequiredSummary: "กรุณากรอกช่องที่จำเป็นให้ครบ",
    validationStartRequired: "ต้องระบุเวลาเริ่ม",
    validationEndRequired: "ต้องระบุเวลาสิ้นสุด",
    validationEndAfterStart: "เวลาสิ้นสุดต้องหลังเวลาเริ่ม",
    validationOutletRequiredForShift: "ต้องระบุ Outlet สำหรับกะ",
    validationSaveFailed: "ไม่สามารถบันทึกได้ตอนนี้ กรุณาลองอีกครั้ง",

    quickBadge: "ด่วน",
    recentLabel: "ล่าสุด",
    recentLoading: "กำลังโหลดล่าสุด...",
    bestMatches: "รายการที่ตรงที่สุด",
    enterBadge: "Enter",
    aiBadge: "AI",
  categoryShift: "กะงาน",
  categoryStandby: "สแตนด์บาย",
  categorySchool: "เรียน",
  categoryOff: "วันหยุด",
  categoryDiscipline: "ปัญหาด้านวินัย",
  },
  quickload: {
exportWhatsapp: "ส่งออก WhatsApp",
exportWhatsappCopied: "คัดลอกแล้ว",

availabilityExport: {
  fullDay: "ได้ทั้งวัน",
  after: "หลัง",
  before: "ก่อน",
  off: "หยุด",
  leave: "ลา",
  school: "เรียน",
  needHelp: "ต้องการความช่วยเหลือ",
},
employmentAll: "พนักงานทั้งหมด",
employmentFullTime: "พนักงานประจำ",
employmentPartTime: "พนักงานพาร์ทไทม์",
workers: "พนักงาน",
outlets: "สาขา",
copyAvailabilityLink: "คัดลอกลิงก์สถานะพร้อมทำงาน",
movingShift: "กำลังย้ายกะ",
    title: "Quick Load",
    month: "เดือน",
    week: "สัปดาห์",
    year: "ปี",
    groupBy: "จัดกลุ่มตาม",
    worker: "พนักงาน",
    outlet: "Outlet",
    allWorkers: "พนักงานทั้งหมด",
    allOutlets: "outlet ทั้งหมด",
    off: "OFF",
    unassigned: "ยังไม่ได้จัดสรร",
    noData: "ไม่มีข้อมูล",
    totalHours: "ชั่วโมงรวม",
    totalShifts: "กะ",
  boardView: "แผนงาน",
  quickLoadView: "ปฏิบัติการ",
clear: "ล้าง",
selected: "เลือกแล้ว",
searchPlaceholder: "ค้นหา...",
availabilityPrefix: "พร้อมทำงาน",
misc: "ช่องว่าง",
availability: "แสดงสถานะพร้อมทำงาน",

responseFilter: "สถานะการตอบ",
responseAll: "ทั้งหมด",
responseResponded: "ตอบแล้ว",
responseNoResponse: "ยังไม่ตอบ",
  },
  copiedBadge: "คัดลอกแล้ว",
  recentUsage: "ใช้แล้ว {count}×",

  deleteSlotConfirm: "soft delete ช่องนี้หรือไม่?",
  deleteSlotSuccess: "ลบช่องแล้ว",
  deleteSlotFailed: "ลบช่องไม่สำเร็จ",
  deleteAction: "ลบ",
  deletingAction: "กำลังลบ...",

  copyPrevWeekFailed: "คัดลอกสัปดาห์ก่อนไม่สำเร็จ",
  copyAllNoWorkers: "ไม่มีพนักงานให้คัดลอก",
  copyAllFailed: "คัดลอกแบบกลุ่มไม่สำเร็จ",

  addShift: "+ กะ",

  quickAddSpecialOff: "OFF",
  quickAddSpecialDisciplineIssue: "ปัญหาวินัย",
  copyWorkerSkippedCount: "ข้าม",
  copyWorkerSuccess: "คัดลอกแล้ว",
  copyWorkerSkipped: "ข้ามทั้งหมด",
  copyWorkerNothing: "ไม่มีอะไรให้คัดลอก",

  copyAllSuccess: "คัดลอกสัปดาห์ก่อนแล้ว",
  copyAllSkipped: "ข้ามทั้งหมด",
  copyAllNothing: "ไม่มีอะไรให้คัดลอก",
  copyAllPartial: "คัดลอกบางส่วน",

  copyProgressLabel: "กำลังใช้ตารางของสัปดาห์ก่อนซ้ำ",
  undoProgressLabel: "กำลังย้อนกลับการเปลี่ยนแปลง",
  undoSuccess: "ย้อนกลับการคัดลอกล่าสุดแล้ว",
  undoPartial: "ย้อนกลับบางส่วน",
  undoFailed: "ย้อนกลับล้มเหลว",
  copyPrevWeek: "คัดลอกสัปดาห์ก่อน",
  copyPrevWeekLoading: "กำลังคัดลอก...",
  copyPrevWeekAll: "คัดลอกสัปดาห์ก่อน (ทั้งหมด)",
  copyPrevWeekAllLoading: "กำลังคัดลอก...",
  copyPrevWeekAllProgress:
    "กำลังคัดลอกสัปดาห์ก่อน... {current} / {total} พนักงาน",
  copyPrevWeekAllSuccess:
    "คัดลอกสัปดาห์ก่อนแล้ว • {copied} ช่อง • ข้าม {skipped}",

  undoCopy: "ย้อนกลับ",
  undoCopyLoading: "กำลังย้อนกลับ...",

  sendWhatsapp: "ส่ง WhatsApp",
mdm: {
  outlets: {
    modal: {
      createTitle: "สร้าง Outlet",
      editTitle: "แก้ไข Outlet",
      eyebrow: "ข้อมูลหลัก Outlet",
      subtitle:
        "ดูแลข้อมูลหลัก LOCATION เพื่อใช้ซ้ำกับ Scheduler, WhatsApp, Payroll และ Control Tower",
      close: "ปิด",
      cancel: "ยกเลิก",
      save: "บันทึก Outlet",
    },

    sections: {
      basic: "ข้อมูลพื้นฐาน",
      location: "ที่อยู่ / ข้อมูลภูมิศาสตร์",
      locationSubtitle: "ที่อยู่ ประเทศ timezone และข้อมูลอ้างอิงไปรษณีย์",
      operating: "ข้อมูลการดำเนินงาน",
      operatingSubtitle: "วันเปิดทำการ ชั่วโมง และช่องการดำเนินงานระดับแถวจาก Excel",
      requirement: "ข้อมูลข้อกำหนด",
      requirementSubtitle:
        "ทักษะ จำนวนคน และหมายเหตุข้อกำหนดจากไฟล์ต้นทาง",
      alias: "ชื่อค้นหาแทน",
    requirementSubtitleMatching:
    "ความชอบ outlet ทักษะ และคุณลักษณะการจับคู่พนักงาน",   
coverage: "ข้อกำหนดความครอบคลุม",
coverageSubtitle: "การตั้งค่าความครอบคลุมกำลังคนสำหรับการปฏิบัติงาน",
    },
coverage: {
          "add": "เพิ่มช่วงงาน",
          "remove": "ลบ",
          "startTime": "เวลาเริ่ม",
          "endTime": "เวลาสิ้นสุด",
          "skill": "ทักษะ",
          "gender": "ข้อกำหนดเพศ",
          "requiredWorkers": "ความต้องการพนักงาน",
          "days": "วันทำการ",
          "notConfigured": "ยังไม่ได้ตั้งค่าความต้องการกำลังคน",
          "selectSkill": "เลือกทักษะ",
},
    fields: {
      outletName: "ชื่อ Outlet",
      outletId: "รหัส Outlet",
      status: "สถานะ",
      rawName: "ชื่อดิบ",
      country: "ประเทศ",
      timeZone: "Timezone",
      postalCode: "รหัสไปรษณีย์",
      postalLabel: "ป้ายไปรษณีย์",
      address: "ที่อยู่",
      operatingDays: "วันเปิดทำการ",
      startTime: "เวลาเริ่ม",
      endTime: "เวลาสิ้นสุด",
      operatingSlots: "ช่องเวลาการดำเนินงาน",
      requiredWorkers: "จำนวนพนักงานที่ต้องการ",
      requiredSkill: "ทักษะที่ต้องการ",
      requiredSkills: "ทักษะที่ต้องการ",
      genderRequirement: "ข้อกำหนดเพศ",
      rawRequirementNotes: "หมายเหตุข้อกำหนดดิบ",
      searchAliases: "ชื่อค้นหาแทน",
outlet: "สาขา",
start: "เริ่ม",
end: "สิ้นสุด",
days: "วัน",
skill: "ทักษะ",
    },

    placeholders: {
      address: "ตัวอย่าง: 19 Purvis St, Singapore 188598",
      requiredSkill: "ตัวอย่าง: DW",
      requiredSkills: "DW, KH, CS",
      operatingDays: "จันทร์-อาทิตย์",
      genderRequirement: "ชายและหญิง",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM, Chin Chin, ชื่อร้านอาหาร",
      operatingSlots: "วันจันทร์ถึงวันอาทิตย์ | 10:00-22:00 | DW | ชายและหญิง",
      rawRequirementNotes:
        "ล้างจาน แคชเชียร์ ข้อกำหนดชาย/หญิง",
      typeSkill: "พิมพ์ทักษะแล้วกด Enter",
      addAnotherSkill: "เพิ่มทักษะอื่น",
    },

    hints: {
      lockedInEditMode: "ล็อกในโหมดแก้ไข",
      preserveExcelRows: "รักษาความหมายระดับแถวของ Excel",
      numberOnly: "ใช้เฉพาะเมื่อค่าเป็นตัวเลข",
      freeTextFromExcel: "ข้อความอิสระเพื่อรองรับค่า Excel",
      skillsImproveMatching: "ใช้เพื่อคุณภาพการจับคู่ตาราง",
    },

    footer: {
      createHint: "สร้างโปรไฟล์ outlet ที่ชัดเจนก่อนนำไปใช้ซ้ำในการจัดตาราง",
      editHint: "การเปลี่ยนแปลงจะอัปเดตโปรไฟล์หลักของ outlet",
    },
    table: {
      outlet: "Outlet",
      address: "ที่อยู่",
      operating: "การดำเนินงาน",
      requirement: "ข้อกำหนด",
      status: "สถานะ",
      actions: "การดำเนินการ",
    },
    help: {
  skills:
    "ทักษะช่วยเพิ่มคุณภาพการจับคู่พนักงานกับ outlet และความแม่นยำของคำแนะนำในอนาคต",
},

  },

  status: {
    active: "ใช้งาน",
    inactive: "ไม่ใช้งาน",
  },

  country: {
    sg: "สิงคโปร์",
    my: "มาเลเซีย",
    cn: "จีน",
  },

  timezone: {
    sg: "Asia/Singapore",
    my: "Asia/Kuala_Lumpur",
    cn: "Asia/Shanghai",
  },

  gender: {
    any: "ใดก็ได้",
    male: "ชาย",
    female: "หญิง",
  },

  skills: {
    dw: "ล้างจาน",
    kh: "ผู้ช่วยครัว",
    cc: "ทำความสะอาดร้านกาแฟ",
    sc: "พนักงานบริการ",
    gw: "ล้างแก้ว",
  },

},
runtime: {
  liveRuntime: "รันไทม์สด",
  title: "การประสานงานรันไทม์",
  updatedJustNow: "อัปเดตเมื่อสักครู่",
  awaiting: "รอการตอบกลับ",
  accepted: "ตอบรับแล้ว",
  rejected: "ปฏิเสธแล้ว",
  sent: "ส่งแล้ว",
  offline: "ออฟไลน์",
  noResponse: "ไม่มีการตอบกลับ",
  noWorkersFound: "ไม่พบพนักงาน",
  off: "หยุด",
  workedThisWeek: "ชั่วโมงทำงานสัปดาห์นี้",
  searchWorker: "ค้นหาพนักงาน...",
  unknownOutlet: "ไม่ทราบสาขา",
  today: "วันนี้",
  selected: "เลือกแล้ว",
  clear: "ล้าง",
  
  filterLabels: {
    outlet: "สาขา",
    type: "ประเภท",
    workers: "พนักงาน",
  },
  filters: {
    pt: "PT",
    ft: "FT",
    floater: "พนักงานลอยตัว",
    awaiting: "รอการตอบกลับ",
    rejected: "ปฏิเสธแล้ว",
    all: "ทั้งหมด",
    accepted: "ตอบรับแล้ว",
  },
  notifyState: {
    sendable: "พร้อมส่ง",
    pending: "รอการตอบกลับ",
    accepted: "ตอบรับแล้ว",
    unavailable: "ไม่พร้อมใช้งาน",
  },
  tabs: {
    runtime: "รันไทม์",
    staffing: "กำลังคน",
  },
  workerType:{
    fullTime:"ประจำ",
    partTime:"พาร์ท",
    floater:"ลอย",
    workPermit:"ใบงาน",
    relief:"แทน",
  },

},

shiftAction: {
  title: "การจัดการกะ",
  subtitle: "ตรวจสอบและจัดการการตอบกลับของพนักงาน",
  waitingForWorkerResponse: "รอการตอบกลับจากพนักงาน",
  waitingForWorkerResponseHelp: "ส่งการแจ้งเตือน WhatsApp แล้ว กำลังรอการตอบกลับจากพนักงาน",
  workerConfirmed: "พนักงานยืนยันแล้ว",
  workerConfirmedHelp: "พนักงานได้ยืนยันกะนี้ผ่าน WhatsApp แล้ว",
  readyToNotify: "พร้อมแจ้งเตือน",
  readyToNotifyHelp: "การมอบหมายพร้อมสำหรับการแจ้งเตือนพนักงาน",
  retryingWorkerResponse: "กำลังส่งคำขอใหม่",
  retryingWorkerResponseHelp: "กำลังส่ง WhatsApp ใหม่หลังจากความพยายามก่อนหน้าล้มเหลว",
  attempt: "ครั้งที่",
  attemptOf: "ครั้งที่ {current} จาก {total}",
  noAttempt: "ยังไม่มีการส่ง",
  pending: "รอดำเนินการ",
  confirmed: "ยืนยันแล้ว",
  ready: "พร้อม",
  retrying: "กำลังลองใหม่",
  unknown: "ไม่ทราบ",
  acceptShift: "รับกะ",
  acceptShiftHelp: "ยืนยันพนักงานสำหรับกะนี้",
  rejectShift: "ปฏิเสธกะ",
  rejectShiftHelp: "พนักงานไม่พร้อมทำงาน",
  resendMessage: "ส่งข้อความอีกครั้ง",
  replaceWorker: "เปลี่ยนพนักงาน",
  replaceWorkerHelp: "เลือกพนักงานคนอื่นที่มีคุณสมบัติเหมาะสมเพื่อแทนที่การมอบหมายปัจจุบัน",
  replaceWorkerExpandedHelp: "การเลือกพนักงานใหม่จะเปลี่ยนการมอบหมายปัจจุบัน",
  expand: "ขยาย",
  close: "ปิด",
  expanded: "ขยายแล้ว",
  collapsed: "ย่อแล้ว",
  cancelReplace: "ยกเลิกการเปลี่ยน",
  replacingCurrentWorker: "กำลังเปลี่ยน (พนักงานปัจจุบัน)",
  bestMatch: "ตรงที่สุด",
  recommended: "แนะนำ",
  available: "พร้อมทำงาน",
  score: "คะแนน",
  closestMatchToRoleSkills: "ตรงกับบทบาทและทักษะมากที่สุด",
  availableForEntireShift: "พร้อมทำงานตลอดกะ",
  selectAsReplacement: "เลือกเป็นผู้แทน",
  alternativeWorkers: "พนักงานทางเลือก",
  blockedWorkers: "พนักงานที่ถูกบล็อก",
  select: "เลือก",
  viewAllAlternatives: "ดูทางเลือกทั้งหมด {count} คน",
  viewAllBlocked: "ดูทั้งหมด {count} คนที่ถูกบล็อก",
  shiftTimeline: "ไทม์ไลน์กะ",
  planned: "วางแผนแล้ว",
  assigned: "มอบหมายแล้ว",
  whatsappSent: "ส่ง WhatsApp แล้ว",
  waitingForResponse: "รอการตอบกลับ",
  now: "ขณะนี้",
  accepted: "ยอมรับแล้ว",
  completed: "เสร็จสิ้น",
  currentAssignment: "การมอบหมายปัจจุบัน",
  currentWorker: "พนักงานปัจจุบัน",
  shiftContext: "บริบทของกะ",
  outlet: "สาขา",
  role: "ตำแหน่ง",
  date: "วันที่",
  time: "เวลา",
  slotId: "รหัสกะ",
  zone: "โซน",
  actionsInfo: "ข้อมูลการดำเนินการ",
  maxAttempts: "จำนวนครั้งสูงสุด",
  currentAttempt: "ครั้งปัจจุบัน",
  dispatchState: "สถานะการส่ง",
  allowedActions: "การดำเนินการที่อนุญาต",
  assignedBy: "มอบหมายโดย",
  lastUpdated: "อัปเดตล่าสุด",
  auditTrail: "ประวัติการตรวจสอบ",
  viewAll: "ดูทั้งหมด",
  whatsappSentAttempt: "ส่ง WhatsApp แล้ว (ครั้งที่ {attempt})",
  assignedToWorker: "มอบหมายให้ {worker}",
  manualSlotCreated: "สร้างกะด้วยตนเอง",
  bySystem: "โดยระบบ",
  bySupervisor: "โดยหัวหน้างาน",
  removeShift: "ลบกะ",
  removeShiftHelp: "ลบกะนี้ออกจากตาราง",
  tip: "การรับ / ปฏิเสธ จะอัปเดตกะโดยอัตโนมัติตามการดำเนินการของคุณ",
  searchWorkerPlaceholder: "ค้นหารหัสพนักงาน ชื่อ นายจ้าง หรือประเภทใบอนุญาต...",
  completedAutoRemark: "ถูกทำเครื่องหมายว่าเสร็จสิ้นโดยอัตโนมัติหลังเวลาสิ้นสุดกะ",
  needsSupervisorFollowUp: "ต้องติดตามโดยหัวหน้างาน",
  needsSupervisorFollowUpHelp: "กะนี้ต้องได้รับการตรวจสอบจากหัวหน้างานก่อนดำเนินการต่อ",
  workerRejected: "พนักงานปฏิเสธ",
  workerRejectedHelp: "พนักงานปฏิเสธการมอบหมายนี้ ต้องมีการติดตามโดยหัวหน้างาน",
  alreadyNotified: "แจ้งแล้ว",
  alreadyNotifiedHelp: "มีการแจ้งพนักงานเกี่ยวกับการมอบหมายนี้แล้ว",
  actionUnavailable: "ไม่สามารถดำเนินการได้",
  actionUnavailableHelp: "การดำเนินการนี้ถูกบล็อกโดยกฎการส่งงาน",
  dispatchUnavailable: "ไม่สามารถส่งงานได้",
  dispatchUnavailableHelp: "สถานะการส่งงานไม่พร้อมใช้งานสำหรับการมอบหมายนี้",
  needsReview: "ต้องตรวจสอบ",
  rejected: "ปฏิเสธแล้ว",
  alreadyNotifiedBadge: "แจ้งแล้ว",
  blocked: "ถูกบล็อก",
  notCompleted: "ยังไม่เสร็จ",
  offDisplayOnly: "วันหยุด",
  offDisplayOnlyHelp: "นี่คือกะ OFF สำหรับแสดงผลเท่านั้น",
  offDisplayOnlyBadge: "OFF",
  displayOnly: "แสดงผลเท่านั้น",
  displayOnlyBadge: "แสดงผลเท่านั้น",
  displayOnlyShift: "กะแสดงผลเท่านั้น",
  displayOnlyShiftHelp: "กะนี้ไม่จำเป็นต้องให้พนักงานตอบกลับ",
},
};

export default scheduler;