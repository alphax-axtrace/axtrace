const common = {
  /* ===== CORE ACTIONS ===== */
  language: "言語",
  save: "保存",
  cancel: "キャンセル",
  close: "閉じる",
  clear: "クリア",
  open: "開く",
  loading: "読込中...",
  settings: "設定",
  search: "検索",
  available: "利用可能",
  reload: "再読込",
  confirm: "確認",
  notify: "通知",
  generate: "生成",
  publish: "公開",
  run: "実行",
  back: "戻る",
  next: "次へ",
  prev: "前へ",
  edit: "編集",
  update: "更新",
  delete: "削除",
  add: "追加",

  /* ===== STATUS ===== */
  ready: "準備完了",
  thinking: "処理中...",
  saving: "保存中...",
  copied: "コピー済み",

  /* ===== MODE ===== */
  conversational: "対話",
  operational: "運用",

  /* ===== MODE (UI LABELS) ===== */
  interactionMode: "モード",
  structuredExecution: "標準業務フロー",
  mode: "モード",

  /* ===== DESCRIPTIVE TEXT ===== */
  guidedDialogue: "ガイド付き対話",

  /* ===== CHAT / PANEL ===== */
  jumpToLatest: "最新へ",
  tip: "ヒント",
  appLabel: "アプリ",
  newLabel: "新規",
  noAnswerReturned: "結果が返されませんでした。",
  errorOccurred: "エラーが発生しました。",
  assetInsight: "資産分析",
  confidence: "信頼度",
  copyJson: "JSONコピー",
  keyFindings: "分析結果",
  recommendedActions: "推奨対応",
  copyMessage: "コピー",
  copy: "コピー",
  executeTaskPlaceholder: "タスクを実行...",
  sendHelperText: "Enter送信 • Shift+Enter改行 • ↑前回タスク",

  /* ===== COMPOSER ===== */
  collapse: "閉じる",
  expand: "展開",
  executing: "実行中...",
  running: "実行中",
  runningSelected: "実行中...",
  runPinnedTask: "固定タスク実行",
  unpin: "固定解除",
  unpinTask: "固定タスク解除",
  rerunTask: "再実行",
  pin: "固定",
  pinTask: "タスク固定",
  sharedTasksHint: "共有タスク • タップで実行 • 固定で常時表示 • ↑呼出",
  send: "送信",

  /* ===== INSPECTOR / PAGING ===== */
  showMore: "もっと見る",
  showing: "表示中",
  showLessReset: "表示を減らす",
  updating: "更新中...",
  page: "ページ",
  total: "合計",
  of: "/",

  /* ===== GENERIC META ===== */
  by: "担当",

  cruDocuments: {
    attachments: "ドキュメント",

    attachmentsHelp: "下書き保存前に請求書ファイルを添付してください。",

    addFiles: "ファイル追加",

    dropzoneTitle: "ドキュメント選択",

    dropzoneHelp: "複数ファイルを選択し、入力中にプレビューできます。",

    preview: "プレビュー",

    previewPanel: "プレビュー",

    noDocumentSelected: "ドキュメント未選択",

    selectDocumentToPreview: "プレビューするドキュメントを選択してください。",

    document: "ドキュメント",

    open: "開く",

    openDocument: "ドキュメントを開く",

    previewUnavailable: "プレビューできません。",

    pdfPreviewUnavailable: "PDFプレビューできません。",

    previewNotSupported: "プレビュー未対応",

    loadingPreview: "プレビュー読込中...",

    uploadInvoiceDocuments: "請求書アップロード",

    uploadInvoiceDocumentsHelp:
      "ファイルをドラッグ＆ドロップするか選択してください。",
  },

  select: "選択",
  expandAll: "すべて展開",
  collapseAll: "すべて閉じる",
  apply: "適用",
  axQueue: {
    reviewQueueTitle: "AIレビューキュー",
    filtersTitle: "フィルター",

    expandAll: "すべて展開",
    collapseAll: "すべて折りたたむ",
    clearAll: "すべてクリア",
    statsTitle: "統計",
    filters: {
      intentAll: "意図: すべて",
      outletAll: "拠点: すべて",
      workerAll: "作業者: すべて",
      sourceAll: "ソース: すべて",
    },

    type: {
      finance: "財務",
      ops: "運用",
      control: "コントロールタワー",
      system: "システム",
    },

    status: {
      open: "未対応",
      pending: "レビュー中",
      resolved: "解決済み",
    },

    empty: "キューに項目がありません。",
    clearFilters: "フィルターをクリア",
    activeFilters: "適用中のフィルター",
  },

  sortBy: "並び替え",

  sortNewest: "新しい順",
  sortOldest: "古い順",
  sortRecentlyUpdated: "更新日時順",

  sortPriority: "優先度",
  sortStatus: "ステータス",

  sortAmount: "金額",
  sortDueDate: "支払期限",
  sortStage: "承認段階",
};

export default common;
