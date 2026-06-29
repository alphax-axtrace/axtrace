const finance = {
  title: "財務業務",
  subtitle: "買掛金請求書、承認状況、関連書類、および支払状況を確認します。",

  searchPlaceholder: "請求書、ベンダー、支払先、部門を検索",

  invoice: "請求書",
  invoices: "請求書一覧",

  filters: {
    allStatuses: "すべてのステータス",
    allStages: "すべてのステージ",
    allCurrencies: "すべての通貨",
    allEntities: "すべての事業体",
    allDepartments: "すべての部門",
  },
  create: {
    title: "新規AP請求書",
    subtitle: "下書き請求書を作成し、関連書類を添付します。",
    saveDraft: "下書きを保存",
    savingDraft: "下書きを保存中...",
    requiredError: "必須項目をすべて入力してください。",
  },
  sections: {
    actions: "アクション",
    details: "請求書詳細",
    workflow: "ワークフロー",
    documents: "ドキュメント",
    timeline: "承認履歴",
    createFields: "請求書項目",
    invoiceBasics: "請求書基本情報",
    datesAndAmounts: "日付・金額",
    accounting: "会計",
    notes: "備考",
  },

  fields: {
    invoiceRef: "請求書参照番号",
    invoiceNumber: "請求書番号",
    vendor: "ベンダー",
    payee: "支払先",
    status: "ステータス",
    currentStage: "現在のステージ",
    amount: "金額",
    currency: "通貨",
    dueDate: "支払期限",
    plannedPaymentDate: "予定支払日",
    billingDate: "請求日",
    department: "部門",
    group: "グループ",
    accountCode: "勘定科目コード",
    accountCategory: "勘定科目区分",
    costCategory: "費用カテゴリ",
    description: "説明",
    createdBy: "作成者",
    updatedBy: "更新者",
    submittedAt: "提出日時",
    updatedAt: "更新日時",

    entity: "法人",
    subtotal: "小計",
    tax: "税額",
    totalAmount: "合計金額",
    gstClaimable: "GST控除対象",
    project: "プロジェクト",
    itemisationMode: "明細方式",
    taxAmount: "税額",
  },
  itemisation: {
    simple: "単一請求書",
    multiLine: "複数明細請求書",
    multiLineEnabled:
      "複数明細が有効です。明細入力テーブルはここに表示されます。",
    lineItems: "明細行",
    description: "説明",
    category: "カテゴリ",
    department: "部門",
    amount: "金額",
  },
  actions: {
    submit: "提出",
    approve: "承認",
    reject: "却下",
    clarify: "確認依頼",
    mark_paid: "支払済みにする",
    noActions: "この権限では利用可能な操作はありません。",
  },

  status: {
    DRAFT: "下書き",
    APPROVED: "承認済み",
    PAID: "支払済み",
    REJECTED: "却下済み",
    CLARIFICATION_REQUIRED: "確認が必要",
    PENDING_HOD: "部門長承認待ち",
    PENDING_EXECUTIVE: "経営陣承認待ち",
    PENDING_COMMITTEE_CALL: "委員会確認待ち",
    PENDING_FINANCE_REVIEW: "財務レビュー待ち",
    PENDING_FINANCE_AUTHORISATION: "財務承認待ち",
    unknown: "不明",
  },

  documents: {
    upload: "ドキュメントをアップロード",
    noDocuments: "ドキュメントはありません。",
    previewEnabled: "ドキュメントをクリックしてプレビューしてください。",
  },

  timeline: {
    noEvents: "承認履歴はありません。",
  },

  empty: {
    noInvoices: "請求書が見つかりません。",
    selectInvoice: "請求書を選択してください。",
  },

  processing: "リクエストを処理中...",
  loadingPreview: "読込中...",

  uploadInvoiceDocuments: "請求書添付",

  uploadInvoiceDocumentsHelp: "ファイルを追加してください。",

  workflowStages: {
    DRAFT: "下書き",
    HOD: "部門責任者承認",
    EXECUTIVE: "経営承認",
    COMMITTEE_CALL: "委員会審査",
    FINANCE_REVIEW: "財務レビュー",
    FINANCE_AUTHORISATION: "財務承認",
    PAID: "支払済み",
  },

  validation: {
    invoiceDocumentRequired: "請求書類が必要です",

    invoiceDocumentRequiredHelp:
      "請求書を提出する前に、請求書類をアップロードしてください。",

    missingRequiredDocuments: "必須書類が不足しています",

    uploadRequiredDocuments:
      "提出前に必須書類をすべてアップロードしてください。",
    requiredBeforeSubmission: "提出前に必要です",
  },
};

export default finance;
