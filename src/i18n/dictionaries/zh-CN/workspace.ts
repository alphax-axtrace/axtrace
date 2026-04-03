/* ======================================================================
   src/i18n/dictionaries/zh-CN/workspace.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: Asset / Scheduler / shared operational workspace 中文语言包
   - ADD: JSON 开关、KPI 标签、表头、操作按钮
   - KEEP: 仅覆盖工作台可见 UI 文本

   2026-03-23 (update)
   - ADD: WorkspaceCanvas 使用的剩余工作台文案
   - ADD: TRACEY 回退叙述文案
   - ADD: 计算中 / 执行中 / 治理说明等标签
   - KEEP: 仅字典更新，不影响逻辑
   ====================================================================== */

const workspace = {
  /* ===== SHARED ===== */
  confidence: "置信度",
  executiveSummary: "执行摘要",
  findings: "发现结果",
  nextActions: "下一步操作",
  viewGeneratedJson: "查看生成的 JSON",
  hideGeneratedJson: "隐藏生成的 JSON",
  noFindingsReturned: "未返回发现结果。",
  mobileDesktopJsonHint: "小屏显示卡片 • 桌面显示完整表格 • 下方可查看 JSON",
  computing: "计算中…",

  /* ===== ASSET ===== */
  assetAgentOutput: "资产助手输出",
  prompt: "提示词",
  revenueExposure: "收入风险敞口",
  exposure: "风险敞口",
  opportunityValue: "机会价值",
  opportunity: "机会",
  generateOutreachEmail: "生成外联邮件",
  createServiceSchedule: "创建服务计划",
  exportCsv: "导出 CSV",
  expiringUnder6m: "6个月内到期",
  atRiskCustomers: "高风险客户",
  potentialValue: "潜在价值",
  dataConfidence: "数据置信度",
  installedAssetsNearExpiry: "临近保修到期的已安装资产",
  inventoryItemsAging: "库存老化项目",
  asset: "资产",
  customer: "客户",
  country: "国家",
  model: "型号",
  install: "安装日期",
  warrantyExpiry: "保修到期",
  lastService: "最近服务",
  sku: "SKU",
  qty: "数量",
  aging: "账龄",
  agingDays: "老化天数",
  unitCost: "单位成本",
  stockValue: "库存价值",

  /* ===== SCHEDULER ===== */
  week: "周次",
  unassigned: "未分配",
  filled: "已分配",
  totalSlots: "总班次数",
  unassignedSlotsSample: "未分配班次（示例）",
  openBoardInspectAssign: "打开看板 → 检查 → 分配，以补齐空缺",
  noUnassignedListReturned: "未返回未分配班次列表。",
  topRuleConflicts: "主要规则冲突",
  ruleConflictsHint: "根据排班输出检测到的常见阻塞原因",
  blocker: "阻塞项",
  affected: "受影响",
  noBlockersReturned: "未返回阻塞项。",
  openBoard: "打开看板",
  showGapsNextWeek: "显示下周空缺",
  inspectConflicts: "检查冲突",
  autofillWithFairness: "按公平性自动补排",

  /* ===== TRACEY / FALLBACK NARRATIVE ===== */
  executionInProgress: "执行中",
  aiTraceabilityInquiry: "AI 可追溯性查询",
  traceyGeneratingDecisionBrief:
    "TRACEY 正在生成带证据链接的可追溯决策摘要。",
  noDecisionBriefReturned: "未返回决策摘要。",
  unverifiableAiDecisionsRisk:
    "无法验证的 AI 决策会带来治理风险。",
  waitWhileTraceyCompiles:
    "请稍候，TRACEY 正在整理证据和治理检查。",
  adoptStructuredAiTraceability:
    "在企业规模化部署前，应采用结构化 AI 可追溯性。",
  collectingEvidence: "正在收集证据…",
  checkingPolicyAlignment: "正在检查政策一致性…",
  preparingAuditMetadata: "正在准备审计元数据…",
  improvesAuditDefensibility: "提升审计可辩护性",
  enablesStructuredEvidenceLinkage: "支持结构化证据链接",
  supportsRegulatoryAlignment: "支持监管合规对齐",
  reducingHallucinationRisk: "正在降低幻觉风险…",
  validatingConsistency: "正在验证一致性…",
  detectingContradictions: "正在检测矛盾…",
  reducesHallucinationRisk: "降低幻觉风险",
  improvesAccountability: "提升问责性",
  enhancesTransparency: "增强透明度",
  preparingCustomerReadyNarrative: "正在准备面向客户的说明…",
  summarizingBusinessImpact: "正在总结业务影响…",
  generatingTrustScore: "正在生成信任评分…",
  buildsStakeholderTrust: "建立利益相关方信任",
  acceleratesEnterpriseAdoption: "加速企业采用",
  strengthensGovernancePositioning: "强化治理定位",
  /* ===== 控制塔 ===== */
  controlTower: "控制塔",
  live: "实时",
  liveNetworkFeed: "网络实时动态",
  lastUpdated: "最后更新",
  tenantDemo: "租户：演示",

  networkOee: "网络 OEE",
  outputPerDay: "日产出",
  downtime: "停机率",
  connectedPlants: "已连接工厂",
  vsPrior: "较上期",
  throughput: "产出提升",
  loss: "损失",

  globalPlantStatus: "全局工厂状态",
  mapSubtitle: "中国与东南亚工厂实时映射",
  china: "中国",
  southeastAsia: "东南亚",
  region: "华东和东南亚",

  factoryIntelligence: "工厂洞察",
  priorityAction: "优先行动",
  factoryRanking: "工厂排名",

  plant: "工厂",
  status: "状态",
  trend: "趋势",

  stable: "稳定",
  watch: "关注",
  attention: "异常",

  plantsAtRisk: "个工厂需重点关注",
  largestImpact: "最大影响",
  recommendation: "建议措施",
  unitsPerDay: "件/日",
  critical: "关键",
  atRisk: "风险中",

  johorRecommendation: "建议切换产能至替代产线，或升级维护评审。",
  haiPhongRiskText:
    "停机时间仍高于网络基准，建议尽快检查，以免影响下游交付。",
  attentionRequired: "需重点关注",
  overview: "总览",
  attentionView: "重点关注",
  feedInterval15m: "15 分钟间隔",
  liveRegionSubtitle: "实时：华东与东南亚",
  plantsRequireAttentionSummary:
    "2 家工厂需重点关注 · 最大影响：Johor（-1,300 件/日）",
  issueTestingBottleneck: "测试瓶颈限制产出",
  issueHighDowntime: "停机时间偏高",

  insightJohor:
    "Johor: 网络中的主要约束点，导致产出减少 -1,300 件/日",
  insightHefei:
    "Hefei: 过去 2 周运行稳定性正在改善",
  insightNingbo:
    "Ningbo: 持续高表现，作为网络基准工厂",
  plantNingbo: "宁波",
  plantWuxi: "无锡",
  plantHefei: "合肥",
  plantChongqing: "重庆",
  plantChonburi: "春武里",
  plantJohor: "柔佛",
  plantHaiPhong: "海防",
};

export default workspace;