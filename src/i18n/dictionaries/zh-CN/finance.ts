const finance = {
  title: "财务运营",
  subtitle: "查看应付账款发票、审批、文件及付款状态。",

  searchPlaceholder: "搜索发票、供应商、收款方、部门",

  invoice: "发票",
  invoices: "发票",

  filters: {
    allStatuses: "所有状态",
    allStages: "所有阶段",
    allCurrencies: "所有币种",
    allEntities: "所有实体",
    allDepartments: "所有部门",
  },
  create: {
    title: "新建AP发票",
    subtitle: "创建发票草稿并附加支持文件。",
    saveDraft: "保存草稿",
    savingDraft: "正在保存草稿...",
    requiredError: "请填写所有必填字段。",
  },
  sections: {
    actions: "操作",
    details: "发票详情",
    workflow: "审批流程",
    documents: "文件",
    timeline: "审批记录",
    createFields: "发票资料",
    invoiceBasics: "发票资料",
    datesAndAmounts: "日期与金额",
    accounting: "会计分类",
    notes: "备注",
  },

  fields: {
    invoiceRef: "发票编号",
    invoiceNumber: "发票号码",
    vendor: "供应商",
    payee: "收款方",
    status: "状态",
    currentStage: "当前阶段",
    amount: "金额",
    currency: "币种",
    dueDate: "到期日期",
    plannedPaymentDate: "计划付款日期",
    billingDate: "账单日期",
    department: "部门",
    group: "组别",
    accountCode: "会计科目代码",
    accountCategory: "会计科目类别",
    costCategory: "费用类别",
    description: "说明",
    createdBy: "创建人",
    updatedBy: "更新人",
    submittedAt: "提交时间",
    updatedAt: "更新时间",
    entity: "实体",
    subtotal: "小计",
    tax: "税额",
    totalAmount: "总金额",
    gstClaimable: "可申报 GST",
    project: "项目",
    itemisationMode: "明细模式",
    taxAmount: "税额",
  },
  itemisation: {
    simple: "普通发票",
    multiLine: "多行明细发票",
    multiLineEnabled: "已启用多行明细。明细输入表将在此处显示。",
    lineItems: "明细行",
    description: "描述",
    category: "类别",
    department: "部门",
    amount: "金额",
  },
  actions: {
    submit: "提交",
    approve: "批准",
    reject: "拒绝",
    clarify: "要求澄清",
    mark_paid: "标记已付款",
    noActions: "当前角色没有可执行操作。",
  },

  status: {
    DRAFT: "草稿",
    APPROVED: "已批准",
    PAID: "已付款",
    REJECTED: "已拒绝",
    CLARIFICATION_REQUIRED: "需要澄清",
    PENDING_HOD: "等待部门主管审批",
    PENDING_EXECUTIVE: "等待管理层审批",
    PENDING_COMMITTEE_CALL: "等待委员会审批",
    PENDING_FINANCE_REVIEW: "等待财务审核",
    PENDING_FINANCE_AUTHORISATION: "等待财务授权",
    unknown: "未知",
  },

  documents: {
    upload: "上传文件",
    noDocuments: "暂无文件。",
    previewEnabled: "点击文件进行预览。",
  },

  timeline: {
    noEvents: "暂无审批记录。",
  },

  empty: {
    noInvoices: "未找到发票。",
    selectInvoice: "请选择一张发票。",
  },

  processing: "处理中...",

  workflowStages: {
    DRAFT: "草稿",
    HOD: "部门主管审批",
    EXECUTIVE: "管理层审批",
    COMMITTEE_CALL: "委员会审核",
    FINANCE_REVIEW: "财务审核",
    FINANCE_AUTHORISATION: "财务批准",
    PAID: "已付款",
  },

  validation: {
    invoiceDocumentRequired: "需要上传发票文件",

    invoiceDocumentRequiredHelp: "请先上传发票文件，然后再提交此发票。",

    missingRequiredDocuments: "缺少必需文件",

    uploadRequiredDocuments: "请在提交前上传所有必需文件。",
    requiredBeforeSubmission: "提交前必需",
  },
  loadingPreview: "正在加载预览...",

  uploadInvoiceDocuments: "上传发票文件",

  uploadInvoiceDocumentsHelp: "支持 PDF、PNG、JPG 和 JPEG 文件。",
};

export default finance;
