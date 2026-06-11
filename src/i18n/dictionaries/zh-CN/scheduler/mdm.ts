// zh-CN
const mdm = {
  outlets: {
    modal: {
      createTitle: "新增门店",
      editTitle: "编辑门店",
      eyebrow: "门店主数据",
      subtitle:
        "维护供 Scheduler、WhatsApp、Payroll 和 Control Tower 复用的 LOCATION 主数据。",
      close: "关闭",
      cancel: "取消",
      save: "保存门店",
    },

    sections: {
      basic: "基础信息",
      location: "地址 / 地理信息",
      locationSubtitle: "地址、国家、时区和邮编信息。",
      operating: "营业信息",
      operatingSubtitle:
        "营业日期、营业时间和 Excel 行级营业时段。",
      requirement: "需求信息",
      requirementSubtitle:
        "来源文件中的技能、人数需求和需求备注。",
      alias: "搜索别名",
      requirementSubtitleMatching:
        "门店偏好、技能和员工匹配属性。",
      coverage: "覆盖要求",
      coverageSubtitle: "营业人力覆盖配置。",
    },
    coverage: {
      add: "新增覆盖",
      remove: "删除",
      startTime: "开始时间",
      endTime: "结束时间",
      skill: "技能",
      gender: "性别要求",
      requiredWorkers: "所需人数",
      days: "营业日期",
      notConfigured: "尚未配置覆盖要求。",
      selectSkill: "选择技能",
    },
    basic: {
      outletName: "门店名称",
      outletId: "门店编号",
      status: "状态",
      rawName: "原始名称",
      country: "国家",
      timeZone: "时区",
      postalCode: "邮政编码",
      postalLabel: "邮编标签",
      address: "地址",
      operatingDays: "营业日期",
      startTime: "开始时间",
      endTime: "结束时间",
      operatingSlots: "营业时段",
      requiredWorkers: "所需员工数",
      requiredSkill: "所需技能",
      requiredSkills: "所需技能",
      genderRequirement: "性别要求",
      rawRequirementNotes: "原始需求备注",
      searchAliases: "搜索别名",
      outlet: "门店",
      start: "开始",
      end: "结束",
      days: "天数",
      skill: "技能",
    },
    placeholders: {
      address: "例如：19 Purvis St, Singapore 188598",
      requiredSkill: "例如：DW",
      requiredSkills: "DW, KH, CS",
      operatingDays: "周一至周日",
      genderRequirement: "男 & 女",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM、Chin Chin、餐厅名称",
      operatingSlots: "周一至周日 | 10:00-22:00 | DW | 男 & 女",
      rawRequirementNotes:
        "洗碗、收银员、男女要求",
      typeSkill: "输入技能后按 Enter",
      addAnotherSkill: "添加其他技能",
    },
    country: {
      sg: "新加坡",
      my: "马来西亚",
      cn: "中国",
    },
    timezone: {
      sg: "Asia/Singapore",
      my: "Asia/Kuala_Lumpur",
      cn: "Asia/Shanghai",
    },
  },

  status: {
    active: "启用",
    inactive: "停用",
  },

  gender: {
    any: "不限",
    male: "男",
    female: "女",
  },

  salary: {
    sectionTitle: "薪资信息",
    sectionSubtitle: "用于薪资管理的员工薪资资料。",
    payType: "薪资类型",
    hourly: "时薪",
    monthly: "月薪",
    daily: "日薪",
    hourlyRate: "时薪",
    dailySalary: "日薪",
    monthlySalary: "月薪",
    workDaysPerWeek: "每周工作天数",
    annualLeaveEntitlementDays: "年假",
    medicalLeaveEntitlementDays: "病假",
  },

  salaryPlaceholders: {
    hourlyRate: "例如：7.50",
    dailySalary: "例如：100",
    monthlySalary: "例如：2800",
    workDaysPerWeek: "例如：6",
    annualLeaveEntitlementDays: "例如：7",
    medicalLeaveEntitlementDays: "例如：14",
  },
};

export default mdm;