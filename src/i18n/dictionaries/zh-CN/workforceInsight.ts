/* ======================================================================
   src/i18n/dictionaries/zh-CN/workforceInsight.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - INIT: workforce insight labels (1-1 with en)

   2026-04-16 (drawer + KPI completion)
   - ADD: KPI hint labels
   - ADD: missing drawer formulaTitle
   - ADD: missing drawer traceCountSuffix
   - KEEP: 1-1 structure with en
   ====================================================================== */

const workforceInsight = {
  title: "劳动力洞察",
  subtitle: "员工绩效的运营视图",

  weekLabel: "{{date}} 所在周",
  dataSource: "基于排班快照",

  kpi: {
    workers: "员工",
    hours: "工时",
    shifts: "班次",
    avgHours: "平均工时 / 班次",
    discipline: "纪律",

    workersHint: "所选周内的活跃员工总数",
    hoursHint: "累计有效工时",
    shiftsHint: "总已分配班次",
    avgHoursHint: "每班平均工时",
    disciplineHint: "纪律相关事件",
  },

  rankingTitle: "员工排名",

  table: {
    worker: "员工",
    hours: "工时",
    shifts: "班次",
    discipline: "纪律",
    score: "评分",
  },

  drawer: {
    traceTitle: "班次追踪",
    productivity: "生产力",
    utilization: "利用率",
    stability: "稳定性",
    disciplinePenalty: "纪律扣分",
    status: "状态",

    workerDetail: "员工详情",
    totalHours: "总工时",
    totalShifts: "总班次",
    finalScore: "最终评分",

    scoreBreakdownTitle: "评分拆解",
    scoreBreakdownSubtitle:
      "该评分由贡献、利用率、稳定性和纪律影响共同构成。",

    productivityHint:
      "根据有效工时与有效班次衡量员工的实际贡献。",
    utilizationHint:
      "反映该员工在所选周内被安排使用的程度。",
    stabilityHint:
      "奖励更稳定、且跨较少门店的排班表现。",
    disciplinePenaltyHint:
      "当存在纪律相关事件时，将扣减评分。",
    disciplineAlertTitle: "检测到纪律事件",
    disciplineAlertSubtitle: "这会影响运营评分和员工可靠性。",
    disciplineAlertHint: "建议检查出勤模式，如重复发生请跟进。",
    statusReasonDiscipline: "由纪律事件驱动",
    howScoringWorksTitle: "评分如何计算",
    formulaTitle: "公式",
    howScoringWorksProductivity:
      "有效工时最多可贡献 50 分。",
    howScoringWorksUtilization:
      "每个有效班次贡献 2 分，上限 25 分。",
    howScoringWorksStability:
      "稳定性从 15 分开始，跨更多门店时会递减。",
    howScoringWorksDiscipline:
      "每个纪律事件扣 5 分。",

    statusStable: "稳定",
    statusWatch: "关注",
    statusAttention: "需处理",

    traceCount: "{{count}} 个班次",
    traceCountSuffix: "个班次",
  },
insights: {
  summary: "共安排 {{shifts}} 个班次，涉及 {{workers}} 名员工。",

  sections: {
    topPerformer: "最佳员工",
    statusMix: "状态分布",
    discipline: "纪律",
    shiftLoad: "班次负载",
    recommendation: "建议",
  },

  topPerformerDesc:
    "{{name}} 以评分 {{score}} 和 {{hours}} 小时工时领先。",

  statusMixDesc:
    "{{stable}} 稳定，{{watch}} 关注，{{attention}} 注意。",

  disciplineDesc:
    "本周无纪律事件记录。",

  shiftLoadDesc:
    "共 {{count}} 个班次，平均每班 {{avg}} 小时，总计 {{total}} 小时。",

  recommendationAttention:
    "建议优先关注 {{count}} 名处于“注意”状态的员工。",
}
};

export default workforceInsight;