const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "实时",
  liveOperationsFeed: "实时运营数据流",
  liveNetworkFeed: "实时运营数据流",
  feedInterval15m: "15分钟间隔",

  /* ===== KPI (HQ DEMO) ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "日产量",
  downtime: "停机率",
  activePlants: "已连接工厂",
  connectedPlants: "已连接工厂",
  attentionRequired: "需关注",
  vsPrior: "对比上期",
  throughput: "产能",
  loss: "损失",

  /* ===== MAP ===== */
  globalPlantStatus: "工厂全局状态",
  factoryPerformanceDistribution: "工厂绩效分布",
  mapSubtitle: "中国及东南亚实时分布",
  liveRegionSubtitle: "实时：华东与东南亚",
  china: "中国",
  southeastAsia: "东南亚",
  region: "华东与东南亚",
  plantsRequireAttentionSummary:
    "2个工厂需关注 · 最大影响：柔佛（-1300件/天）",

  /* ===== PANELS ===== */
  factoryIntelligence: "工厂智能洞察",
  priorityAction: "优先行动",
  factoryRanking: "工厂排名",

  /* ===== TABLE (HQ) ===== */
  plant: "工厂",
  status: "状态",
  trend: "趋势",

  /* ===== STATUS ===== */
  stable: "稳定",
  watch: "观察",
  attention: "关注",
  atRisk: "风险",
  plantsAtRisk: "个工厂需关注",

  /* ===== PRIORITY / ACTION ===== */
  largestImpact: "最大影响",
  recommendation: "建议",
  unitsPerDay: "件/天",
  critical: "关键",
  executiveActionSubtitle:
    "基于当前运营信号建议立即采取行动",
  requiresExecutiveAttention: "需管理层关注",
  forecast: "预测",
  riskToWeeklyTarget: "对周目标的风险",
  requiresInterventionWithin24h: "需在24小时内干预",

  johorRecommendation: "调整产线或升级维护评估。",
  haiPhongRiskText:
    "停机时间高于网络平均水平，需尽快处理以避免影响后续交付。",
  haiPhongRecommendation:
    "分析停机模式并稳定产出，避免影响下游交付。",
  watchRecommendation:
    "持续监控并准备预防措施，避免升级。",
  stableRecommendation:
    "维持当前状态并持续最佳实践。",
  monitorClosely: "持续监控",
  operatingWithinExpectedRange: "运行在预期范围内",
  preventEscalationNextCycle: "防止下一周期升级",
  noImmediateInterventionRequired: "无需立即干预",

  /* ===== ISSUES ===== */
  issueTestingBottleneck: "测试瓶颈影响产出",
  issueHighDowntime: "高停机时间",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "柔佛：当前主要瓶颈，每日减少1300件产出",
  insightHefei:
    "合肥：过去两周运行稳定性提升",
  insightNingbo:
    "宁波：持续高表现，作为标杆工厂",
  intelligenceSubtitle: "基于实时工厂状态的关键信号",
  keySignals: "关键指标",

  /* ===== PLANTS ===== */
  plantNingbo: "宁波",
  plantWuxi: "无锡",
  plantHefei: "合肥",
  plantChongqing: "重庆",
  plantChonburi: "春武里",
  plantJohor: "柔佛",
  plantHaiPhong: "海防",
  rankingSubtitle: "工厂对标排名",
  topPerformer: "最佳表现",
  strongPerformer: "强劲表现",
  stableContributor: "稳定贡献",
  benchmark: "标杆",

  /* ================= MES CONTROL TOWER ================= */

  loading: "加载中...",
  error: "错误",
  empty: "暂无数据",
  title: "控制塔",
  traceableOperationsLayer: "可追溯运营控制层",
  refresh: "刷新",

  freshness: {
    status: "数据状态",
    coverage: "覆盖范围",
    latest: "最新时间",
    lastRefreshed: "最后刷新",
  },

  kpi: {
    activePlants: "活跃工厂",
    reportCount: "报工数量",
    qualityRate: "良率",
    latestReportTime: "最新报工时间",
  },

  actions: {
    title: "关键行动",
    owner: "负责人",
    evidence: "依据",
    impact: "影响",
    nextStep: "下一步",
priority: "优先级",
ngQty: "不良数量",
ngRate: "不良率",
  },

  table: {
    title: "工位排名",
    plant: "工厂",
    workCenter: "工作中心",
    output: "产量",
    ngRate: "不良率",
    latest: "最新时间",
  },

  trace: {
    title: "追溯面板",
    empty: "请选择工位查看追溯数据",
    clickToLoad: "追溯接口下一步接入",
process: "工序",
operator: "操作员",
okQty: "合格数量",
ngQty: "不良数量",
status: "状态",
  },
actionInvestigateNgSpike: "调查不良异常",
actionOwnerShiftSupervisor: "班组主管",
actionNextStepProcessDeviation: "检查工序偏差及操作员报工明细",
traceSummary: "条报工记录，涉及",
traceSummaryProcesses: "个工序，不良总数",
plantFilterAll: "全部",
plantFilterATS: "ATS",
plantFilterAOT: "AOT",
statusComplete: "完整",
statusPartial: "部分",
statusDelayed: "延迟",
statusReported: "已报工",
close: "关闭",

};

export default controlTower;