/* ======================================================================
   src/i18n/dictionaries/zh-CN/common.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: zh-CN translation for common UI labels
   - KEEP: parity with en/common.ts

   2026-03-24
   - ADD: reusable labels used by Claims and drawer UI (open, copied, page, total)
   - KEEP: claims-specific business labels remain in claims.ts

   2026-03-24 (shared claims support)
   - ADD: reusable action/state keys used by Claims drawer and audit paging
   - KEEP: strict parity with en/common.ts

   2026-03-26 (scheduler board alignment)
   - KEEP: shared pagination / navigation keys used by SchedulerWeeklyBoard
   - FIX: use generic paging wording for previous / next
   - RESULT: compatible with Claims + Scheduler shared UI
   ====================================================================== */

const common = {
  /* ===== CORE ACTIONS ===== */
  language: "语言",
  save: "保存",
  cancel: "取消",
  close: "关闭",
  clear: "清除",
  open: "打开",
  loading: "加载中...",
  settings: "设置",
  search: "搜索",
  available: "可用",
  reload: "重新加载",
  confirm: "确认",
  notify: "通知",
  generate: "生成",
  publish: "发布",
  run: "运行",
  back: "返回",
  next: "下一页",
  prev: "上一页",
  edit: "编辑",
  update: "更新",
  delete: "删除",
  add: "新增",

  /* ===== STATUS ===== */
  ready: "就绪",
  thinking: "思考中...",
  saving: "保存中...",
  copied: "已复制",

  /* ===== MODE ===== */
  conversational: "对话模式",
  operational: "操作模式",

  /* ===== MODE (UI LABELS) ===== */
  interactionMode: "交互模式",
  structuredExecution: "结构化执行 + 治理",
  mode: "模式",

  /* ===== DESCRIPTIVE TEXT ===== */
  guidedDialogue: "通过引导式对话获取洞察",

  /* ===== CHAT / PANEL ===== */
  jumpToLatest: "跳转到最新",
  tip: "提示",
  appLabel: "应用",
  newLabel: "新",
  noAnswerReturned: "未返回答案。",
  errorOccurred: "发生错误。",
  assetInsight: "资产洞察",
  confidence: "置信度",
  copyJson: "复制 JSON",
  keyFindings: "关键发现",
  recommendedActions: "建议操作",
  copyMessage: "复制消息",
  copy: "复制",
  executeTaskPlaceholder: "执行任务…",
  sendHelperText: "Enter 发送 • Shift+Enter 换行 • ↑ 取回上一条任务",

  /* ===== COMPOSER ===== */
  collapse: "收起",
  expand: "展开",
  executing: "执行中…",
  running: "运行中",
  runningSelected: "正在运行所选提示…",
  runPinnedTask: "运行已固定任务",
  unpin: "取消固定",
  unpinTask: "取消固定任务",
  rerunTask: "重新运行任务",
  pin: "固定",
  pinTask: "固定任务",
  sharedTasksHint:
    "共享任务 • 点击即可运行 • 固定后会始终显示一个任务 • ↑ 可取回",
  send: "发送",

  /* ===== INSPECTOR / PAGING ===== */
  showMore: "显示更多",
  showing: "显示中",
  showLessReset: "收起（重置）",
  updating: "更新中…",
  page: "页",
  total: "总数",
  of: "共",

  /* ===== GENERIC META ===== */
  by: "操作人",

  cruDocuments: {
    attachments: "文件",

    attachmentsHelp: "保存草稿前请上传发票相关文件。",

    addFiles: "添加文件",

    dropzoneTitle: "选择文件",

    dropzoneHelp: "可选择多个文件，并在填写表单时预览。",

    preview: "预览",

    previewPanel: "预览",

    noDocumentSelected: "未选择文件",

    selectDocumentToPreview: "选择文件以在此处预览。",

    document: "文件",

    open: "打开",

    openDocument: "打开文件",

    previewUnavailable: "无法预览文件。",

    pdfPreviewUnavailable: "PDF 无法预览。",

    previewNotSupported: "不支持预览此文件类型。",

    loadingPreview: "正在加载预览...",

    uploadInvoiceDocuments: "上传发票文件",

    uploadInvoiceDocumentsHelp: "将文件拖放到此处，或手动选择文件上传。",
  },
  select: "请选择",
  expandAll: "全部展开",
  collapseAll: "全部收起",
  apply: "应用",
  axQueue: {
    reviewQueueTitle: "AI审核队列",
    filtersTitle: "筛选条件",

    expandAll: "全部展开",
    collapseAll: "全部折叠",
    clearAll: "全部清除",
    statsTitle: "统计",
    filters: {
      intentAll: "意图：全部",
      outletAll: "门店：全部",
      workerAll: "员工：全部",
      sourceAll: "来源：全部",
    },

    type: {
      finance: "财务",
      ops: "运营",
      control: "控制塔",
      system: "系统",
    },

    status: {
      open: "待处理",
      pending: "审核中",
      resolved: "已解决",
    },

    empty: "队列中没有项目。",
    clearFilters: "清除筛选",
    activeFilters: "已启用筛选",
  },

  sortBy: "排序方式",

  sortNewest: "最新优先",
  sortOldest: "最旧优先",
  sortRecentlyUpdated: "最近更新",

  sortPriority: "优先级",
  sortStatus: "状态",

  sortAmount: "金额",
  sortDueDate: "到期日",
  sortStage: "审批阶段",
};

export default common;
