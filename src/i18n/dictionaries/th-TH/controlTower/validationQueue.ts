const controlTowerValidationQueue = {
  validationQueue: {
    title: "คิวการตรวจสอบ",
    subtitle: "ตรวจสอบกรณีการตรวจสอบที่ต้องได้รับการยืนยันจากผู้ใช้งาน",

    queue: {
      empty: "ไม่พบกรณีการตรวจสอบ",
      loading: "กำลังโหลดกรณีการตรวจสอบ...",
      error: "ไม่สามารถโหลดกรณีการตรวจสอบได้",
      allCases: "ทุกกรณี",
      caseCount: "{count} กรณี",
    },

    stats: {
      all: "ทั้งหมด",
      open: "ยังไม่ได้ดำเนินการ",
      inReview: "กำลังตรวจสอบ",
      resolved: "แก้ไขแล้ว",
      closed: "ปิดแล้ว",
      critical: "วิกฤต",
      high: "สูง",
      medium: "ปานกลาง",
      low: "ต่ำ",
    },

    domain: {
      quality: "คุณภาพ",
      performance: "ประสิทธิภาพ",
      availability: "ความพร้อมใช้งาน",
    },

    status: {
      open: "เปิด",
      inReview: "กำลังตรวจสอบ",
      resolved: "แก้ไขแล้ว",
      closed: "ปิดแล้ว",
    },

    severity: {
      low: "ต่ำ",
      medium: "ปานกลาง",
      high: "สูง",
      critical: "วิกฤต",
    },
    issueType: {
      MISSING_STANDARD_UPH: "ไม่มีการกำหนดค่า UPH มาตรฐาน",
    },
    type: {
      control: "คอนโทรลทาวเวอร์",
      system: "ระบบ",
      finance: "การเงิน",
      ops: "ปฏิบัติการ",
    },

    fields: {
      status: "สถานะ",
      domain: "โดเมน",
      severity: "ระดับความรุนแรง",
      plant: "โรงงาน",
      issueType: "ประเภทปัญหา",
      component: "องค์ประกอบ",
      validationNotes: "หมายเหตุการตรวจสอบ",
      assignedTo: "ผู้รับผิดชอบ",
      createdAt: "สร้างเมื่อ",
      mo: "คำสั่งผลิต",
      product: "ผลิตภัณฑ์",
      workCenter: "ศูนย์งาน",
      process: "กระบวนการ",
      output: "ปริมาณผลผลิต",
      runtime: "เวลาการทำงาน",
      uph: "UPH",
    },

    actions: {
      refresh: "รีเฟรช",
      loadMore: "โหลดเพิ่มเติม",
      clearFilters: "ล้างตัวกรอง",
    },
  },
};

export default controlTowerValidationQueue;
