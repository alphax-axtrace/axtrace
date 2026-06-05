const adminSummary = {
  pagination: {
    showing: "显示",
    of: "共",
    page: "页",
  },

  actions: {
    prev: "上一页",
    next: "下一页",
  },

  common: {
    yes: "是",
    no: "否",
  },

  sections: {
    workers: "员工",
    outlets: "门店",
    requirements: "需求",
    availability: "可用性",
    locationSubtitle: "...",
    operatingSubtitle: "...",
    requirementSubtitle: "...",
  },

  workers: {
    id: "编号",
    name: "姓名",
    type: "类型",
    zone: "区域",
    maxHours: "最大小时数",
  },

  outlets: {
    id: "编号",
    name: "门店名称",
    zone: "区域",
    halal: "清真",
  },

  requirements: {
    outlet: "门店",
    dow: "星期",
    shift: "班次",
    start: "开始",
    end: "结束",
    headcount: "人数",
  },

  availability: {
    workerId: "员工编号",
    date: "日期",
    available: "可用",
    preferredShift: "偏好班次",
  },

  empty: {
    workers: "暂无员工记录。",
    outlets: "暂无门店记录。",
    requirements: "暂无需求记录。",
    availability: "暂无可用性记录。",
  },
};

export default adminSummary;