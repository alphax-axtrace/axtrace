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
    basic: {
      outletName: "店舗名",
      outletId: "店舗ID",
      status: "ステータス",
      rawName: "元の名称",
      country: "国",
      timeZone: "タイムゾーン",
      postalCode: "郵便番号",
      postalLabel: "郵便番号ラベル",
      address: "住所",
      operatingDays: "営業日",
      startTime: "開始時間",
      endTime: "終了時間",
      operatingSlots: "営業時間帯",
      requiredWorkers: "必要スタッフ数",
      requiredSkill: "必要スキル",
      requiredSkills: "必要スキル",
      genderRequirement: "性別要件",
      rawRequirementNotes: "元の要件メモ",
      searchAliases: "検索エイリアス",
      outlet: "店舗",
      start: "開始",
      end: "終了",
      days: "日数",
      skill: "スキル",
    },
    placeholders: {
      address: "例: 19 Purvis St, Singapore 188598",
      requiredSkill: "例: DW",
      requiredSkills: "DW, KH, CS",
      operatingDays: "月曜〜日曜",
      genderRequirement: "男性・女性",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM、Chin Chin、レストラン名",
      operatingSlots: "月曜〜日曜 | 10:00-22:00 | DW | 男性・女性",
      rawRequirementNotes:
        "皿洗い、レジ担当、男女要件",
      typeSkill: "スキルを入力して Enter を押してください",
      addAnotherSkill: "別のスキルを追加",
    },
    country: {
      sg: "シンガポール",
      my: "マレーシア",
      cn: "中国",
    },
    timezone: {
      sg: "Asia/Singapore",
      my: "Asia/Kuala_Lumpur",
      cn: "Asia/Shanghai",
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

  salary: {
    sectionTitle: "給与情報",
    sectionSubtitle: "給与マスターデータ用の従業員給与情報。",
    payType: "給与形態",
    hourly: "時給",
    monthly: "月給",
    daily: "日給",
    hourlyRate: "時給",
    dailySalary: "日給",
    monthlySalary: "月給",
    workingPackage: "勤務パッケージ",
    annualLeaveEntitlementDays: "年次有給休暇",
    medicalLeaveEntitlementDays: "病気休暇",
  },

  salaryPlaceholders: {
    hourlyRate: "例: 7.50",
    dailySalary: "例: 100",
    monthlySalary: "例: 2800",
    workingPackage: "例: 週6日勤務",
    annualLeaveEntitlementDays: "例: 7",
    medicalLeaveEntitlementDays: "例: 14",
  },
};

export default mdm;