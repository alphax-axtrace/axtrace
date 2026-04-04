/* ======================================================================
   src/i18n/dictionaries/zh-CN/controlTower.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ADD: dedicated Control Tower dictionary split from workspace.ts
   - ADD: KPI, map, ranking, insight, and priority action labels
   - KEEP: OEE terminology for SIRI and manufacturing standard alignment
   ====================================================================== */

const controlTower = {
  /* ===== HEADER / LIVE ===== */
  live: "实时",
  liveOperationsFeed: "实时运营监控",
  liveNetworkFeed: "实时运营监控",
  feedInterval15m: "每15分钟更新",

  /* ===== KPI ===== */
  productionHealth: "OEE",
  oee: "OEE",
  outputPerDay: "日产量",
  downtime: "停机率",
  activePlants: "已连接工厂",
  connectedPlants: "已连接工厂",
  attentionRequired: "需要关注",
  vsPrior: "较上期",
  throughput: "产出提升",
  loss: "损失增加",

  /* ===== MAP ===== */
  globalPlantStatus: "全球工厂状态",
  factoryPerformanceDistribution: "工厂绩效分布",
  mapSubtitle: "中国与东南亚实时分布",
  liveRegionSubtitle: "实时：华东及东南亚",
  china: "中国",
  southeastAsia: "东南亚",
  region: "华东及东南亚",
  plantsRequireAttentionSummary:
    "2个工厂需要关注 · 最大影响：柔佛（-1,300 单位/天）",

  /* ===== PANELS ===== */
  factoryIntelligence: "工厂洞察",
  priorityAction: "重点行动",
  factoryRanking: "工厂排名",

  /* ===== TABLE ===== */
  plant: "工厂",
  status: "状态",
  trend: "趋势",

  /* ===== STATUS ===== */
  stable: "稳定",
  watch: "观察",
  attention: "需关注",
  atRisk: "有风险",
  plantsAtRisk: "个工厂需要关注",

  /* ===== PRIORITY / ACTION ===== */
  largestImpact: "最大影响",
  recommendation: "建议",
  unitsPerDay: "单位/天",
  critical: "关键",
  executiveActionSubtitle: "基于当前运营信号建议立即采取行动",
  requiresExecutiveAttention: "需要管理层关注",
  forecast: "预测",
  riskToWeeklyTarget: "存在周目标风险",
  requiresInterventionWithin24h: "需在24小时内干预",

  johorRecommendation:
    "将产能转移至替代产线，或升级维护检查。",
  haiPhongRiskText:
    "高停机率仍高于整体平均水平，应在影响下游交付承诺前进行复核。",
haiPhongRecommendation: "复核停机模式并稳定产出，避免影响下游交付承诺。",
watchRecommendation: "持续密切监控，并准备预防措施以避免下一个周期升级。",
stableRecommendation: "维持当前运行状态，并持续沿用基准实践。",
monitorClosely: "需密切监控",
operatingWithinExpectedRange: "运行处于预期范围内",
preventEscalationNextCycle: "避免在下一个周期升级",
noImmediateInterventionRequired: "当前无需立即干预",
  /* ===== ISSUES ===== */
  issueTestingBottleneck: "测试瓶颈限制产出",
  issueHighDowntime: "停机率高",

  /* ===== INSIGHTS ===== */
  insightJohor:
    "柔佛：当前工厂主要瓶颈，影响产出约 -1,300 单位/天",
  insightHefei:
    "合肥：过去两周运营稳定性持续改善",
  insightNingbo:
    "宁波：持续高绩效，作为工厂基准",
  intelligenceSubtitle: "来自工厂实时状态的重点信号",
  keySignals: "条重点信号",

  /* ===== PLANTS ===== */
  plantNingbo: "宁波",
  plantWuxi: "无锡",
  plantHefei: "合肥",
  plantChongqing: "重庆",
  plantChonburi: "春武里",
  plantJohor: "柔佛",
  plantHaiPhong: "海防",

  rankingSubtitle: "活跃工厂基准对比",
  topPerformer: "最佳表现",
  strongPerformer: "强劲表现",
  stableContributor: "稳定贡献",
benchmark: "基准",
};

export default controlTower;