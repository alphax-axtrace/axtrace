const controlTowerValidationQueue = {
  validationQueue: {
    title: "検証キュー",
    subtitle: "人による確認が必要な検証ケースを確認します。",

    queue: {
      empty: "検証ケースが見つかりません。",
      loading: "検証ケースを読み込み中...",
      error: "検証ケースを読み込めません。",
      allCases: "すべてのケース",
      caseCount: "{count} 件",
    },

    stats: {
      all: "すべて",
      open: "未対応",
      inReview: "レビュー中",
      resolved: "解決済み",
      closed: "クローズ済み",
      critical: "重大",
      high: "高",
      medium: "中",
      low: "低",
    },

    domain: {
      quality: "品質",
      performance: "性能",
      availability: "可用性",
    },

    status: {
      open: "未対応",
      inReview: "レビュー中",
      resolved: "解決済み",
      closed: "クローズ済み",
    },

    severity: {
      low: "低",
      medium: "中",
      high: "高",
      critical: "重大",
    },
    issueType: {
      MISSING_STANDARD_UPH: "標準UPH未設定",
      ERP_MAPPING_REVIEW_REQUIRED: "ERPマッピング確認が必要",
      LOW_MAPPING_CONFIDENCE: "マッピング信頼度が低い",
      QUALITY_REASON_REQUIRED: "品質理由の入力が必要",
    },
    type: {
      control: "コントロールタワー",
      system: "システム",
      finance: "財務",
      ops: "運用",
    },

    fields: {
      status: "ステータス",
      domain: "ドメイン",
      severity: "重要度",
      plant: "工場",
      issueType: "問題タイプ",
      component: "コンポーネント",
      validationNotes: "検証メモ",
      assignedTo: "担当者",
      createdAt: "作成日時",
      mo: "製造オーダー",
      product: "製品",
      workCenter: "作業センター",
      process: "工程",
      output: "生産数量",
      runtime: "稼働時間",
      uph: "UPH",
      selectedCase: "選択されたケース",
    },

    actions: {
      refresh: "更新",
      loadMore: "さらに読み込む",
      clearFilters: "フィルターをクリア",
      generatePerformanceCases: "パフォーマンス検証ケース生成",
      generating: "生成中...",
    },

    performance: {
      inlineFix: "パフォーマンス修正",
      enterUph: "UPHを入力",
      previewPerformance: "パフォーマンス予測",
      applyScope: "適用範囲",
      scopeGroup: "製品 + 工程 + 作業センター",
      scopeMo: "このPOのみ",
      affectedCases: "対象ケース",
      apply: "確定して置換",
      resolutionGroup:
        "製品／工程／作業センターグループの標準UPHを確定しました。",
      resolutionMo: "このPOの標準UPHを確定しました。",
    },
  },
};

export default controlTowerValidationQueue;
