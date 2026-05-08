/* ======================================================================
   src/i18n/dictionaries/zh-CN/platform.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: zh-CN translation for platform UI labels

   2026-03-24
   - ALIGN: all agent labels with en version
   - KEEP: claimsAgent as workspace title source
   - KEEP: workspace key used across shell (no hardcoded text)
   - NO BREAK: same key structure as en/platform.ts
   ====================================================================== */

const platform = {
  /* ===== CORE ===== */
  dashboard: "仪表板",
  workspace: "工作区",
  settings: "设置",
  logout: "登出",

  /* ===== NAV ===== */
  apps: "应用",
  newChat: "新对话",

  /* ===== DOMAIN ===== */
  claims: "理赔",
  scheduler: "排班",
  controlTower: "控制塔",
  replay: "回放", 
  roomControl: "房间控制",
  workforceInsight: "劳动力洞察",

  /* ===== SHORT LABELS ===== */
  tracey: "TRACEY",
  asset: "资产",
  hr: "人力资源",
  finance: "财务",
  seo: "AI SEO",
  controlTowerShort: "控制塔",
  workforceInsightShort: "劳动",

  /* ===== AGENT LABELS (PRIMARY DISPLAY SOURCE) ===== */
  traceyAgent: "TRACEY 代理",
  assetAgent: "资产代理",
  hrAgent: "人力资源代理",
  financeAgent: "财务代理",
  aiSeoAgent: "AI SEO 代理",
  schedulerAgent: "排班代理",
  opsIntakeAgent: "运营智能代理",
  claimsAgent: "理赔代理",
  controlTowerAgent: "控制塔",
  replayAgent: "回放",
  roomControlAgent: "房间控制",
  workforceInsightAgent: "劳动力洞察",

  group: {
    core: "核心",
    workforce: "人力运营",
    finance: "财务运营",
    facility: "设施运营",
    tools: "工具",
    platform: "平台",
    pinned: "已置顶",
  },

  actions: {
    reset: "重置",
    pin: "置顶",
    unpin: "取消置顶",
    resetPinnedConfirm: "重置置顶应用？",
    expandAll: "全部展开",
    collapseAll: "全部收起",
  },
};

export default platform;