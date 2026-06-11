const controlTowerValidationGuide = {
  qualityValidationGuide: "คู่มือการตรวจสอบคุณภาพ",

  qualityValidationStep1Title: "1. เลือกศูนย์งานหรือผลิตภัณฑ์",
  qualityValidationStep1Description:
    "เลือกศูนย์งานจากตารางการตรวจสอบ และขยายเพื่อวิเคราะห์ผลิตภัณฑ์เฉพาะ",

  qualityValidationStep2Title: "2. ใช้ตัวกรองการตรวจสอบ",
  qualityValidationStep2Description:
    "ตัวกรองเพิ่มเติมประกอบด้วยช่วงวันที่และใบสั่งผลิต (PO) เพื่อจำกัดขอบเขตการตรวจสอบ",

  qualityValidationStep3Title: "3. ตรวจสอบหลักฐานการติดตาม",
  qualityValidationStep3Description:
    "ตรวจสอบเปอร์เซ็นต์คุณภาพ ปริมาณ OK ปริมาณ NG รายงาน MES ใบสั่งผลิต และข้อมูลดิบจาก MES",

  qualityValidationStep4Title: "4. ตรวจสอบกับ MES",
  qualityValidationStep4Description:
    "เปรียบเทียบสรุปใบสั่งผลิต ข้อมูลดิบจาก MES และข้อมูล CSV ที่ส่งออก",

  qualityValidationStep5Title: "5. ส่งออกเพื่อการตรวจสอบ",
  qualityValidationStep5Description:
    "ส่งออกหลักฐานจาก MES เป็น CSV เพื่อใช้ในการตรวจสอบด้วย Excel การทบทวนทางวิศวกรรม และการตรวจสอบภายใน",

  qualityFormulaTitle: "สูตรคุณภาพ",
  qualityFormulaDescription:
    "คุณภาพ (%) = ปริมาณ OK ÷ (ปริมาณ OK + ปริมาณ NG) × 100",

  performanceValidationGuide: "คู่มือการตรวจสอบประสิทธิภาพ",

  performanceValidationStep1Title: "1. เลือกศูนย์งานหรือ PO",
  performanceValidationStep1Description:
    "เลือกศูนย์งานจากตารางประสิทธิภาพ และใช้การค้นหา PO เพื่อตรวจสอบใบสั่งผลิตเฉพาะ",

  performanceValidationStep2Title: "2. ใช้ตัวกรองประสิทธิภาพ",
  performanceValidationStep2Description:
    "ใช้ช่วงวันที่และใบสั่งผลิต (PO) เพื่อกรองข้อมูลหลักฐานด้านประสิทธิภาพ",

  performanceValidationStep3Title: "3. ตรวจสอบหลักฐาน HMLV",
  performanceValidationStep3Description:
    "ตรวจสอบผลผลิตจริง Standard UPH เวลาการผลิตตามมาตรฐาน เวลาทำงาน และเปอร์เซ็นต์ประสิทธิภาพ",

  performanceValidationStep4Title: "4. ตรวจสอบ Standard UPH หรือ Cycle Time",
  performanceValidationStep4Description:
    "ยืนยันว่าผลิตภัณฑ์หรือใบสั่งผลิตมีค่า Standard UPH หรือ Cycle Time ที่ถูกต้อง",

  performanceValidationStep5Title: "5. ส่งออกเพื่อการตรวจสอบ",
  performanceValidationStep5Description:
    "ส่งออกหลักฐานหรือสร้างกรณีตรวจสอบเมื่อข้อมูลผลผลิต เวลาทำงาน หรือมาตรฐานไม่ตรงกับข้อมูล MES หรือ ERP",

  performanceFormulaTitle: "สูตรประสิทธิภาพ HMLV",
  performanceFormulaDescription:
    "ประสิทธิภาพ (%) = เวลาการผลิตตามมาตรฐาน ÷ เวลาทำงาน × 100 โดย เวลาการผลิตตามมาตรฐาน = Σ(ผลผลิตจริง ÷ Standard UPH)",
};

export default controlTowerValidationGuide;
