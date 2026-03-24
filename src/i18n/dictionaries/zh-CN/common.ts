/* ======================================================================
   src/i18n/dictionaries/zh-CN/common.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: core UI actions (save, cancel, search, etc.) in zh-CN
   - KEEP: backward compatibility with existing keys

   2026-03-23 (update)
   - ADD: interaction mode labels (conversational, operational)
   - ADD: status labels (ready, loading)
   - ADD: helper text (guidedDialogue)
   - ADD: chat/system labels (thinking, jumpToLatest)

   2026-03-23 (final)
   - ADD: interactionMode (header + dropdown)
   - ADD: structuredExecution (operational description)
   - ADD: mode (mobile label)
   - RESULT: fully aligned with Sidebar + ChatPanel + InteractionModeSwitch

   2026-03-23 (fix)
   - FIX: remove duplicated keys
   - KEEP: same key names used by current MVP
   - KEEP: no logic impact, dictionary-only cleanup

   2026-03-24
   - KEEP: common.ready as shared fallback for Claims workspace subtitle
   - KEEP: platform.workspace should remain in platform dictionary
   - KEEP: common dictionary focused on reusable UI labels and statuses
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
  reload: "重新加载",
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

  /* ===== INSPECTOR ===== */
  showMore: "显示更多",
  showing: "显示中",
  showLessReset: "收起（重置）",
  updating: "更新中…",
};

export default common;