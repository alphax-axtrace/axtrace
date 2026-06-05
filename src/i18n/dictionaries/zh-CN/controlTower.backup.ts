const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "实时",
  liveOperationsFeed: "实时运营动态",
  liveNetworkFeed: "实时运营动态",
  feedInterval15m: "15分钟更新",

  /* ===== KPI (HQ DEMO) ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "日产量",
  downtime: "停机时间",
  activePlants: "已连接工厂",
  connectedPlants: "已连接工厂",
  attentionRequired: "需要关注",
  vsPrior: "对比上期",
  throughput: "产出",
  loss: "损失",

  /* ===== MAP ===== */
  globalPlantStatus: "全球工厂状态",
  factoryPerformanceDistribution: "工厂表现分布",
  mapSubtitle: "中国及东南亚实时工厂分布",
  liveRegionSubtitle: "实时：华东与东南亚",
  china: "中国",
  southeastAsia: "东南亚",
  region: "华东与东南亚",
  plantsRequireAttentionSummary:
    "2个工厂需要关注 · 最大影响：柔佛（-1,300 单位/天）",

  /* ===== PANELS ===== */
  factoryIntelligence: "工厂洞察",
  priorityAction: "优先行动",
  factoryRanking: "工厂排名",

  /* ===== TABLE (HQ) ===== */
  plant: "工厂",
  status: "状态",
  trend: "趋势",

  /* ===== STATUS ===== */
  stable: "稳定",
  watch: "关注",
  attention: "需注意",
  atRisk: "存在风险",
  plantsAtRisk: "工厂需要关注",

  /* ===== PRIORITY / ACTION ===== */
  largestImpact: "最大影响",
  recommendation: "建议",
  unitsPerDay: "单位/天",
  critical: "关键",
  executiveActionSubtitle:
    "基于当前运营信号，建议立即采取行动",
  requiresExecutiveAttention: "需要管理层关注",
  forecast: "预测",
  riskToWeeklyTarget: "对周目标存在风险",
  requiresInterventionWithin24h:
    "需在24小时内介入处理",

  johorRecommendation:
    "将产能转移至其他产线或升级维护评估。",
  haiPhongRiskText:
    "停机时间高于平均水平，需在影响下游前处理。",
  haiPhongRecommendation:
    "分析停机模式并稳定产出，避免影响后续交付。",
  watchRecommendation:
    "持续监控并提前准备预防措施。",
  stableRecommendation:
    "维持当前状态并延续最佳实践。",
  monitorClosely: "持续监控",
  operatingWithinExpectedRange: "处于正常范围",
  preventEscalationNextCycle: "防止下周期风险升级",
  noImmediateInterventionRequired:
    "暂无需立即干预",

  /* ===== ISSUES ===== */
  issueTestingBottleneck: "测试瓶颈限制产出",
  issueHighDowntime: "停机时间过高",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "柔佛：当前主要瓶颈，产出减少 -1,300 单位/天",
  insightHefei:
    "合肥：过去两周运营稳定性持续改善",
  insightNingbo:
    "宁波：持续高表现，作为标杆工厂",
  intelligenceSubtitle: "基于实时工厂状态的关键信号",
  keySignals: "关键信号",

  /* ===== PLANTS ===== */
  plantNingbo: "宁波",
  plantWuxi: "无锡",
  plantHefei: "合肥",
  plantChongqing: "重庆",
  plantChonburi: "春武里",
  plantJohor: "柔佛",
  plantHaiPhong: "海防",
  rankingSubtitle: "工厂表现对标",
  topPerformer: "最佳表现",
  strongPerformer: "表现良好",
  stableContributor: "稳定贡献",
  benchmark: "标杆",

  /* ============================================================
     🆕 MES CONTROL TOWER
     ============================================================ */

  /* General */
  loading: "加载中...",
  error: "错误",
  empty: "暂无数据",
  title: "控制塔",
  traceableOperationsLayer: "可追溯运营控制层",
  refresh: "刷新",
qualityPct: "良率",
ngPct: "不良率",
totalQty: "总产量",

validationSummary: "验证摘要",
howComputed: "计算逻辑",
formulaQuality: "良率 = 良品数量 / (良品数量 + 不良数量)",

mesReportDate: "MES报工时间",
extractedAt: "抽取时间",
productionOrder: "生产订单",
productionOrderSummary: "生产订单汇总",
operationSummary: "工序汇总",
traceFilters: "查询条件",
clearFilters: "清除筛选",
noEvidenceForFilter:
  "所选产品、生产订单或日期范围下未找到MES报工记录。",

rawMesEvidence: "MES原始证据",
rawMesEvidenceDescription:
  "用于审计追溯和工程验证的MES原始记录。",

exportMesEvidence: "导出MES证据",

productFilter: "产品",
poFilter: "生产订单筛选",
dateRange: "日期范围",

allRecords: "全部",
allProducts: "全部产品",
rows: "行",
validationScope: "验证范围",
coverage: "数据覆盖范围",
evidenceRows: "证据行数",
uniqueMesReports: "MES报工数",
dateFrom: "开始日期",
dateTo: "结束日期",
poSearch: "生产订单搜索",
productionOrdersShort: "生产订单",
productionOrders: "生产订单",

validateInExcel: "导出Excel验证",

productsRequiringValidation: "待验证产品",

fieldSourceLogic: "字段来源逻辑",

  /* Freshness */
  freshness: {
    status: "数据状态",
    coverage: "数据覆盖",
    latest: "最新",
    lastRefreshed: "最近刷新时间",
  },

  /* KPI (MES) */
  kpi: {
    activePlants: "活跃工厂数",
    reportCount: "MES报工记录",
    qualityRate: "一次合格率",
    latestReportTime: "最新报工时间",
  },

  /* Actions */
  actions: {
    title: "待验证产品",
    owner: "责任人",
    evidence: "依据",
    impact: "影响",
    nextStep: "建议行动",
    priority: "优先级",
    ngQty: "不良数量",
    ngRate: "不良率",
  },

  /* Table (MES) */
  table: {
    title: "工位质量验证",
    plant: "工厂",
    workCenter: "工位",
    output: "产出",
    ngRate: "不良率",
    latest: "最新报工时间",
    product: "产品",
  },

  /* Trace */
  trace: {
    title: "追溯明细",
    empty: "请选择工位查看追溯数据",
    clickToLoad: "下一步将接入追溯接口",
    process: "工序",
    operator: "操作员",
    okQty: "良品数",
    ngQty: "不良数",
    status: "状态",
  },

  actionInvestigateNgSpike: "排查不良异常：",
  actionOwnerShiftSupervisor: "班组长",
  actionNextStepProcessDeviation:
    "检查工艺偏差及操作员报工记录",

  traceSummary: "条报工记录，覆盖",
  traceSummaryProcesses: "个工序，总不良",

  plantFilterAll: "全部工厂",
  plantFilterATS: "苏州（ATS）",
  plantFilterAOT: "天津（AOT）",

  statusComplete: "完整",
  statusPartial: "部分",
  statusDelayed: "延迟",
  statusReported: "已报工",

  close: "关闭",

  /* Executive Bar */
  executiveSignal: "关键运营信号",
  executiveSignalSubtitle:
    "基于MES报工数据，识别质量风险，支持快速定位与行动决策。",
  selectedPlant: "当前工厂",
  mesReportsAnalyzed: "MES报工记录",
  firstPassQuality: "一次合格率",
  latestMesActivity: "最新报工时间",
expandAll: "展开全部",
collapseAll: "收起全部",

oeeLens: "OEE视角",
oeeLensQuality: "质量",
oeeLensAvailability: "稼动率",
oeeLensPerformance: "性能",
oeeLensFullOee: "完整OEE",

oeeQualityComponent: "OEE质量组成",
oeeAvailabilityComponent: "OEE稼动率组成",
oeePerformanceComponent: "OEE性能组成",
overallOee: "整体OEE",

oeeNotReady: "OEE尚未就绪",
oeePartial: "已有部分数据",
productNgRate: "产品不良率",
actionNextStepProductProcessOperatorTrace:
  "追溯 产品 → 工序 → 操作员 以定位根因",

dataCoverage: "数据覆盖",
mesReports: "MES 报工记录",
latestMesReport: "最新 MES 报工",
lastRefresh: "最后刷新",
exportEvidenceRoadmap: "导出证据 · 下一阶段",
mvp2: {
  eyebrow: "MVP2 · 制造智能基础",

  title: "运营成熟度与 OEE 智能",

  subtitle:
    "AxTrace 建立可扩展、具备情境感知能力的制造智能运营基础。",

  quality: "质量",
  availability: "可用率",
  performance: "性能",
  fullOee: "制造智能",

  ready: "已建立",
  partial: "持续扩展",
  missing: "建设中",
  notReady: "基础阶段",

  high: "高",
  medium: "中",
  low: "发展中",
  blocked: "路线图",

  qualityDetail:
    "产品级质量追溯已覆盖工作中心、工序与操作员层级。",

  availabilityDetail:
    "生产运行时间与停机可视化正在逐步建立。",

  performanceDetail:
    "性能智能将随着标准周期时间与运行数据逐步完善。",

  fullOeeDetail:
    "AxTrace 正逐步建立可用率、性能与质量智能，以实现可扩展制造可视化。",

  fullOeeStatus: "转型成熟度",

  notTrustworthy: "基础已建立",

  insight1:
    "AxTrace 在高级制造智能之前，优先确保运营可解释性。",

  insight2:
    "产品级追溯能力已覆盖工作中心、工序与操作员层级。",

  insight3:
    "HMLV 高混低量生产需要超越传统 OEE 模型的情境化解读。",
},
validationGuide: "质量验证指南",

validationStep1Title: "1. 选择工作中心或产品",
validationStep1Description:
  "从验证表中选择工作中心，展开后可查看并调查具体产品。",

validationStep2Title: "2. 应用验证筛选条件",
validationStep2Description:
  "可选筛选条件包括日期范围和生产订单（PO），用于缩小调查范围。",

validationStep3Title: "3. 查看追溯证据",
validationStep3Description:
  "查看质量率、合格数量、不良数量、MES报工记录、生产订单及原始MES证据。",

validationStep4Title: "4. 对照MES验证",
validationStep4Description:
  "对比生产订单汇总、原始MES证据及导出的CSV记录。",

validationStep5Title: "5. 导出用于审核",
validationStep5Description:
  "将MES证据导出为CSV，用于Excel验证、工程分析及审计。",
};

export default controlTower;