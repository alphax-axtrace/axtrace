const adminSummary = {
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
    outlets: "สาขา",
    requirements: "ข้อกำหนด",
    availability: "ความพร้อมทำงาน",
    locationSubtitle: "...",
    operatingSubtitle: "...",
    requirementSubtitle: "...",
  },

  workers: {
    id: "รหัส",
    name: "ชื่อ",
    type: "ประเภท",
    zone: "โซน",
    maxHours: "ชั่วโมงสูงสุด",
  },

  outlets: {
    id: "รหัส",
    name: "ชื่อสาขา",
    zone: "โซน",
    halal: "ฮาลาล",
  },

  requirements: {
    outlet: "สาขา",
    dow: "วัน",
    shift: "กะ",
    start: "เริ่ม",
    end: "สิ้นสุด",
    headcount: "จำนวนคน",
  },

  availability: {
    workerId: "รหัสพนักงาน",
    date: "วันที่",
    available: "พร้อมทำงาน",
    preferredShift: "กะที่ต้องการ",
  },

  empty: {
    workers: "ไม่มีข้อมูลพนักงาน",
    outlets: "ไม่มีข้อมูลสาขา",
    requirements: "ไม่มีข้อมูลข้อกำหนด",
    availability: "ไม่มีข้อมูลความพร้อมทำงาน",
  },
};

export default adminSummary;