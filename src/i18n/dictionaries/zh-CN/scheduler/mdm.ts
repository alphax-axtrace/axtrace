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
};

export default mdm;