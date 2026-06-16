const masterData = {
  title: "ข้อมูลหลัก",
  tabs: {
    workers: "พนักงาน",
    outlets: "สาขา",
    requirements: "ข้อกำหนด",
  },
  outlets: {
    title: "ข้อมูลหลักสาขา",
    recordsLoaded: "โหลดข้อมูล LOCATION {{count}} รายการแล้ว",
    addOutlet: "+ เพิ่มสาขา",
    searchPlaceholder: "ค้นหาชื่อหรือรหัสสาขา...",
  },
  requirements: {
    title: "ข้อกำหนด",
    recordsLoaded: "โหลดข้อมูลข้อกำหนด {{count}} รายการแล้ว",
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
    fixedOutlet: "ประจำ",
    floater: "ลอยตัว",
    fourDay: "4 วัน",
    fiveDay: "5 วัน",
    sixDay: "6 วัน",
    columns: {
      workerName: "ชื่อพนักงาน",
      workerId: "รหัสพนักงาน",
      employmentType: "ประเภทการจ้างงาน",
      assignmentMode: "การมอบหมาย",
      workingPackage: "แพ็กเกจ",
      status: "สถานะ",
      preferredLocation: "สาขาที่ต้องการ",
      reliability: "ความน่าเชื่อถือ",
      skills: "ทักษะ",
      actions: "การดำเนินการ",
      worker: "พนักงาน",
      name: "ชื่อ",
      phoneNumber: "เบอร์โทรศัพท์",
      fixedLocation: "สาขาประจำ",
      joinDate: "วันที่เริ่มงาน",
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
      risk: "เสี่ยง",
    },
    languages: {
      en: "อังกฤษ",
      zh: "จีน",
      ms: "มาเลย์",
    },
    outlets: {
      moreCount: "+{{count}}",
      searchPlaceholder: "ค้นหาสาขา...",
      noOutletFound: "ไม่พบสาขา",
      primary: "หลัก",
      noFixedOutlet: "ไม่มีสาขาประจำ",
    },
    searchPlaceholder:
      "ค้นหาจากชื่อพนักงาน รหัส โทรศัพท์ สาขา หรือทักษะ...",
    indexed: "พนักงานที่จัดทำดัชนี",
    filters: {
      title: "ตัวกรอง",
      subtitle: "กรองข้อมูลพนักงานเพื่อให้ตรวจสอบได้เร็วขึ้น",
      apply: "ใช้",

      collapse: "ย่อตัวกรอง",
      expand: "ขยายตัวกรอง",
      employment: "การจ้างงาน",
      status: "สถานะ",
      reliability: "ความน่าเชื่อถือ",
      preferredLocation: "สาขาที่ต้องการ",

      allTypes: "ทุกประเภท",
      fullTime: "เต็มเวลา",
      partTime: "พาร์ทไทม์",

      allStatuses: "ทุกสถานะ",
      allSignals: "ทุกสัญญาณ",
      allLocations: "ทุกสาขา",
      all: "ทั้งหมด"
    },

    quickFilters: {
      title: "ตัวกรองด่วน",
      activeOnly: "ใช้งานเท่านั้น",
      inactiveOnly: "ไม่ใช้งานเท่านั้น",
      riskOnly: "เสี่ยงเท่านั้น",
    },
    reliability: {
      good: "น่าเชื่อถือ",
      warning: "เฝ้าระวัง",
      risk: "เสี่ยง",
    },
    records: {
      title: "ข้อมูลพนักงาน",
      subtitle:
        "ตรวจสอบข้อมูลพนักงาน สิทธิ์ และสัญญาณด้านการกำกับดูแล",
    },
    noSkillsRecorded: "ยังไม่มีการบันทึกทักษะ",
    emptyStates: {
      noWorkersTitle: "ยังไม่มีพนักงาน",
      noWorkersDescription:
        "ยังไม่มีข้อมูลหลักพนักงานสำหรับเทนแนนต์นี้ เพิ่มพนักงานคนแรกเพื่อเริ่มสร้างฐานกำลังคน",
      noMatchingTitle: "ไม่พบพนักงานที่ตรงกัน",
      noMatchingDescription:
        "ไม่พบพนักงานที่ตรงกับคำค้นหาและตัวกรองปัจจุบัน ลองขยายคำค้นหาหรือล้างตัวกรองที่ใช้งานอยู่",
      clearFilters: "ล้างตัวกรอง",
    },
    errors: {
      load: "โหลดข้อมูลพนักงานไม่สำเร็จ",
      save: "บันทึกข้อมูลพนักงานไม่สำเร็จ",
      disable: "ปิดใช้งานพนักงานไม่สำเร็จ",
      requiredNameAndId: "ต้องระบุชื่อพนักงานและรหัสพนักงาน",
      createAvailabilityLinkFailed: "ไม่สามารถสร้างลิงก์เวลาว่างได้",
      availabilityLinkMissing: "ไม่พบลิงก์เวลาว่าง",
      sendAvailabilityRequestFailed: "ไม่สามารถส่งคำขอเวลาว่างได้",
      phoneMissing: "ยังไม่ได้ระบุหมายเลขโทรศัพท์",
    },
    drawer: {
      profile: "โปรไฟล์พนักงาน",
      profileSubtitle:
        "มุมมองรายละเอียดพนักงานแบบมีโครงสร้างสำหรับการกำกับดูแลกำลังคน",
      scheduling: "การจัดตาราง",
      eligible: "มีสิทธิ์จัดตาราง",
      excluded: "ยกเว้นจากการจัดตาราง",
      governance: "การกำกับดูแล",
      skillsRecorded: "ทักษะที่บันทึกไว้",
      profileOverview: "ภาพรวมโปรไฟล์",
      profileOverviewSubtitle:
        "ข้อมูลตัวตนหลักของพนักงานและข้อมูลอ้างอิงสำหรับผู้จัดการ",
      employmentMatching: "การจ้างงานและการจับคู่",
      employmentMatchingSubtitle:
        "คุณสมบัติที่ใช้สำหรับการจัดตำแหน่ง การตรวจสอบของผู้ดูแล และการจับคู่พนักงาน",
      workerId: "รหัสพนักงาน",
      employment: "การจ้างงาน",
      permitType: "ประเภทใบอนุญาต",
      preferredLanguage: "ภาษาที่ต้องการ",
      employer: "นายจ้าง",
      paymentType: "ประเภทการจ่ายเงิน",
      school: "โรงเรียน",
      phone: "โทรศัพท์",
      preferredLocations: "สาขาที่ต้องการ",
      joinDate: "วันที่เริ่มงาน",
      endDate: "วันที่สิ้นสุด",
      gender: "เพศ",
      schedulingStatus: "สถานะการจัดตาราง",
      reliabilityDiscipline: "ความน่าเชื่อถือและวินัย",
      reliabilityScore: "คะแนนความน่าเชื่อถือ",
      reliabilityDisciplineSubtitle:
        "สรุปการกำกับดูแลสำหรับการควบคุมและตรวจสอบกำลังคน",
      complaints: "ข้อร้องเรียน",
      noResponse: "ไม่มีการตอบกลับ",
      attendance: "การเข้างาน",
      notes: "หมายเหตุ",
      notesSubtitle:
        "บันทึกจากผู้จัดการและข้อมูลประกอบสำหรับการจัดการกำลังคน",
      noRemarks: "ยังไม่มีบันทึกจากผู้จัดการ",
      timeline: "ไทม์ไลน์กิจกรรม",
      timelineSubtitle:
        "สัญญาณการกำกับดูแลพนักงานล่าสุดสำหรับให้ผู้จัดการตรวจสอบอย่างรวดเร็ว",
      editWorker: "แก้ไขพนักงาน",
      disabling: "กำลังปิดใช้งาน...",
      disable: "ปิดใช้งาน",
      availability: "ความพร้อมทำงาน",
      availabilitySubtitle: "ความพร้อมทำงานล่าสุดที่พนักงานส่งมา",
      loadingAvailability: "กำลังโหลดความพร้อมทำงาน...",
      noAvailabilitySubmitted: "ยังไม่มีการส่งความพร้อมทำงาน",
    },
    form: {
      fixedAssignments: {
        title: "การมอบหมายประจำ",
        subtitle:
          "กำหนดสาขา กะ และวันทำงานประจำสำหรับพนักงานคนนี้",

        empty: "ยังไม่ได้เพิ่มการมอบหมายประจำ",

        add: "เพิ่มการมอบหมาย",
        remove: "ลบการมอบหมาย",

        fields: {
          outlet: "สาขา",
          shift: "กะ",
          day: "วัน",
          manualTime: "เวลาที่กำหนดเอง",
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
          "ตัวแก้ไขข้อมูลหลักพนักงานแบบมีโครงสร้างสำหรับการจ้างงาน การจับคู่ และความพร้อมด้านการสื่อสาร",
      },

      sections: {
        fixedAssignmentShifts: {
          title: "กะมอบหมายประจำ",
          subtitle:
            "ตั้งค่ากะประจำที่สาขาสำหรับพนักงานเต็มเวลา",
        },
        basic: {
          title: "ข้อมูลพื้นฐาน",
          subtitle: "ข้อมูลตัวตนหลักของพนักงานและการควบคุมของผู้ดูแล",
        },
        employment: {
          title: "ข้อมูลการจ้างงาน",
          subtitle:
            "ข้อมูลการจ้างงาน ใบอนุญาต นายจ้าง และข้อมูลการสื่อสาร",
        },
        matching: {
          title: "ข้อมูลการจับคู่",
          subtitle:
            "สาขาที่ต้องการ ทักษะ และคุณสมบัติสำหรับการจับคู่พนักงาน",
        },
        preferences: {
          title: "การตั้งค่า",
          subtitle: "ความต้องการสาขา ทักษะ และคุณสมบัติในการจับคู่พนักงาน",
        },
        compensation: {
          title: "ข้อมูลค่าตอบแทน",
          subtitle: "ข้อมูลเงินเดือนพนักงานสำหรับระบบเงินเดือน",
        },
        notes: {
          title: "หมายเหตุ",
          subtitle:
            "ข้อมูลบริบทสำหรับผู้จัดการเท่านั้น หมายเหตุการปฏิบัติงาน หรือข้อสังเกตพิเศษ",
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
        joinDate: "วันที่เริ่มงาน",
        endDate: "วันที่สิ้นสุด",
        remarks: "หมายเหตุ",
        skills: "ทักษะ",
        preferredLocations: "สาขาที่ต้องการ",
        preferredLanguage: "ภาษาที่ต้องการ",
        assignmentMode: "โหมดการมอบหมายงาน",
        address: "ที่อยู่ / พื้นที่",
        referral: "ผู้แนะนำ",
        payType: "ประเภทค่าจ้าง",
        hourly: "รายชั่วโมง",
        monthly: "รายเดือน",
        daily: "รายวัน",
        hourlyRate: "อัตราค่าจ้างต่อชั่วโมง",
        dailySalary: "ค่าจ้างรายวัน",
        monthlySalary: "เงินเดือน",
        workingPackage: "รูปแบบการทำงาน",
        annualLeaveEntitlementDays: "วันลาพักร้อน",
        medicalLeaveEntitlementDays: "วันลาป่วย",
        salaryEffectiveDate: "วันที่มีผลของเงินเดือน",
      },

      hints: {
        lockedInEditMode: "ล็อกไว้ในโหมดแก้ไข",
        adminOnly: "แสดงเฉพาะในขั้นตอนผู้ดูแล",
        skillsImproveMatching: "ใช้เพื่อเพิ่มคุณภาพการจับคู่ตารางงาน",
        firstTagPrimary: "แท็กแรกจะเป็นรายการหลัก",
        autoGenerated: "สร้างอัตโนมัติ",
      },

      placeholders: {
        workerName: "กรอกชื่อพนักงาน",
        workerId: "กรอกรหัสพนักงาน",
        permitType: "เลือกประเภทใบอนุญาต",
        employer: "เลือกนายจ้าง",
        paymentType: "เลือกประเภทการชำระเงิน",
        school: "เลือกโรงเรียน",
        phone: "+65 91234567",
        remarks: "เพิ่มหมายเหตุของผู้จัดการหรือพนักงาน",
        typeLocation: "พิมพ์สถานที่แล้วกด Enter",
        addAnotherLocation: "เพิ่มสถานที่อื่น",
        typeSkill: "พิมพ์ทักษะแล้วกด Enter",
        addAnotherSkill: "เพิ่มทักษะอื่น",
        selectLanguage: "เลือกภาษา",
        selectGender: "เลือกเพศ",
        selectPayType: "เลือกประเภทค่าจ้าง",
        address: "เลือกที่อยู่",
        referral: "ตัวอย่าง: ABC",
        hourlyRate: "ตัวอย่าง: 7.50",
        dailySalary: "ตัวอย่าง: 100",
        monthlySalary: "ตัวอย่าง: 2800",
        workingPackage: "ตัวอย่าง: 6 วัน",
        annualLeaveEntitlementDays: "ตัวอย่าง: 7",
        medicalLeaveEntitlementDays: "ตัวอย่าง: 14",
      },

      actions: {
        createWorker: "สร้างพนักงาน",
        saveChanges: "บันทึกการเปลี่ยนแปลง",
        addShift: "เพิ่มกะ",
        removeShift: "ลบกะ",
        viewProfile: "ดูโปรไฟล์",
        copyAvailabilityLink: "คัดลอกลิงก์แจ้งเวลาว่าง",
        requestAvailability: "ขอเวลาว่างในการทำงาน",
        enable: "เปิดใช้งาน",
      },

      footer: {
        createHint: "สร้างโปรไฟล์พนักงานให้เรียบร้อยก่อนมอบหมายกะ",
        editHint: "การเปลี่ยนแปลงจะอัปเดตโปรไฟล์ข้อมูลหลักของพนักงาน",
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
        "แท็กแรกจะถูกใช้เป็นสาขาที่ต้องการหลักเพื่อให้เข้ากันได้กับ backend",
      skillsHelp:
        "ทักษะช่วยเพิ่มคุณภาพการจับคู่พนักงานกับกะ และเพิ่มความแม่นยำของคำแนะนำในอนาคต",
      removeItemAria: "ลบ {{item}}",
    },
    profile: {
      actions: {
        backToWorkers: "กลับไปยังรายชื่อพนักงาน",
        more: "เพิ่มเติม",
      },
      tabs: {
        overview: "ภาพรวม",
        availability: "เวลาว่าง",
        employment: "ข้อมูลการจ้างงาน",
        assignments: "การมอบหมายงาน",
        payroll: "เงินเดือน",
        auditLog: "บันทึกการตรวจสอบ",
        documents: "เอกสาร",
        notes: "บันทึก",
      },
      sections: {
        latestAvailability: "เวลาว่างล่าสุด (7 วันข้างหน้า)",
        fixedAssignment: "การมอบหมายประจำ",
        timeline: "ไทม์ไลน์ (กิจกรรมล่าสุด)",
      },
      fields: {
        workerType: "ประเภทพนักงาน",
        assignmentMode: "โหมดการมอบหมายงาน",
        workingPackage: "แพ็กเกจการทำงาน",
        phoneNumber: "หมายเลขโทรศัพท์",
        primaryOutlet: "สาขาหลัก",
        fixedShifts: "กะงานประจำ",
      },
      status: {
        goodReliability: "ความน่าเชื่อถือดี",
        canBeScheduled: "สามารถจัดตารางงานได้",
        cannotBeScheduled: "ไม่สามารถจัดตารางงานได้",
        noFixedShifts: "ยังไม่ได้กำหนดกะงานประจำ",
        noSupervisorNotes: "ไม่มีบันทึกจากหัวหน้างาน",
        mvpPlaceholder: "พื้นที่สำหรับ MVP",
      },
    }
  },
  scheduleGeneration: {
    confirmTitle: "สร้างตารางงานอัตโนมัติ",
    confirmWeek: "สัปดาห์",
    confirmDescription:
      "สร้างตารางงานฉบับร่างโดยใช้ความต้องการกำลังคนและการมอบหมายงานประจำหรือไม่?",
    successTitle: "สร้างตารางงานสำเร็จ",
    failedTitle: "สร้างตารางงานไม่สำเร็จ",
    failedDescription: "ไม่สามารถสร้างตารางงานได้",
    tenantOrDateMissing: "ไม่พบ Tenant หรือสัปดาห์ของตารางงาน",
    generated: "สร้างแล้ว",
    fixedWorkerAssignments: "การมอบหมายพนักงานประจำ",
    miscCrewAssignments: "การมอบหมาย Misc Crew",
    undo: "ยกเลิก",
    undoLoading: "กำลังยกเลิก...",
    undoConfirm: "ยกเลิกตารางงานที่สร้างโดย Auto Assign ล่าสุดหรือไม่?",
    undoSuccess: "ย้อนกลับการจัดตารางอัตโนมัติเรียบร้อยแล้ว",
    removed: "ลบแล้ว",
    undoFailed: "ไม่สามารถยกเลิก Auto Assign ได้",
    skipped: "ข้าม",
    refreshing: "กำลังรีเฟรช",
    waitForRefresh: "ระบบจัดตารางกำลังรีเฟรช กรุณาลองอีกครั้งเมื่อบอร์ดพร้อมใช้งาน",
  },
};

export default masterData;
