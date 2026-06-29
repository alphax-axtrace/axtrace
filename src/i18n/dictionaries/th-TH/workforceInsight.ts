/* ======================================================================
   src/i18n/dictionaries/th-TH/workforceInsight.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-09
   - ADD: Thai localization for workforce insight dictionary
   - KEEP: full 1-1 structure parity with en/workforceInsight.ts
   ====================================================================== */

const workforceInsight = {
  title: "ข้อมูลเชิงลึกแรงงาน",
  subtitle: "มุมมองการปฏิบัติการของประสิทธิภาพแรงงาน",

  weekLabel: "สัปดาห์ของ {{date}}",
  dataSource: "อ้างอิงจาก snapshot ของ scheduler",
  loading: "กำลังโหลดข้อมูลเชิงลึกแรงงาน...",

  banner: {
    expand: "ขยาย",
    hide: "ซ่อน",
  },

  filters: {
    worker: "พนักงาน",
    allWorkers: "พนักงานทั้งหมด",
    searchWorker: "ค้นหาพนักงาน",

    outlet: "สาขา",
    allOutlets: "สาขาทั้งหมด",
    searchOutlet: "ค้นหาสาขา",

    selected: "เลือกแล้ว",
    available: "พร้อมใช้",

    employmentAll: "ประเภทการจ้างงานทั้งหมด",
    fullTime: "พนักงานประจำ",
    partTime: "พนักงานพาร์ทไทม์",

    active: "ใช้งานอยู่",
    inactive: "ไม่ใช้งาน",
    statusAll: "สถานะทั้งหมด",

    sortScoreHigh: "คะแนนสูงสุด",
    sortScoreLow: "คะแนนต่ำสุด",
    sortNameAsc: "ชื่อ A–Z",
    sortNameDesc: "ชื่อ Z–A",

    disciplineActive: "เปิดใช้ตัวกรองวินัย",
    attentionActive: "เปิดใช้ตัวกรองต้องติดตาม",
    watchActive: "เปิดใช้ตัวกรองเฝ้าดู",
  },

  kpi: {
    workers: "พนักงาน",
    hours: "ชั่วโมง",
    shifts: "กะ",
    avgHours: "ชั่วโมงเฉลี่ย / กะ",
    discipline: "วินัย",
    attention: "ต้องให้ความสนใจ",
    watch: "เฝ้าระวัง",

    workersHint: "จำนวนพนักงานที่ใช้งานในสัปดาห์ที่เลือก",
    hoursHint: "จำนวนชั่วโมงการทำงานที่มีประสิทธิภาพทั้งหมด",
    shiftsHint: "จำนวนกะที่มอบหมายทั้งหมด",
    avgHoursHint: "จำนวนชั่วโมงเฉลี่ยต่อกะ",
    disciplineHint: "เหตุการณ์ที่เกี่ยวข้องกับวินัย",
    attentionHint: "พนักงานที่ต่ำกว่าเกณฑ์เสถียรภาพ",
    watchHint: "พนักงานที่ต้องติดตามใกล้ชิด",
  },

  rankingTitle: "อันดับพนักงาน",

  table: {
    worker: "พนักงาน",
    hours: "ชั่วโมง",
    shifts: "กะ",
    discipline: "วินัย",
    score: "คะแนน",
  },

  drawer: {
    traceTitle: "การตรวจสอบย้อนกลับของกะ",
    productivity: "ประสิทธิภาพการทำงาน",
    utilization: "การใช้งาน",
    stability: "เสถียรภาพ",
    disciplinePenalty: "บทลงโทษด้านวินัย",
    status: "สถานะ",

    workerDetail: "รายละเอียดพนักงาน",
    totalHours: "จำนวนชั่วโมงทั้งหมด",
    totalShifts: "จำนวนกะทั้งหมด",
    finalScore: "คะแนนสุดท้าย",

    scoreBreakdownTitle: "รายละเอียดคะแนน",
    scoreBreakdownSubtitle:
      "คะแนนนี้คำนวณจากผลงาน การใช้งาน ความสม่ำเสมอ และผลกระทบด้านวินัย",

    productivityHint: "วัดผลงานจากชั่วโมงการทำงานและกะที่เสร็จสมบูรณ์",
    utilizationHint: "สะท้อนระดับการถูกจัดใช้งานของพนักงานในสัปดาห์ที่เลือก",
    stabilityHint: "ให้รางวัลกับการจัดตารางที่สม่ำเสมอในจำนวนสาขาที่น้อยกว่า",
    disciplinePenaltyHint: "หักคะแนนเมื่อมีการบันทึกเหตุการณ์ด้านวินัย",

    disciplineAlertTitle: "ตรวจพบปัญหาด้านวินัย",
    disciplineAlertSubtitle:
      "สิ่งนี้ส่งผลต่อคะแนนการปฏิบัติการและความน่าเชื่อถือของพนักงาน",
    disciplineAlertHint: "ตรวจสอบรูปแบบการเข้างานและติดตามหากเกิดซ้ำ",
    statusReasonDiscipline: "เกิดจากปัญหาด้านวินัย",

    howScoringWorksTitle: "วิธีการคำนวณคะแนน",
    formulaTitle: "สูตร",
    howScoringWorksProductivity:
      "ชั่วโมงการทำงานที่มีประสิทธิภาพมีส่วนได้สูงสุด 50 คะแนน",
    howScoringWorksUtilization:
      "แต่ละกะที่มีประสิทธิภาพให้ 2 คะแนน สูงสุดไม่เกิน 25 คะแนน",
    howScoringWorksStability:
      "เสถียรภาพเริ่มต้นที่ 15 คะแนน และจะลดลงเมื่อพนักงานถูกกระจายไปหลายสาขา",
    howScoringWorksDiscipline: "แต่ละเหตุการณ์ด้านวินัยหัก 5 คะแนน",

    statusStable: "เสถียร",
    statusWatch: "เฝ้าระวัง",
    statusAttention: "ต้องให้ความสนใจ",

    traceCount: "{{count}} กะ",
    traceCountSuffix: "กะ",
    impact: "ผลกระทบ",
  },

  insights: {
    summary: "มีการมอบหมาย {{shifts}} กะให้กับพนักงานที่ใช้งาน {{workers}} คน",

    sections: {
      topPerformer: "ผู้มีผลงานสูงสุด",
      statusMix: "ภาพรวมสถานะ",
      discipline: "วินัย",
      shiftLoad: "ภาระงานกะ",
      recommendation: "คำแนะนำ",
    },

    topPerformerDesc:
      "{{name}} มีคะแนนนำสูงสุดที่ {{score}} และทำงาน {{hours}} ชั่วโมง",

    statusMixDesc:
      "{{stable}} เสถียร, {{watch}} เฝ้าระวัง, {{attention}} ต้องให้ความสนใจ",

    disciplineDesc: "ไม่มีเหตุการณ์ด้านวินัยในสัปดาห์ปัจจุบัน",

    disciplineDescWithCount:
      "พบเหตุการณ์ด้านวินัย {{count}} รายการในสัปดาห์ปัจจุบัน",

    shiftLoadDesc:
      "มีการมอบหมาย {{count}} กะ โดยเฉลี่ย {{avg}} ชั่วโมงต่อกะ และบันทึกทั้งหมด {{total}} ชั่วโมง",

    noTopPerformer: "ไม่มีข้อมูลผู้มีผลงานสูงสุด",

    recommendationAttention:
      "ตรวจสอบพนักงาน {{count}} คนที่อยู่ในสถานะต้องให้ความสนใจก่อน",

    recommendationHighLoad:
      "พนักงาน {{count}} คนมีภาระงานสูง ควรพิจารณาปรับสมดุลการจัดสรรในอนาคต",

    recommendationUnderUtilized:
      "พนักงาน {{count}} คนอาจถูกใช้งานต่ำกว่าศักยภาพ ควรพิจารณาปรับการกระจายงาน",

    recommendationHealthy: "ภาพรวมการกระจายแรงงานดูสมดุลและเหมาะสม",
  },
};

export default workforceInsight;
