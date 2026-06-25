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
      MISSING_STANDARD_UPH: "ไม่มีค่า UPH มาตรฐาน",
      ERP_MAPPING_REVIEW_REQUIRED: "ต้องตรวจสอบการแมป ERP",
      LOW_MAPPING_CONFIDENCE: "ความเชื่อมั่นในการแมปต่ำ",
      QUALITY_REASON_REQUIRED: "ต้องระบุเหตุผลด้านคุณภาพ",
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
      selectedCase: "กรณีที่เลือก",
    },

    actions: {
      refresh: "รีเฟรช",
      loadMore: "โหลดเพิ่มเติม",
      clearFilters: "ล้างตัวกรอง",
      generatePerformanceCases: "สร้างเคสตรวจสอบประสิทธิภาพ",
      generating: "กำลังสร้าง...",
    },

    performance: {
      inlineFix: "แก้ไขประสิทธิภาพ",
      enterUph: "กรอก UPH",
      previewPerformance: "ตัวอย่างประสิทธิภาพ",
      applyScope: "ขอบเขตการใช้",
      scopeGroup: "ผลิตภัณฑ์ + กระบวนการ + ศูนย์งาน",
      scopeMo: "เฉพาะ PO นี้",
      affectedCases: "กรณีที่ได้รับผล",
      apply: "ยืนยันและแทนที่",
      resolutionGroup:
        "ยืนยันค่า UPH มาตรฐานสำหรับกลุ่มผลิตภัณฑ์ / กระบวนการ / ศูนย์งานแล้ว",
      resolutionMo: "ยืนยันค่า UPH มาตรฐานสำหรับ PO นี้แล้ว",
    },
  },
};

export default controlTowerValidationQueue;
