const runtime = {
  liveRuntime: "实时运营",
  title: "运行协调",
  updatedJustNow: "刚刚更新",
  loadingAssignments: "正在加载最新运行任务",
  loadingWorkers: "正在加载员工",
  awaiting: "等待回复",
  accepted: "已接受",
  rejected: "已拒绝",
  sent: "已发送",
  offline: "离线",
  noResponse: "未回复",
  noWorkersFound: "未找到员工",
  off: "OFF",
  workedThisWeek: "本周已工作",
  searchWorker: "搜索员工...",
  unknownOutlet: "未知门店",

  today: "今天",
  clear: "清除",
  selected: "已选择",

  filterLabels: {
    outlet: "门店",
    type: "类型",
    workers: "员工",
  },

  filters: {
    pt: "PT",
    ft: "FT",
    floater: "Floater",
    awaiting: "等待回复",
    rejected: "已拒绝",
    all: "全部",
    accepted: "已接受",
  },

  notifyState: {
    sendable: "可发送",
    pending: "等待回复",
    accepted: "已接受",
    unavailable: "不可用",
  },

  tabs: {
    runtime: "运行",
    staffing: "人力配置",
  },

  workerType: {
    fullTime: "FT",
    partTime: "PT",
    floater: "FL",
    workPermit: "WP",
    relief: "RF",
  },

  recommendationEngine: {
    availableForShiftWindow: "符合班次时间",
    partiallyAvailable: "部分可上班",
    noExistingShiftOnDate: "当天暂无已安排班次",
    sameOutletSameDate: "当天已安排至相同门店",
    floaterFlexibleWorker: "机动／灵活员工",
    fullTimeWorker: "全职员工",
    partTimeWorker: "兼职员工",
    overlappingExistingShift: "与现有班次重叠",
    availabilityConflict: "可上班时间冲突",
  },
};

export default runtime;
