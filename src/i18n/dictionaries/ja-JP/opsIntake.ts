const opsIntake = {
  title: "シチュエーションセンター",
  subtitle:
    "検証または対応が必要な運用状況を確認します。",

  queue: {
    title: "検証キュー",
    empty: "検証ケースが見つかりません。",
    loading: "検証ケースを読み込み中...",
    error: "検証ケースを読み込めません。",
    allCases: "すべてのケース",
    quality: "品質",
    performance: "性能",
    caseCount: "{count} 件",
  },

  filters: {
    plant: "工場",
    domain: "ドメイン",
    status: "ステータス",
    issueType: "問題タイプ",
    all: "すべて",
    clear: "フィルターをクリア",
  },

  actions: {
    refresh: "更新",
    save: "保存",
    resolve: "解決",
    reject: "却下",
    generateMissingCases:
      "不足している検証ケースを生成",
    loadMore: "さらに読み込む",
    close: "閉じる",
  },

  fields: {
    caseId: "ケース ID",
    component: "コンポーネント",
    domain: "ドメイン",
    plant: "工場",
    issueType: "問題タイプ",
    severity: "重要度",
    status: "ステータス",
    validationNotes: "検証メモ",
    resolutionSummary: "解決内容",
    assignedTo: "担当者",
    assignedGroup: "担当グループ",
    evidenceSnapshot: "証跡スナップショット",
    sourceTraceability: "ソース追跡情報",
    sourceEntity: "ソースエンティティ",
    sourcePk: "ソース PK",
    sourceSk: "ソース SK",
    createdAt: "作成日時",
    createdBy: "作成者",
    updatedAt: "更新日時",
    updatedBy: "更新者",
    resolvedAt: "解決日時",
    resolvedBy: "解決者",
  },

  status: {
    open: "未対応",
    inReview: "レビュー中",
    resolved: "解決済み",
    rejected: "却下",
  },

  severity: {
    low: "低",
    medium: "中",
    high: "高",
    critical: "重大",
  },

  domain: {
    quality: "品質",
    performance: "性能",
  },

  empty: {
    noSelection:
      "検証ケースを選択してください。",
    noEvidence:
      "利用可能な証跡スナップショットがありません。",
    noSource:
      "利用可能なソース追跡情報がありません。",
  },

  messages: {
    saved:
      "検証ケースを更新しました。",
    resolved:
      "検証ケースを解決しました。",
    generated:
      "不足している検証ケースを生成しました。",
  },
};

export default opsIntake;