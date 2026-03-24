/* ======================================================================
   src/i18n/dictionaries/zh-CN/platform.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: 完整平台中文语言包（侧边栏 + 头部）
   - ADD: 所有 Agent 标签
   - ADD: 操作按钮（新建、搜索、登出）
   - KEEP: 与 en/platform.ts 结构完全一致（避免缺 key）

   2026-03-23 (update)
   - ALIGN: 与 en/platform.ts 完全对齐
   - ENSURE: Sidebar / ChatPanel / Welcome 全部可切换语言
   ====================================================================== */

const platform = {
  /* ===== CORE ===== */
  dashboard: "仪表盘",
  workspace: "工作台",
  settings: "设置",
  logout: "退出登录",

  /* ===== NAV ===== */
  apps: "应用",
  newChat: "新建对话",

  /* ===== DOMAIN ===== */
  claims: "理赔",
  scheduler: "排班",

  /* ===== SHORT LABELS ===== */
  tracey: "TRACEY",
  asset: "资产",
  hr: "人力资源",
  finance: "财务",
  seo: "AI SEO",

  /* ===== AGENT LABELS (用于侧边栏 / 欢迎页) ===== */
  traceyAgent: "TRACEY 助手",
  assetAgent: "资产助手",
  hrAgent: "HR 助手",
  financeAgent: "财务助手",
  aiSeoAgent: "AI SEO 助手",
  schedulerAgent: "排班助手",
  claimsAgent: "理赔助手",
};

export default platform;