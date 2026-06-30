/* ======================================================================
   src/i18n/dictionaries/th-TH/workspace.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-09
   - ADD: Thai localization for workspace dictionary
   - KEEP: full 1-to-1 key parity with en/workspace.ts
   - KEEP: shared workspace / shell terminology alignment
   ====================================================================== */

const workspace = {
  /* ===== SHARED ===== */
  confidence: "ความเชื่อมั่น",
  executiveSummary: "สรุปสำหรับผู้บริหาร",
  findings: "ข้อค้นพบ",
  nextActions: "การดำเนินการถัดไป",
  viewGeneratedJson: "ดู JSON ที่สร้างขึ้น",
  hideGeneratedJson: "ซ่อน JSON ที่สร้างขึ้น",
  noFindingsReturned: "ไม่มีข้อค้นพบที่ส่งกลับ",
  mobileDesktopJsonHint:
    "การ์ดบนมือถือสำหรับหน้าจอขนาดเล็ก • ตารางเต็มบนเดสก์ท็อป • มี JSON ด้านล่าง",
  computing: "กำลังประมวลผล…",

  /* ===== ASSET ===== */
  assetAgentOutput: "ผลลัพธ์เอเจนต์สินทรัพย์",
  prompt: "คำสั่ง",
  revenueExposure: "ความเสี่ยงด้านรายได้",
  exposure: "ความเสี่ยง",
  opportunityValue: "มูลค่าโอกาส",
  opportunity: "โอกาส",
  generateOutreachEmail: "สร้างอีเมลติดต่อ",
  createServiceSchedule: "สร้างตารางบริการ",
  exportCsv: "ส่งออก CSV",
  expiringUnder6m: "หมดอายุใน < 6 เดือน",
  atRiskCustomers: "ลูกค้าที่มีความเสี่ยง",
  potentialValue: "มูลค่าที่เป็นไปได้",
  dataConfidence: "ความเชื่อมั่นของข้อมูล",
  installedAssetsNearExpiry: "สินทรัพย์ที่ติดตั้งใกล้หมดอายุ",
  inventoryItemsAging: "สินค้าคงคลังที่ค้างนาน",
  asset: "สินทรัพย์",
  customer: "ลูกค้า",
  country: "ประเทศ",
  model: "รุ่น",
  install: "ติดตั้ง",
  warrantyExpiry: "หมดประกัน",
  lastService: "บริการล่าสุด",
  sku: "SKU",
  qty: "จำนวน",
  aging: "อายุคงคลัง",
  agingDays: "จำนวนวันที่ค้าง",
  unitCost: "ต้นทุนต่อหน่วย",
  stockValue: "มูลค่าสต็อก",

  /* ===== SCHEDULER ===== */
  week: "สัปดาห์",
  unassigned: "ยังไม่ได้มอบหมาย",
  filled: "เติมครบ",
  totalSlots: "จำนวนสล็อตทั้งหมด",
  unassignedSlotsSample: "สล็อตที่ยังไม่ได้มอบหมาย (ตัวอย่าง)",
  openBoardInspectAssign: "เปิดบอร์ด → ตรวจสอบ → มอบหมายเพื่อปิดช่องว่าง",
  noUnassignedListReturned: "ไม่มีรายการที่ยังไม่ได้มอบหมาย",
  topRuleConflicts: "ความขัดแย้งของกฎหลัก",
  ruleConflictsHint: "ตัวบล็อกที่พบบ่อยจากผลลัพธ์ scheduler",
  blocker: "ตัวบล็อก",
  affected: "ได้รับผลกระทบ",
  noBlockersReturned: "ไม่มีตัวบล็อกที่ส่งกลับ",
  openBoard: "เปิดบอร์ด",
  showGapsNextWeek: "แสดงช่องว่างสัปดาห์หน้า",
  inspectConflicts: "ตรวจสอบความขัดแย้ง",
  autofillWithFairness: "เติมอัตโนมัติอย่างยุติธรรม",

  /* ===== TRACEY / FALLBACK NARRATIVE ===== */
  executionInProgress: "กำลังดำเนินการ",
  aiTraceabilityInquiry: "การตรวจสอบย้อนกลับของ AI",
  traceyGeneratingDecisionBrief:
    "TRACEY กำลังสร้างสรุปการตัดสินใจที่ตรวจสอบย้อนกลับได้พร้อมการเชื่อมโยงหลักฐาน",
  noDecisionBriefReturned: "ไม่มีสรุปการตัดสินใจที่ส่งกลับ",
  unverifiableAiDecisionsRisk:
    "การตัดสินใจของ AI ที่ไม่สามารถตรวจสอบได้สร้างความเสี่ยงด้านธรรมาภิบาล",
  waitWhileTraceyCompiles:
    "กรุณารอขณะที่ TRACEY รวบรวมหลักฐานและตรวจสอบธรรมาภิบาล",
  adoptStructuredAiTraceability:
    "ใช้การตรวจสอบย้อนกลับ AI แบบมีโครงสร้างก่อนขยายการใช้งานระดับองค์กร",
  collectingEvidence: "กำลังรวบรวมหลักฐาน…",
  checkingPolicyAlignment: "กำลังตรวจสอบความสอดคล้องกับนโยบาย…",
  preparingAuditMetadata: "กำลังเตรียมข้อมูลเมตาสำหรับการตรวจสอบ…",
  improvesAuditDefensibility: "ช่วยเพิ่มความพร้อมสำหรับการตรวจสอบ",
  enablesStructuredEvidenceLinkage: "รองรับการเชื่อมโยงหลักฐานแบบมีโครงสร้าง",
  supportsRegulatoryAlignment: "รองรับความสอดคล้องด้านกฎระเบียบ",
  reducingHallucinationRisk: "กำลังลดความเสี่ยงของ hallucination…",
  validatingConsistency: "กำลังตรวจสอบความสอดคล้อง…",
  detectingContradictions: "กำลังตรวจจับความขัดแย้ง…",
  reducesHallucinationRisk: "ลดความเสี่ยงของ hallucination",
  improvesAccountability: "เพิ่มความรับผิดชอบ",
  enhancesTransparency: "เพิ่มความโปร่งใส",
  preparingCustomerReadyNarrative: "กำลังเตรียมเนื้อหาสำหรับลูกค้า…",
  summarizingBusinessImpact: "กำลังสรุปผลกระทบทางธุรกิจ…",
  generatingTrustScore: "กำลังสร้างคะแนนความน่าเชื่อถือ…",
  buildsStakeholderTrust: "สร้างความเชื่อมั่นให้ผู้มีส่วนได้ส่วนเสีย",
  acceleratesEnterpriseAdoption: "เร่งการนำไปใช้ระดับองค์กร",
  strengthensGovernancePositioning: "เสริมจุดยืนด้านธรรมาภิบาล",

  /* ===== SHARED WORKSPACE / SHELL ===== */
  controlTower: "Control Tower",
  smartFactory: "โรงงานอัจฉริยะ",
  overview: "ภาพรวม",
  attentionView: "ต้องให้ความสนใจ",
  lastUpdated: "อัปเดตล่าสุด",

  access: {
    deniedTitle: "ปฏิเสธการเข้าถึง",
    checking: "กำลังตรวจสอบสิทธิ์การเข้าถึงพื้นที่ทำงาน...",
    provisionedHint: "กรุณาเข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์สำหรับผู้เช่านี้",
    reason: {
      loginRequired: "จำเป็นต้องเข้าสู่ระบบ",
      userNotProvisioned: "บัญชีของคุณยังไม่ได้รับสิทธิ์สำหรับพื้นที่ทำงานนี้",
      userInactive: "บัญชีของคุณถูกปิดใช้งาน",
      tenantMismatch: "บัญชีของคุณไม่ได้อยู่ในผู้เช่านี้",
      accessCheckFailed:
        "ไม่สามารถตรวจสอบสิทธิ์การเข้าถึงพื้นที่ทำงานได้ในขณะนี้",
      default: "คุณไม่มีสิทธิ์เข้าถึงพื้นที่ทำงานนี้",
    },
    actions: {
      retry: "ลองใหม่",
      returnToLogin: "กลับไปหน้าเข้าสู่ระบบ",
    },
  },
};

export default workspace;
