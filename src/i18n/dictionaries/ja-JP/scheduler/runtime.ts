const runtime = {
  liveRuntime: "稼働状況",
  title: "当日運用管理",
  updatedJustNow: "更新済",
  loadingAssignments: "最新の勤務データを読み込み中",
  loadingWorkers: "読み込み対象スタッフ数",

  awaiting: "応答待ち",
  accepted: "承諾済",
  rejected: "辞退",
  sent: "送信済",
  offline: "オフライン",
  noResponse: "未応答",
  noWorkersFound: "対象従業員なし",
  off: "OFF",
  workedThisWeek: "今週勤務",
  searchWorker: "従業員検索...",
  unknownOutlet: "未設定拠点",

  today: "本日",
  clear: "クリア",
  selected: "選択中",

  filterLabels: {
    outlet: "拠点",
    type: "区分",
    workers: "従業員",
  },

  filters: {
    pt: "PT",
    ft: "FT",
    floater: "フローター",
    awaiting: "応答待ち",
    rejected: "辞退",
    all: "すべて",
    accepted: "承諾済",
  },

  notifyState: {
    sendable: "送信可能",
    pending: "応答待ち",
    accepted: "承諾済",
    unavailable: "対象外",
  },

  tabs: {
    runtime: "運用",
    staffing: "要員",
  },

  workerType: {
    fullTime: "FT",
    partTime: "PT",
    floater: "FL",
    workPermit: "WP",
    relief: "RF",
  },

  recommendationEngine: {
    availableForShiftWindow: "シフト時間帯に勤務可能",
    partiallyAvailable: "一部の時間帯で勤務可能",
    noExistingShiftOnDate: "当日の既存シフトなし",
    sameOutletSameDate: "同日に同じ店舗へ割り当て済み",
    floaterFlexibleWorker: "フレキシブルスタッフ",
    fullTimeWorker: "フルタイムスタッフ",
    partTimeWorker: "パートタイムスタッフ",
    overlappingExistingShift: "既存シフトと重複",
    availabilityConflict: "勤務可能時間の競合",
  },
};

export default runtime;
