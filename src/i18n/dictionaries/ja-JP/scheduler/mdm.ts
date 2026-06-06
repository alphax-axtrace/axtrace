// ja-JP
const mdm = {
  outlets: {
    modal: {
      createTitle: "店舗作成",
      editTitle: "店舗編集",
      eyebrow: "店舗マスタ",
      subtitle:
        "Scheduler・WhatsApp・Payroll・Control Towerで再利用するLOCATIONマスタデータを管理します。",
      close: "閉じる",
      cancel: "キャンセル",
      save: "店舗を保存",
    },

    sections: {
      basic: "基本情報",
      location: "住所 / 地理情報",
      locationSubtitle: "住所、国、タイムゾーン、郵便番号情報。",
      operating: "営業情報",
      operatingSubtitle:
        "営業日、営業時間、Excel行単位の営業スロット。",
      requirement: "要件情報",
      requirementSubtitle:
        "元ファイルからのスキル、必要人数、要件メモ。",
      alias: "検索エイリアス",
      requirementSubtitleMatching:
        "店舗希望、スキル、スタッフマッチング属性。",
      coverage: "カバレッジ要件",
      coverageSubtitle: "営業人員カバレッジ設定。",
    },
    coverage: {
      add: "カバレッジを追加",
      remove: "削除",
      startTime: "開始時間",
      endTime: "終了時間",
      skill: "スキル",
      gender: "性別要件",
      requiredWorkers: "必要人数",
      days: "営業日",
      notConfigured: "カバレッジ要件が設定されていません。",
      selectSkill: "スキルを選択",
    },
  },

  status: {
    active: "有効",
    inactive: "無効",
  },

  gender: {
    any: "指定なし",
    male: "男性",
    female: "女性",
  },
};

export default mdm;