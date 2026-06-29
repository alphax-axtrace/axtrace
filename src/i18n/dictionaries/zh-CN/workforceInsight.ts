const workforceInsight = {
  title: "人力洞察",
  subtitle: "员工运营表现视图",

  weekLabel: "{{date}} 所在周",
  dataSource: "基于排班快照",
  loading: "正在加载人力洞察...",

  banner: {
    expand: "展开",
    hide: "收起",
  },

  filters: {
    worker: "员工",
    allWorkers: "全部员工",
    searchWorker: "搜索员工",

    outlet: "门店",
    allOutlets: "全部门店",
    searchOutlet: "搜索门店",

    selected: "已选择",
    available: "可选",

    employmentAll: "全部雇佣类型",
    fullTime: "全职",
    partTime: "兼职",

    active: "启用",
    inactive: "停用",
    statusAll: "全部状态",

    sortScoreHigh: "最高评分",
    sortScoreLow: "最低评分",
    sortNameAsc: "姓名 A–Z",
    sortNameDesc: "姓名 Z–A",

    disciplineActive: "纪律筛选已启用",
    attentionActive: "关注筛选已启用",
    watchActive: "观察筛选已启用",
  },

  kpi: {
    workers: "员工",
    hours: "工时",
    shifts: "班次",
    avgHours: "平均工时/班次",
    discipline: "纪律",
    attention: "需处理",
    watch: "观察",

    workersHint: "所选周内的活跃员工总数",
    hoursHint: "记录的总有效工时",
    shiftsHint: "已分配的班次数量",
    avgHoursHint: "每班次平均工时",
    disciplineHint: "与纪律相关的事件",
    attentionHint: "低于稳定阈值的员工",
    watchHint: "需要持续关注的员工",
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
    traceTitle: "班次可追溯",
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
    scoreBreakdownSubtitle: "该评分由贡献、使用率、稳定性及纪律影响共同构成。",

    productivityHint: "基于有效工作时长和有效班次衡量产出。",
    utilizationHint: "反映员工在所选周的使用程度。",
    stabilityHint: "跨门店较少时给予更高稳定性评分。",
    disciplinePenaltyHint: "发生纪律事件时扣减评分。",

    disciplineAlertTitle: "检测到纪律事件",
    disciplineAlertSubtitle: "这会影响运营评分和员工可靠性。",
    disciplineAlertHint: "建议检查出勤模式，如重复发生请跟进。",
    statusReasonDiscipline: "由纪律事件驱动",

    howScoringWorksTitle: "评分逻辑",
    formulaTitle: "计算方式",
    howScoringWorksProductivity: "有效工时最高可贡献 50 分。",
    howScoringWorksUtilization: "每个有效班次贡献 2 分，上限 25 分。",
    howScoringWorksStability: "稳定性初始为 15 分，跨门店越多分数越低。",
    howScoringWorksDiscipline: "每次纪律事件扣除 5 分。",

    statusStable: "稳定",
    statusWatch: "观察",
    statusAttention: "需处理",

    traceCount: "{{count}} 个班次",
    traceCountSuffix: "班次",
    impact: "影响",
  },

  insights: {
    summary: "{{shifts}} 个班次分配给 {{workers}} 名活跃员工。",

    sections: {
      topPerformer: "最佳员工",
      statusMix: "状态分布",
      discipline: "纪律情况",
      shiftLoad: "班次负载",
      recommendation: "建议",
    },

    topPerformerDesc: "{{name}} 以 {{score}} 分领先，完成 {{hours}} 小时工作。",

    statusMixDesc: "{{stable}} 稳定，{{watch}} 观察，{{attention}} 需处理。",

    disciplineDesc: "本周未记录到纪律事件。",

    disciplineDescWithCount: "本周记录到 {{count}} 起纪律事件。",

    shiftLoadDesc: "{{count}} 个班次，平均 {{avg}} 小时，总计 {{total}} 小时。",

    noTopPerformer: "暂无最佳员工数据。",

    recommendationAttention: "优先关注 {{count}} 名需处理状态员工。",

    recommendationHighLoad: "{{count}} 名员工负荷较高，建议后续平衡分配。",

    recommendationUnderUtilized: "{{count}} 名员工利用率偏低，建议重新分配。",

    recommendationHealthy: "当前人力分配整体健康。",
  },
};

export default workforceInsight;
