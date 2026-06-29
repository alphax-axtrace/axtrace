/* ======================================================================
   src/i18n/dictionaries/en/workforceInsight.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-18
   - ADD: KPI labels for attention / watch
   - ADD: drawer discipline alert messaging
   - ADD: banner expand / hide labels
   - ADD: filter active labels
   - ADD: loading label
   - ADD: insight keys for fully i18n-driven expanded analysis
   - KEEP: 1-1 structure for CN / MY parity

   2026-04-16
   - INIT: workforce insight labels
   - KEEP: default export pattern aligned to workspace.ts

   2026-04-16 (drawer + KPI completion)
   - ADD: KPI hint labels
   - ADD: missing drawer formulaTitle
   - ADD: missing drawer traceCountSuffix
   - KEEP: 1-1 structure for CN / MY parity
   ====================================================================== */

const workforceInsight = {
  title: "Workforce Insight",
  subtitle: "Operational view of workforce performance",

  weekLabel: "Week of {{date}}",
  dataSource: "Based on scheduler snapshot",
  loading: "Loading workforce insight...",

  banner: {
    expand: "Expand",
    hide: "Hide",
  },

  filters: {
    worker: "Worker",
    allWorkers: "All Workers",
    searchWorker: "Search worker",

    outlet: "Outlet",
    allOutlets: "All Outlets",
    searchOutlet: "Search outlet",

    selected: "Selected",
    available: "Available",

    employmentAll: "All Employment",
    fullTime: "Full Time",
    partTime: "Part Time",

    active: "Active",
    inactive: "Inactive",
    statusAll: "All Status",

    sortScoreHigh: "Highest Score",
    sortScoreLow: "Lowest Score",
    sortNameAsc: "Name (A–Z)",
    sortNameDesc: "Name (Z–A)",

    disciplineActive: "Discipline filter active",
    attentionActive: "Attention filter active",
    watchActive: "Watch filter active",
  },

  kpi: {
    workers: "Workers",
    hours: "Hours",
    shifts: "Shifts",
    avgHours: "Avg Hours / Shift",
    discipline: "Discipline",
    attention: "Attention",
    watch: "Watch",

    workersHint: "Total active workers in selected week",
    hoursHint: "Total productive hours logged",
    shiftsHint: "Total assigned shifts",
    avgHoursHint: "Average hours per shift",
    disciplineHint: "Discipline-related incidents",
    attentionHint: "Workers below stable threshold",
    watchHint: "Workers needing closer monitoring",
  },

  rankingTitle: "Worker Ranking",

  table: {
    worker: "Worker",
    hours: "Hours",
    shifts: "Shifts",
    discipline: "Discipline",
    score: "Score",
  },

  drawer: {
    traceTitle: "Shift Traceability",
    productivity: "Productivity",
    utilization: "Utilization",
    stability: "Stability",
    disciplinePenalty: "Discipline Penalty",
    status: "Status",

    workerDetail: "Worker Detail",
    totalHours: "Total Hours",
    totalShifts: "Total Shifts",
    finalScore: "Final Score",

    scoreBreakdownTitle: "Score Breakdown",
    scoreBreakdownSubtitle:
      "This score is built from contribution, usage, consistency, and discipline impact.",

    productivityHint:
      "Measures productive contribution based on completed working hours and productive shifts.",
    utilizationHint:
      "Reflects how much the worker was deployed across the selected week.",
    stabilityHint: "Rewards steadier scheduling across fewer outlets.",
    disciplinePenaltyHint:
      "Deducts score when discipline-related incidents are recorded.",

    disciplineAlertTitle: "Discipline issue detected",
    disciplineAlertSubtitle:
      "This affects operational score and worker reliability.",
    disciplineAlertHint: "Review attendance pattern and follow up if repeated.",
    statusReasonDiscipline: "Driven by discipline issue",

    howScoringWorksTitle: "How scoring works",
    formulaTitle: "Formula",
    howScoringWorksProductivity: "Productive hours contribute up to 50 points.",
    howScoringWorksUtilization:
      "Each productive shift contributes 2 points, capped at 25.",
    howScoringWorksStability:
      "Stability starts at 15 and reduces when a worker is spread across more outlets.",
    howScoringWorksDiscipline: "Each discipline issue deducts 5 points.",

    statusStable: "Stable",
    statusWatch: "Watch",
    statusAttention: "Attention",

    traceCount: "{{count}} shifts",
    traceCountSuffix: "shifts",
    impact: "Impact",
  },

  insights: {
    summary: "{{shifts}} shifts assigned across {{workers}} active workers.",

    sections: {
      topPerformer: "Top Performer",
      statusMix: "Status Mix",
      discipline: "Discipline",
      shiftLoad: "Shift Load",
      recommendation: "Recommendation",
    },

    topPerformerDesc:
      "{{name}} leads with score {{score}} and {{hours}}h worked.",

    statusMixDesc:
      "{{stable}} stable, {{watch}} watch, {{attention}} attention.",

    disciplineDesc: "No discipline incidents recorded in the current week.",

    disciplineDescWithCount:
      "{{count}} discipline incidents recorded in the current week.",

    shiftLoadDesc:
      "{{count}} shifts assigned with {{avg}}h average per shift and {{total}}h total logged.",

    noTopPerformer: "No top performer data available.",

    recommendationAttention:
      "Review {{count}} workers in attention status first.",

    recommendationHighLoad:
      "{{count}} workers are carrying high load. Consider balancing future allocation.",

    recommendationUnderUtilized:
      "{{count}} workers appear under-utilized. Consider redistribution.",

    recommendationHealthy: "Workforce distribution looks healthy overall.",
  },
};

export default workforceInsight;
