const payroll = {
  title: "薪资代理",
  subtitle: "查看薪资周期、校验、预览及 Excel 导出。",
  placeholder:
    "薪资工作区框架已准备完成。薪资周期、校验、预览及导出功能将陆续接入。",

  actions: {
    refresh: "刷新",
    createCycle: "创建薪资周期",
    generateSnapshot: "生成快照",
    validate: "运行校验",
    generatePreview: "生成预览",
    export: "导出",
    exportExcel: "导出 Excel",
    close: "关闭",
    retry: "重试",
  },

  cycle: {
    title: "薪资周期",
    selected: "当前周期",
    noCycle: "未选择薪资周期",
    noCycleDescription: "请先创建或选择一个薪资周期。",
    startDate: "开始日期",
    endDate: "结束日期",
    status: "状态",
    currency: "货币",
  },

  toolbar: {
    status: "状态",
    payType: "薪资类型",
    search: "搜索员工、员工编号、薪资方案或警告...",
    all: "全部",
  },

  filters: {
    all: "全部",
    ready: "已就绪",
    warning: "警告",
    blocked: "已阻止",
    monthly: "月薪",
    hourly: "时薪",
    daily: "日薪",
  },

  summary: {
    ready: "已就绪",
    warning: "警告",
    blocked: "已阻止",
    readiness: "薪资准备状态",
    noSummary: "暂无校验摘要",
  },

  validation: {
    title: "校验摘要",
    issues: "校验问题",
    issueCount: "问题数",
    blockerCount: "阻塞项",
    snapshotCount: "快照员工数",
    canGeneratePreview: "可生成预览",
  },

  preview: {
    title: "薪资预览",
    emptyTitle: "尚未生成薪资预览",
    emptyDescription: "请先运行校验并生成预览。",
  },

  table: {
    worker: "员工",
    workerId: "员工编号",
    payrollPackage: "薪资方案",
    payType: "薪资类型",
    workedHours: "工作时数",
    workedDays: "工作天数",
    assignmentCount: "排班数",
    grossPay: "应发工资",
    netPay: "实发工资",
    status: "状态",
    warnings: "警告",
    actions: "操作",
    view: "查看",
  },

  drawer: {
    title: "员工薪资",
    overview: "概览",
    earnings: "收入",
    deductions: "扣款",
    details: "详情",
    history: "历史记录",
    noWorker: "未选择员工",
  },

  export: {
    title: "导出",
    history: "导出历史",
    filename: "文件名",
    createdAt: "创建时间",
    createdBy: "创建人",
    workerCount: "员工数",
    readyCount: "已就绪",
    warningCount: "警告",
    blockedCount: "已阻止",
    grossTotal: "应发总额",
    netTotal: "实发总额",
    status: "状态",
    format: "格式",
    downloadReady: "可下载",
    exportedWithIssues: "已导出（含校验问题）",
    noHistory: "暂无导出记录",
    noHistoryDescription: "生成薪资后，导出记录将显示在此处。",
  },

  state: {
    loading: "正在加载薪资数据...",
    exporting: "导出中...",
    errorTitle: "无法加载薪资数据",
  },
};

export default payroll;