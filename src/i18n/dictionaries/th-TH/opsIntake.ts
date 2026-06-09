const opsIntake = {
  title: "ศูนย์สถานการณ์",
  subtitle: "ตรวจสอบสถานการณ์การดำเนินงานที่ต้องได้รับการตรวจสอบหรือดำเนินการ",

  queue: {
    title: "คิวการตรวจสอบ",
    empty: "ไม่พบกรณีการตรวจสอบ",
    loading: "กำลังโหลดกรณีการตรวจสอบ...",
    error: "ไม่สามารถโหลดกรณีการตรวจสอบได้",
    allCases: "ทุกกรณี",
    quality: "คุณภาพ",
    performance: "ประสิทธิภาพ",
    caseCount: "{count} กรณี",
  },

  filters: {
    plant: "โรงงาน",
    domain: "โดเมน",
    status: "สถานะ",
    issueType: "ประเภทปัญหา",
    all: "ทั้งหมด",
    clear: "ล้างตัวกรอง",
  },

  actions: {
    refresh: "รีเฟรช",
    save: "บันทึก",
    resolve: "แก้ไขแล้ว",
    reject: "ปฏิเสธ",
    generateMissingCases:
      "สร้างกรณีการตรวจสอบที่ขาดหาย",
    loadMore: "โหลดเพิ่มเติม",
    close: "ปิด",
  },

  fields: {
    caseId: "รหัสกรณี",
    component: "องค์ประกอบ",
    domain: "โดเมน",
    plant: "โรงงาน",
    issueType: "ประเภทปัญหา",
    severity: "ระดับความรุนแรง",
    status: "สถานะ",
    validationNotes: "หมายเหตุการตรวจสอบ",
    resolutionSummary: "สรุปผลการแก้ไข",
    assignedTo: "ผู้รับผิดชอบ",
    assignedGroup: "กลุ่มที่รับผิดชอบ",
    evidenceSnapshot: "หลักฐานอ้างอิง",
    sourceTraceability: "ข้อมูลการติดตามแหล่งที่มา",
    sourceEntity: "แหล่งข้อมูล",
    sourcePk: "PK แหล่งข้อมูล",
    sourceSk: "SK แหล่งข้อมูล",
    createdAt: "สร้างเมื่อ",
    createdBy: "สร้างโดย",
    updatedAt: "อัปเดตเมื่อ",
    updatedBy: "อัปเดตโดย",
    resolvedAt: "แก้ไขเมื่อ",
    resolvedBy: "แก้ไขโดย",
  },

  status: {
    open: "เปิด",
    inReview: "กำลังตรวจสอบ",
    resolved: "แก้ไขแล้ว",
    rejected: "ปฏิเสธ",
  },

  severity: {
    low: "ต่ำ",
    medium: "ปานกลาง",
    high: "สูง",
    critical: "วิกฤต",
  },

  domain: {
    quality: "คุณภาพ",
    performance: "ประสิทธิภาพ",
  },

  empty: {
    noSelection: "กรุณาเลือกกรณีการตรวจสอบ",
    noEvidence: "ไม่มีข้อมูลหลักฐาน",
    noSource: "ไม่มีข้อมูลการติดตามแหล่งที่มา",
  },

  messages: {
    saved: "อัปเดตกรณีการตรวจสอบเรียบร้อยแล้ว",
    resolved: "แก้ไขกรณีการตรวจสอบเรียบร้อยแล้ว",
    generated:
      "สร้างกรณีการตรวจสอบที่ขาดหายเรียบร้อยแล้ว",
  },
};

export default opsIntake;