const controlTowerValidationGuide = {
  qualityValidationGuide: "How to Validate Quality",

  qualityValidationStep1Title: "1. Select Work Center or Product",
  qualityValidationStep1Description:
    "Choose a work center from the validation table. Expand a work center to investigate a specific product.",

  qualityValidationStep2Title: "2. Apply Validation Filters",
  qualityValidationStep2Description:
    "Optional filters include Date Range and Production Order (PO) to narrow the investigation scope.",

  qualityValidationStep3Title: "3. Review Trace Evidence",
  qualityValidationStep3Description:
    "Review Quality %, OK Qty, NG Qty, MES Reports, Production Orders, and Raw MES Evidence.",

  qualityValidationStep4Title: "4. Validate Against MES",
  qualityValidationStep4Description:
    "Compare Production Order Summary, Raw MES Evidence, and exported CSV records.",

  qualityValidationStep5Title: "5. Export for Audit",
  qualityValidationStep5Description:
    "Export MES Evidence to CSV for Excel validation, engineering review, and audit purposes.",

  qualityFormulaTitle: "Quality Formula",
  qualityFormulaDescription: "Quality (%) = OK Qty ÷ (OK Qty + NG Qty) × 100.",

  performanceValidationGuide: "How to Validate Performance",

  performanceValidationStep1Title: "1. Select Work Center or PO",
  performanceValidationStep1Description:
    "Choose a work center from the performance table. Use PO Search to investigate a specific Production Order when required.",

  performanceValidationStep2Title: "2. Apply Performance Filters",
  performanceValidationStep2Description:
    "Optional filters include Date Range and Production Order (PO) to narrow the performance trace evidence.",

  performanceValidationStep3Title: "3. Review HMLV Evidence",
  performanceValidationStep3Description:
    "Review Actual Output, Standard UPH, Ideal Production Time, Run Time, and Performance %. For HMLV production, validation should focus on weighted standard time instead of a single fixed UPH.",

  performanceValidationStep4Title: "4. Validate Standard UPH or Cycle Time",
  performanceValidationStep4Description:
    "Verify that the product or Production Order has a valid Standard UPH or Cycle Time reference. Missing or incorrect standards should be validated before Performance is trusted.",

  performanceValidationStep5Title: "5. Export for Audit",
  performanceValidationStep5Description:
    "Export trace evidence or raise a validation case when output quantity, runtime evidence, or standards do not match MES or ERP records.",

  performanceFormulaTitle: "HMLV Performance Formula",
  performanceFormulaDescription:
    "Performance (%) = Ideal Production Time ÷ Run Time × 100. Ideal Production Time = Σ(Actual Output Qty ÷ Standard UPH).",
};

export default controlTowerValidationGuide;
