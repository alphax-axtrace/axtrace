const controlTowerValidationGuide = {
  qualityValidationGuide: "质量验证指南",

  qualityValidationStep1Title: "1. 选择工作中心或产品",
  qualityValidationStep1Description:
    "从验证表中选择工作中心，并展开以调查特定产品。",

  qualityValidationStep2Title: "2. 应用验证筛选条件",
  qualityValidationStep2Description:
    "可选筛选条件包括日期范围和生产订单（PO），以缩小调查范围。",

  qualityValidationStep3Title: "3. 审查追溯证据",
  qualityValidationStep3Description:
    "审查质量率、OK数量、NG数量、MES报表、生产订单以及MES原始证据。",

  qualityValidationStep4Title: "4. 与MES核对",
  qualityValidationStep4Description:
    "比较生产订单汇总、MES原始证据以及导出的CSV记录。",

  qualityValidationStep5Title: "5. 导出用于审计",
  qualityValidationStep5Description:
    "将MES证据导出为CSV，用于Excel验证、工程审核和审计。",

  qualityFormulaTitle: "质量公式",
  qualityFormulaDescription: "质量（%）= OK数量 ÷（OK数量 + NG数量）× 100",

  performanceValidationGuide: "性能验证指南",

  performanceValidationStep1Title: "1. 选择工作中心或PO",
  performanceValidationStep1Description:
    "从性能表中选择工作中心，并使用PO搜索调查特定生产订单。",

  performanceValidationStep2Title: "2. 应用性能筛选条件",
  performanceValidationStep2Description:
    "使用日期范围和生产订单（PO）筛选性能追溯证据。",

  performanceValidationStep3Title: "3. 审查HMLV证据",
  performanceValidationStep3Description:
    "审查实际产量、标准UPH、理想生产时间、运行时间以及性能率。",

  performanceValidationStep4Title: "4. 验证标准UPH或周期时间",
  performanceValidationStep4Description:
    "确认产品或生产订单具有有效的标准UPH或周期时间参考值。",

  performanceValidationStep5Title: "5. 导出用于审计",
  performanceValidationStep5Description:
    "当产量、运行时间或标准数据与MES或ERP记录不一致时，导出证据或创建验证案例。",

  performanceFormulaTitle: "HMLV性能公式",
  performanceFormulaDescription:
    "性能（%）= 理想生产时间 ÷ 运行时间 × 100，其中理想生产时间 = Σ（实际产量 ÷ 标准UPH）",
};

export default controlTowerValidationGuide;
