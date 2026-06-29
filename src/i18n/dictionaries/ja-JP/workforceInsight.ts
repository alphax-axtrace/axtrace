const workforceInsight = {
  title: "人員分析",
  subtitle: "人員パフォーマンスの運用ビュー",

  weekLabel: "{{date}} の週",
  dataSource: "スケジュールスナップショットに基づく",
  loading: "人員分析を読込中...",

  banner: {
    expand: "展開",
    hide: "非表示",
  },

  filters: {
    worker: "スタッフ",
    allWorkers: "すべてのスタッフ",
    searchWorker: "スタッフを検索",

    outlet: "店舗",
    allOutlets: "すべての店舗",
    searchOutlet: "店舗を検索",

    selected: "選択済み",
    available: "選択可能",

    employmentAll: "すべての雇用形態",
    fullTime: "フルタイム",
    partTime: "パートタイム",

    active: "有効",
    inactive: "無効",
    statusAll: "すべてのステータス",

    sortScoreHigh: "スコア高い順",
    sortScoreLow: "スコア低い順",
    sortNameAsc: "名前 A–Z",
    sortNameDesc: "名前 Z–A",

    disciplineActive: "規律フィルター適用中",
    attentionActive: "注意フィルター適用中",
    watchActive: "監視フィルター適用中",
  },

  kpi: {
    workers: "人員",
    hours: "時間",
    shifts: "シフト",
    avgHours: "平均時間 / シフト",
    discipline: "規律",
    attention: "要対応",
    watch: "監視",

    workersHint: "選択週の稼働人員数",
    hoursHint: "記録された総稼働時間",
    shiftsHint: "割当済みシフト数",
    avgHoursHint: "1シフトあたりの平均時間",
    disciplineHint: "規律関連の記録",
    attentionHint: "安定基準を下回る人員",
    watchHint: "注意して監視すべき人員",
  },

  rankingTitle: "人員ランキング",

  table: {
    worker: "人員",
    hours: "時間",
    shifts: "シフト",
    discipline: "規律",
    score: "スコア",
  },

  drawer: {
    traceTitle: "シフト追跡",
    productivity: "生産性",
    utilization: "稼働率",
    stability: "安定性",
    disciplinePenalty: "規律減点",
    status: "ステータス",

    workerDetail: "人員詳細",
    totalHours: "総時間",
    totalShifts: "総シフト",
    finalScore: "最終スコア",

    scoreBreakdownTitle: "スコア内訳",
    scoreBreakdownSubtitle:
      "貢献度、稼働状況、安定性、規律影響から算出されます。",

    productivityHint: "完了した勤務時間とシフトに基づく貢献度です。",
    utilizationHint: "選択週にどれだけ配置されたかを示します。",
    stabilityHint: "少ない拠点で安定して勤務した場合に高くなります。",
    disciplinePenaltyHint: "規律関連の記録がある場合に減点されます。",

    disciplineAlertTitle: "規律問題あり",
    disciplineAlertSubtitle: "運用スコアと信頼性に影響します。",
    disciplineAlertHint:
      "出勤傾向を確認し、繰り返す場合はフォローしてください。",
    statusReasonDiscipline: "規律問題による判定",

    howScoringWorksTitle: "スコア算出方法",
    formulaTitle: "計算式",
    howScoringWorksProductivity: "稼働時間は最大50点まで加点されます。",
    howScoringWorksUtilization:
      "稼働シフトごとに2点、最大25点まで加点されます。",
    howScoringWorksStability:
      "安定性は15点から開始し、複数拠点に分散すると減点されます。",
    howScoringWorksDiscipline: "規律問題1件につき5点減点されます。",

    statusStable: "安定",
    statusWatch: "監視",
    statusAttention: "要対応",

    traceCount: "{{count}} シフト",
    traceCountSuffix: "シフト",
    impact: "影響",
  },

  insights: {
    summary: "{{workers}}名の稼働人員に{{shifts}}件のシフトを割当。",

    sections: {
      topPerformer: "上位人員",
      statusMix: "ステータス構成",
      discipline: "規律",
      shiftLoad: "シフト負荷",
      recommendation: "推奨対応",
    },

    topPerformerDesc:
      "{{name}} がスコア {{score}}、勤務 {{hours}}時間でトップです。",

    statusMixDesc: "安定 {{stable}}、監視 {{watch}}、要対応 {{attention}}。",

    disciplineDesc: "今週の規律問題は記録されていません。",

    disciplineDescWithCount: "今週は規律問題が {{count}} 件記録されています。",

    shiftLoadDesc:
      "{{count}}件のシフト、平均 {{avg}}時間、合計 {{total}}時間。",

    noTopPerformer: "上位人員データはありません。",

    recommendationAttention: "まず要対応の {{count}} 名を確認してください。",

    recommendationHighLoad:
      "{{count}} 名に負荷が集中しています。今後の配置を調整してください。",

    recommendationUnderUtilized:
      "{{count}} 名の稼働が少ない可能性があります。再配置を検討してください。",

    recommendationHealthy: "全体の人員配置は良好です。",
  },
};

export default workforceInsight;
