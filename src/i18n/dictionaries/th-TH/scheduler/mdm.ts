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
    basic: {
      outletName: "ชื่อสาขา",
      outletId: "รหัสสาขา",
      status: "สถานะ",
      rawName: "ชื่อดั้งเดิม",
      country: "ประเทศ",
      timeZone: "เขตเวลา",
      postalCode: "รหัสไปรษณีย์",
      postalLabel: "ป้ายรหัสไปรษณีย์",
      address: "ที่อยู่",
      operatingDays: "วันทำการ",
      startTime: "เวลาเริ่ม",
      endTime: "เวลาสิ้นสุด",
      operatingSlots: "ช่วงเวลาทำการ",
      requiredWorkers: "จำนวนพนักงานที่ต้องการ",
      requiredSkill: "ทักษะที่ต้องการ",
      requiredSkills: "ทักษะที่ต้องการ",
      genderRequirement: "ข้อกำหนดด้านเพศ",
      rawRequirementNotes: "หมายเหตุข้อกำหนดเดิม",
      searchAliases: "ชื่อค้นหาเพิ่มเติม",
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
      genderRequirement: "ชาย & หญิง",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM, Chin Chin, ชื่อร้านอาหาร",
      operatingSlots: "จันทร์ถึงอาทิตย์ | 10:00-22:00 | DW | ชาย & หญิง",
      rawRequirementNotes:
        "ล้างจาน, แคชเชียร์, ข้อกำหนดชาย/หญิง",
      typeSkill: "พิมพ์ทักษะแล้วกด Enter",
      addAnotherSkill: "เพิ่มทักษะอื่น",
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

  salary: {
    sectionTitle: "ข้อมูลค่าตอบแทน",
    sectionSubtitle: "ข้อมูลเงินเดือนพนักงานสำหรับระบบเงินเดือน",
    payType: "ประเภทค่าจ้าง",
    hourly: "รายชั่วโมง",
    monthly: "รายเดือน",
    daily: "รายวัน",
    hourlyRate: "อัตราค่าจ้างต่อชั่วโมง",
    dailySalary: "ค่าจ้างรายวัน",
    monthlySalary: "เงินเดือน",
    workDaysPerWeek: "วันทำงาน / สัปดาห์",
    annualLeaveEntitlementDays: "วันลาพักร้อน",
    medicalLeaveEntitlementDays: "วันลาป่วย",
  },

  salaryPlaceholders: {
    hourlyRate: "ตัวอย่าง: 7.50",
    dailySalary: "ตัวอย่าง: 100",
    monthlySalary: "ตัวอย่าง: 2800",
    workDaysPerWeek: "ตัวอย่าง: 6",
    annualLeaveEntitlementDays: "ตัวอย่าง: 7",
    medicalLeaveEntitlementDays: "ตัวอย่าง: 14",
  },
};

export default mdm;