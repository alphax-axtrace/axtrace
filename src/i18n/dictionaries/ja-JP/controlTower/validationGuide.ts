const controlTowerValidationGuide = {
  qualityValidationGuide: "品質検証ガイド",

  qualityValidationStep1Title: "1. 作業センターまたは製品を選択",
  qualityValidationStep1Description:
    "検証テーブルから作業センターを選択し、必要に応じて展開して特定の製品を調査します。",

  qualityValidationStep2Title: "2. 検証フィルターを適用",
  qualityValidationStep2Description:
    "日付範囲や生産オーダー（PO）などのフィルターを使用して調査範囲を絞り込みます。",

  qualityValidationStep3Title: "3. トレース証跡を確認",
  qualityValidationStep3Description:
    "品質率、良品数量、不良数量、MESレポート、生産オーダー、およびMES生データを確認します。",

  qualityValidationStep4Title: "4. MESと照合",
  qualityValidationStep4Description:
    "生産オーダー集計、MES生データ、およびCSV出力結果を比較します。",

  qualityValidationStep5Title: "5. 監査用にエクスポート",
  qualityValidationStep5Description:
    "MES証跡をCSVへ出力し、Excel検証、技術レビュー、および監査に利用します。",

  qualityFormulaTitle: "品質計算式",
  qualityFormulaDescription:
    "品質（%）＝ 良品数量 ÷（良品数量＋不良数量）×100。",

  performanceValidationGuide: "性能検証ガイド",

  performanceValidationStep1Title: "1. 作業センターまたはPOを選択",
  performanceValidationStep1Description:
    "性能テーブルから作業センターを選択し、必要に応じてPO検索で特定の生産オーダーを調査します。",

  performanceValidationStep2Title: "2. 性能フィルターを適用",
  performanceValidationStep2Description:
    "日付範囲や生産オーダー（PO）で性能証跡を絞り込みます。",

  performanceValidationStep3Title: "3. HMLV証跡を確認",
  performanceValidationStep3Description:
    "実績数量、標準UPH、理想生産時間、稼働時間、および性能率を確認します。",

  performanceValidationStep4Title: "4. 標準UPHまたはサイクルタイムを検証",
  performanceValidationStep4Description:
    "製品または生産オーダーに有効な標準UPHまたはサイクルタイムが設定されているか確認します。",

  performanceValidationStep5Title: "5. 監査用にエクスポート",
  performanceValidationStep5Description:
    "MESまたはERPと一致しない場合は証跡を出力し、検証ケースを作成します。",

  performanceFormulaTitle: "HMLV性能計算式",
  performanceFormulaDescription:
    "性能（%）＝ 理想生産時間 ÷ 稼働時間 ×100。理想生産時間＝Σ（実績数量 ÷ 標準UPH）。",
};

export default controlTowerValidationGuide;
