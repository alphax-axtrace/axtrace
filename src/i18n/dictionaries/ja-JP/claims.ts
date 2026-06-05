const claims = {
  /* ===== CORE ===== */
  title: "請求審査",

  /* ===== STATUS ===== */
  pending: "保留中",
  pendingHod: "HOD承認待ち",
  pendingCeo: "CEO承認待ち",
  approved: "承認済み",
  rejected: "却下済み",
  paid: "支払済み",
  incomplete: "未完了",
  anomaly: "異常",

  /* ===== VALIDATION ===== */
  policyValidation: "ポリシー検証",
  missingDocuments: "不足書類",

  /* ===== ACTIONS ===== */
  approve: "承認",
  reject: "却下",
  review: "レビュー",

  /* ===== META ===== */
  traceability: "トレーサビリティ",

  /* ===== EMPLOYEE DIRECTORY ===== */
  employeeDirectoryConfig: "従業員ディレクトリ設定",
  addNewEmployeeMapping: "新しい従業員マッピングを追加",
  editSelectedEmployeeMapping: "選択した従業員マッピングを編集",
  employeeListing: "従業員一覧",

  phone: "電話",
  employeeId: "従業員ID",
  employeeName: "従業員名",
  status: "ステータス",
  active: "有効",

  new: "新規",
  save: "保存",
  update: "更新",
  saving: "保存中...",

  total: "合計",
  mappings: "件のマッピング",

  /* ===== PAGINATION ===== */
  page: "ページ",
  prev: "前へ",
  next: "次へ",
  showing: "表示中",
  of: "中",

  /* ===== TABLE ===== */
  claimId: "請求ID",
  employee: "従業員",
  submitted: "提出済み",
  category: "カテゴリ",
  description: "説明",
  amount: "金額",
  client: "クライアント",
  rejectedReason: "却下理由",

  /* ===== DRAWER ===== */
  claimDetail: "請求詳細",
  summary: "概要",
  submittedLocal: "提出日時（ローカル）",
  submittedBy: "提出者",
  currentApprovalStage: "現在の承認ステージ",
  completedStages: "完了ステージ",
  financeStage: "財務",
  receipt: "領収書",
  audit: "監査",
  by: "作成者",

  employeeNamePlaceholder: "従業員名",
  submittedByPlaceholder: "提出者",

  noReceiptPreviewUrl: "領収書プレビューURLがありません。",
  noAuditRecords: "監査記録がありません。",

  copyFullClaimId: "完全な請求IDをコピー",

  markAsPaid: "支払済みにする",
  rejectClaim: "請求を却下",
  confirmReject: "却下を確認",

  rejectReasonHelp: "理由を入力してください。これは監査記録に保存されます。",
  rejectReasonRequired: "却下理由（必須）",

  approving: "承認中...",
  rejecting: "却下中...",
  marking: "処理中...",

  /* ===== AUDIT ACTION LABELS ===== */
  submittedAction: "提出済み",
  caseUpserted: "ケース更新",
  remarkAdded: "備考追加",
  categorySelected: "カテゴリ選択",

  /* ===== CATEGORY DISPLAY ===== */
  categoryOthers: "その他",
  categoryMeal: "食事",
  categoryTransport: "交通",
  categoryHotel: "ホテル",
  categoryWear: "衣類",

  /* ===== ERRORS / STATES ===== */
  noEmployeeMappingsFound: "従業員マッピングが見つかりません。",
  failedToLoadEmployeeDirectory: "従業員ディレクトリの読み込みに失敗しました",
  failedToSaveEmployeeDirectory: "従業員ディレクトリの保存に失敗しました",

  noClaimsFound: "請求が見つかりません。",
  failedToLoadClaims: "請求の読み込みに失敗しました",
  failedToLoadClaimDetail: "請求詳細の読み込みに失敗しました",

  approveFailed: "承認に失敗しました",
  rejectFailed: "却下に失敗しました",
  markPaidFailed: "支払済み処理に失敗しました",
  saveFailed: "保存に失敗しました",
};

export default claims;