/* ======================================================================
   src/i18n/dictionaries/zh-CN/common.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: 核心 UI 操作（保存、取消、搜索等）
   - KEEP: 与 en/common.ts 保持一致

   2026-03-23 (update)
   - ADD: 交互模式（对话 / 执行）
   - ADD: 状态（就绪 / 思考中）
   - ADD: 描述文本（引导式对话）
   - ADD: 聊天相关（跳转最新 / 提示）

   2026-03-23 (final)
   - ADD: interactionMode（交互模式标题）
   - ADD: structuredExecution（执行模式说明）
   - ADD: mode（移动端标签）
   - RESULT: 完整覆盖 Sidebar + ChatPanel + InteractionModeSwitch

   2026-03-23 (fix)
   - FIX: 移除重复 key
   - KEEP: 与当前 MVP 使用的 key 完全一致
   - KEEP: 仅字典清理，不影响逻辑
   ====================================================================== */

const common = {
  /* ===== CORE ACTIONS ===== */
  language: "语言",
  save: "保存",
  cancel: "取消",
  close: "关闭",
  loading: "加载中...",
  settings: "设置",
  search: "搜索",
  reload: "刷新",
  confirm: "确认",
  notify: "通知",
  generate: "生成",
  publish: "发布",
  run: "运行",
  back: "返回",
  next: "下一步",

  /* ===== STATUS ===== */
  ready: "就绪",
  thinking: "思考中...",

  /* ===== MODE ===== */
  conversational: "对话模式",
  operational: "执行模式",

  /* ===== MODE (UI LABELS) ===== */
  interactionMode: "交互模式",
  structuredExecution: "结构化执行与治理",
  mode: "模式",

  /* ===== DESCRIPTIVE TEXT ===== */
  guidedDialogue: "用于洞察的引导式对话",

  /* ===== CHAT / PANEL ===== */
  jumpToLatest: "跳转到最新",
  tip: "提示",
  appLabel: "应用",
  newLabel: "新消息",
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
  sendHelperText: "Enter 发送 • Shift+Enter 换行 • ↑ 召回上一条任务",

  /* ===== COMPOSER ===== */
  collapse: "收起",
  expand: "展开",
  executing: "执行中…",
  running: "执行",
  runningSelected: "执行选定任务…",
  runPinnedTask: "执行已固定任务",
  unpin: "取消固定",
  unpinTask: "取消固定任务",
  rerunTask: "重新执行任务",
  pin: "固定",
  pinTask: "固定任务",
  sharedTasksHint: "共享任务 • 点击执行 • 固定可让任务常驻显示 • ↑ 可召回",
  send: "发送",

  /* ===== INSPECTOR ===== */
  showMore: "显示更多",
  showing: "显示中",
  showLessReset: "收起（重置）",
  updating: "更新中…",
};

export default common;