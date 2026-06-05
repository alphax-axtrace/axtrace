const adminSummary = {
  pagination: {
    showing: "表示",
    of: "/",
    page: "ページ",
  },

  actions: {
    prev: "前へ",
    next: "次へ",
  },

  common: {
    yes: "はい",
    no: "いいえ",
  },

  sections: {
    workers: "従業員",
    outlets: "拠点",
    requirements: "要員要件",
    availability: "可用性",
    locationSubtitle: "...",
    operatingSubtitle: "...",
    requirementSubtitle: "...",
  },

  workers: {
    id: "ID",
    name: "氏名",
    type: "区分",
    zone: "ゾーン",
    maxHours: "最大時間",
  },

  outlets: {
    id: "ID",
    name: "拠点名",
    zone: "ゾーン",
    halal: "ハラル",
  },

  requirements: {
    outlet: "拠点",
    dow: "曜日",
    shift: "シフト",
    start: "開始",
    end: "終了",
    headcount: "必要人数",
  },

  availability: {
    workerId: "従業員ID",
    date: "日付",
    available: "可",
    preferredShift: "希望シフト",
  },

  empty: {
    workers: "従業員データなし",
    outlets: "拠点データなし",
    requirements: "要件データなし",
    availability: "可用性データなし",
  },
};

export default adminSummary;