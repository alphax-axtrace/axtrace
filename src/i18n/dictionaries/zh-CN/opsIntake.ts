const opsIntake = {
  title: "态势中心",
  subtitle: "查看需要验证或处理的运营事项。",

  queue: {
    title: "验证队列",
    empty: "未找到验证案例。",
    loading: "正在加载验证案例...",
    error: "无法加载验证案例。",
    allCases: "全部案例",
    quality: "质量",
    performance: "性能",
    caseCount: "{count} 个案例",
  },

  filters: {
    plant: "工厂",
    domain: "领域",
    status: "状态",
    issueType: "问题类型",
    all: "全部",
    clear: "清除筛选",
  },

  actions: {
    refresh: "刷新",
    save: "保存",
    resolve: "解决",
    reject: "拒绝",
    generateMissingCases: "生成缺失的验证案例",
    loadMore: "加载更多",
    close: "关闭",
  },

  fields: {
    caseId: "案例 ID",
    component: "组件",
    domain: "领域",
    plant: "工厂",
    issueType: "问题类型",
    severity: "严重程度",
    status: "状态",
    validationNotes: "验证备注",
    resolutionSummary: "解决摘要",
    assignedTo: "负责人",
    assignedGroup: "负责小组",
    evidenceSnapshot: "证据快照",
    sourceTraceability: "来源可追溯性",
    sourceEntity: "来源实体",
    sourcePk: "来源 PK",
    sourceSk: "来源 SK",
    createdAt: "创建时间",
    createdBy: "创建人",
    updatedAt: "更新时间",
    updatedBy: "更新人",
    resolvedAt: "解决时间",
    resolvedBy: "解决人",
  },

  status: {
    open: "打开",
    inReview: "审核中",
    resolved: "已解决",
    rejected: "已拒绝",
  },

  severity: {
    low: "低",
    medium: "中",
    high: "高",
    critical: "严重",
  },

  domain: {
    quality: "质量",
    performance: "性能",
  },

  empty: {
    noSelection: "请选择一个验证案例。",
    noEvidence: "没有可用的证据快照。",
    noSource: "没有可用的来源可追溯信息。",
  },

  messages: {
    saved: "验证案例已更新。",
    resolved: "验证案例已解决。",
    generated: "缺失的验证案例已生成。",
  },
};

export default opsIntake;