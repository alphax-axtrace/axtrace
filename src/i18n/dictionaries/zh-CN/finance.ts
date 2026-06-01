const finance = {
  title: "财务运营",
  subtitle:
    "查看应付账款发票、审批、文件及付款状态。",

  searchPlaceholder:
    "搜索发票、供应商、收款方、部门",

  invoice: "发票",
  invoices: "发票",

  filters: {
    allStatuses: "所有状态",
    allStages: "所有阶段",
    allCurrencies: "所有币种",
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
    PENDING_FINANCE_AUTHORISATION:
      "等待财务授权",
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
cruDocuments: {
  attachments: "文件",

  attachmentsHelp:
    "在保存草稿前上传发票及相关文件。",

  addFiles: "添加文件",

  dropzoneTitle:
    "选择文件",

  dropzoneHelp:
    "可选择多个文件，并在填写表单时进行预览。",

  preview: "预览",

  previewPanel: "预览",

  noDocumentSelected:
    "尚未选择文件",

  selectDocumentToPreview:
    "请选择文件进行预览。",
}
};

export default finance;