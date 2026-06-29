const payroll = {
  title: "給与エージェント",
  subtitle: "給与サイクル、検証、プレビュー、および Excel エクスポートを管理します。",
  placeholder:
    "給与ワークスペースの基本構成は準備完了です。給与サイクル、検証、プレビュー、およびエクスポート機能は順次接続されます。",

  actions: {
    refresh: "更新",
    createCycle: "給与サイクルを作成",
    generatePayroll: "給与を生成",
    validate: "検証を実行",
    generatePreview: "プレビュー生成",
    export: "エクスポート",
    exportExcel: "Excel エクスポート",
    close: "閉じる",
    retry: "再試行",
  },

  cycle: {
    title: "給与サイクル",
    selected: "選択中のサイクル",
    noCycle: "給与サイクルが選択されていません",
    noCycleDescription: "開始するには給与サイクルを作成または選択してください。",
    startDate: "開始日",
    endDate: "終了日",
    status: "ステータス",
    rule: "サイクルルール",
    currency: "通貨",
    nextCycle: "次回サイクル",
  },

  toolbar: {
    status: "ステータス",
    payType: "給与形態",
    search: "従業員、ID、勤務パッケージ、警告を検索...",
    all: "すべて",
  },

  filters: {
    all: "すべて",
    ready: "準備完了",
    warning: "警告",
    blocked: "ブロック",
    monthly: "月給",
    hourly: "時給",
    daily: "日給",
  },

  summary: {
    ready: "準備完了",
    warning: "警告",
    blocked: "ブロック",
    readiness: "給与準備状況",
    noSummary: "検証サマリーはまだありません",
  },

  validation: {
    title: "検証サマリー",
    issues: "検証結果",
    issueCount: "問題数",
    blockerCount: "ブロッカー",
    snapshotCount: "スナップショット内の従業員数",
    canGeneratePreview: "プレビュー生成可能",

    packageMissing: {
      title: "給与パッケージが設定されていません",
      description: "給与をエクスポートする前に給与パッケージを設定してください。",
    },
    payTypeMissing: {
      title: "給与形態が設定されていません",
      description: "従業員マスターで給与形態を設定してください。",
    },
    monthlySalaryMissing: {
      title: "月給が設定されていません",
      description: "従業員マスターで月給を入力してください。",
    },
    hourlyRateMissing: {
      title: "時給が設定されていません",
      description: "従業員マスターで時給を入力してください。",
    },
    workingPackageMissing: {
      title: "勤務パッケージが設定されていません",
      description: "給与を生成する前に勤務パッケージを設定してください。",
    },
    unknownIssue: {
      title: "給与に問題があります",
      description: "エクスポート前にこの従業員の給与設定を確認してください。",
    },
  },

  preview: {
    title: "給与プレビュー",
    emptyTitle: "給与プレビューはまだ生成されていません",
    emptyDescription: "検証を実行してプレビューを生成してください。",
  },

  table: {
    worker: "従業員",
    workerId: "従業員ID",
    payrollPackage: "勤務パッケージ",
    payType: "給与形態",
    workedHours: "勤務時間",
    workedDays: "勤務日数",
    assignmentCount: "割り当て数",
    grossPay: "総支給額",
    netPay: "差引支給額",
    status: "ステータス",
    warnings: "警告",
    actions: "操作",
    view: "表示",
  },

  drawer: {
    title: "従業員給与",
    overview: "概要",
    earnings: "支給",
    deductions: "控除",
    details: "詳細",
    history: "履歴",
    noWorker: "従業員が選択されていません",
  },

  export: {
    title: "エクスポート",
    history: "エクスポート履歴",
    filename: "ファイル名",
    createdAt: "作成日時",
    createdBy: "作成者",
    workerCount: "従業員数",
    readyCount: "準備完了",
    warningCount: "警告",
    blockedCount: "ブロック",
    grossTotal: "総支給額合計",
    netTotal: "差引支給額合計",
    status: "ステータス",
    format: "形式",
    downloadReady: "ダウンロード可能",
    exportedWithIssues: "検証問題ありでエクスポート済み",
    noHistory: "エクスポート履歴はまだありません",
    noHistoryDescription: "給与生成後、エクスポート履歴がここに表示されます。",
  },

  state: {
    loading: "給与データを読み込み中...",
    exporting: "エクスポート中...",
    errorTitle: "給与データを読み込めません",
  },

  common: {
    workingPackage: {
      days: "週{{count}}日勤務",
    },
  },

  attendance: {
    title: "勤怠サマリー",
    scheduled: "勤務予定",
    off: "休み",
    npl: "無給休暇",
    scheduledWorkingDays: "予定勤務日数",
    weeklyOffDays: "週休日数",
    noPayLeaveDays: "無給休暇日数",
    annualLeaveDays: "年次有給休暇日数",
    medicalLeaveDays: "病気休暇日数",
    publicHolidayPaidDays: "有給祝日日数",
    unknownAttendanceDays: "不明な勤怠日数",
  }
};

export default payroll;