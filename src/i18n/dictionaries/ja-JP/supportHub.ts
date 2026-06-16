const supportHub = {
  title: "サポート",
  subtitle: "問題、問い合わせ、改善要望、対応状況を管理します。",

  searchPlaceholder: "チケット、依頼者、拠点、カテゴリを検索…",

  allStatuses: "全ステータス",
  allPriorities: "全優先度",
  allTypes: "全タイプ",
  allCategories: "すべてのカテゴリ",

  ticket: "チケット",
  ticketRef: "チケット番号",
  ticketType: "種別",
  ticketTitle: "タイトル",
  description: "説明",

  status: "ステータス",
  priority: "優先度",
  type: "タイプ",
  category: "カテゴリ",
  location: "拠点",

  requester: "依頼者",
  requesterName: "依頼者名",
  requesterEmail: "依頼者メール",

  assignment: "担当",
  supportLevel: "サポートレベル",
  assignedGroup: "担当グループ",
  coordinatorGroup: "調整グループ",
  watcherGroup: "閲覧グループ",

  timeline: "履歴",
  comments: "コメント",
  documents: "ドキュメント",
  resolution: "解決内容",
  customerFeedback: "顧客フィードバック",

  workflow: "ワークフロー",
  conversation: "会話",
  customerRequest: "顧客リクエスト",
  supportReply: "サポート返信",

  createTicket: "チケット作成",
  updateTicket: "チケット更新",
  selectTicket: "チケットを選択",
  noTickets: "チケットが見つかりません。",
  loadingTickets: "チケット読込中…",
  loadingTicket: "チケット詳細読込中…",

  documentMetadataOnly:
    "ドキュメント情報のみ表示します。このMVPではアップロードとプレビューは無効です。",
  noDocuments: "ドキュメントはありません。",

  preview: "プレビュー",
  previewDocument: "ドキュメントプレビュー",
  documentPreview: "ドキュメントプレビュー",
  loadingPreview: "プレビュー読込中…",
  previewUnavailable: "プレビューできません。",
  pdfPreviewUnavailable: "PDFプレビューできません。",
  previewNotSupported: "プレビュー未対応",
  openDocument: "ドキュメントを開く",
  failedToLoadPreview: "プレビュー読込に失敗しました。",
  missingDocumentReference: "ドキュメント参照がありません。",
  documentPreviewEnabled:
    "プレビュー可能です。このチケットに追加ドキュメントをアップロードできます。",

  noTimeline: "履歴はありません。",
  noComments: "コメントはありません。",

  statusNew: "新規",
  statusInProgress: "対応中",
  statusWaitingRequester: "依頼者待ち",
  statusResolved: "解決済み",
  statusClosed: "完了",

  priorityCritical: "重大",
  priorityHigh: "高",
  priorityMedium: "中",
  priorityLow: "低",

  typeIssue: "問題",
  typeEnhancement: "改善",
  typeWishlist: "要望",
  typeQuestion: "質問",

  levelL1: "L1",
  levelL2: "L2",
  levelL3: "L3",

  groupL1Support: "L1サポート",
  groupL2Support: "L2サポート",
  groupApplicationSupport: "アプリサポート",
  groupMesSupport: "MESサポート",
  groupIntegrationSupport: "連携サポート",
  groupServiceDelivery: "サービス提供",
  groupServiceManager: "サービス管理",

  attachments: "添付ファイル",
  attachmentsHelp:
    "1つ以上のファイルを選択してください。アップロードはチケット作成後に開始されます。",
  addFiles: "ファイル追加",
  details: "詳細",

  addComment: "コメント追加",
  commentPlaceholder:
    "更新内容、調査メモ、顧客連絡、サポート対応内容を入力してください...",

  resolutionSummary: "解決概要",
  resolutionPlaceholder:
    "解決前に、修正内容、確認内容、完了内容を記載してください。",

  categories: {
    general_support: "一般サポート",
    application: "アプリ",
    mesReporting: "MESレポート",
    integration: "連携",
    dataSync: "データ同期",
    access: "アクセス / ログイン",

    scheduler: "シフト管理",
    availability: "勤務可否",
    whatsapp: "WhatsApp",
    payroll: "給与",

    sales_traction: "営業管理",
    support_hub: "サポート",
    platform: "プラットフォーム",

    quality_validation: "品質検証",
    control_tower: "統合監視",
    productionOrder: "製造指図",
    reporting: "レポート",
    mes: "MES",
    axtrace: "AxTrace",
  },

  ticketActions: "チケット操作",

  startWork: "対応開始",
  waitingRequester: "依頼者待ち",
  resumeWork: "対応再開",
  resolveTicket: "解決",
  closeTicket: "完了",
  timelineStatusChanged: "ステータス変更",
  timelineCommentAdded: "コメント追加",
  timelineTicketResolved: "チケット解決",
  timelineTicketClosed: "チケット完了",
  timelineWaitingRequester: "依頼者返信待ち",
  timelineWorkStarted: "対応開始",
  timelineWorkResumed: "対応再開",

  cruDocuments: {
    attachments: "ドキュメント",
    attachmentsHelp:
      "請求書、見積書、スクリーンショット、関連資料を添付してください。",
    addFiles: "ファイル追加",
    dropzoneTitle: "ドキュメント選択",
    dropzoneHelp: "複数ファイルを選択し、入力中にプレビューできます。",
    preview: "プレビュー",
    previewPanel: "プレビュー",
    noDocumentSelected: "ドキュメント未選択",
    selectDocumentToPreview: "プレビューするドキュメントを選択してください。",
    uploading: "ドキュメントアップロード中...",
    refreshingInspector: "ドキュメント一覧更新中...",
  },

  profilePending: "プロフィール未完了",
  raiseOnBehalf: "代理作成",
  onBehalfRequesterName: "依頼者名",
  onBehalfRequesterEmail: "依頼者メール",
  raiseOnBehalfHelp:
    "チケットはあなたが送信し、依頼者は上記の人物として記録されます。",
  selectLocation: "拠点を選択",
};

export default supportHub;
