// th-TH
const mdm = {
  outlets: {
    modal: {
      createTitle: "สร้างสาขา",
      editTitle: "แก้ไขสาขา",
      eyebrow: "ข้อมูลหลักสาขา",
      subtitle:
        "จัดการข้อมูลหลัก LOCATION สำหรับ Scheduler, WhatsApp, Payroll และ Control Tower",
      close: "ปิด",
      cancel: "ยกเลิก",
      save: "บันทึกสาขา",
    },

    sections: {
      basic: "ข้อมูลพื้นฐาน",
      location: "ที่อยู่ / ข้อมูลตำแหน่ง",
      locationSubtitle: "ที่อยู่ ประเทศ เขตเวลา และรหัสไปรษณีย์",
      operating: "ข้อมูลการดำเนินงาน",
      operatingSubtitle:
        "วันทำการ เวลาทำการ และช่วงเวลาจากแต่ละแถวใน Excel",
      requirement: "ข้อมูลความต้องการ",
      requirementSubtitle:
        "ทักษะ จำนวนพนักงาน และหมายเหตุจากไฟล์ต้นทาง",
      alias: "ชื่อค้นหาเพิ่มเติม",
      requirementSubtitleMatching:
        "ความชอบสาขา ทักษะ และคุณสมบัติการจับคู่พนักงาน",
      coverage: "ข้อกำหนดการครอบคลุม",
      coverageSubtitle: "การตั้งค่ากำลังคนสำหรับการดำเนินงาน",
    },
    coverage: {
      add: "เพิ่มการครอบคลุม",
      remove: "ลบ",
      startTime: "เวลาเริ่มต้น",
      endTime: "เวลาสิ้นสุด",
      skill: "ทักษะ",
      gender: "ข้อกำหนดเพศ",
      requiredWorkers: "จำนวนพนักงานที่ต้องการ",
      days: "วันทำการ",
      notConfigured: "ยังไม่ได้ตั้งค่าข้อกำหนดการครอบคลุม",
      selectSkill: "เลือกทักษะ",
    },
  },

  status: {
    active: "ใช้งาน",
    inactive: "ไม่ใช้งาน",
  },

  gender: {
    any: "ไม่ระบุ",
    male: "ชาย",
    female: "หญิง",
  },
};

export default mdm;