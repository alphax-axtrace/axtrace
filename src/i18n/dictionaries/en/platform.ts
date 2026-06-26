/* ======================================================================
   src/i18n/dictionaries/en/platform.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: full platform UI labels (sidebar + header)
   - ADD: agent labels for all apps
   - ADD: actions (newChat, search, logout)
   - KEEP: backward compatibility with existing keys

   2026-03-23 (update)
   - KEEP: sidebar/platform shell aligned with current useI18n() keys
   - ADD: apps and newChat keys required by Sidebar
   - ADD: agent labels required by app switcher

   2026-03-24
   - KEEP: claimsAgent used as primary title source for Claims workspace
   - KEEP: workspace used across WorkspaceRoot and layouts (no hardcoded text)
   - KEEP: platform dictionary as source of truth for app + shell labels
   - NO BREAK: no key rename, only clarified usage
   ====================================================================== */

const platform = {
  /* ===== CORE ===== */
  dashboard: "Dashboard",
  workspace: "Workspace",
  settings: "Settings",
  ready: "Platform Ready",
  logout: "Log out",

  /* ===== NAV ===== */
  apps: "Apps",
  newChat: "New chat",

  /* ===== DOMAIN ===== */
  claims: "Claims",
  scheduler: "Scheduler",
  salesTraction: "Sales Traction",
  supportHub: "Support Hub",
  controlTower: "Control Tower",
  replay: "Replay",
  roomControl: "Room Operations",
  workforceInsight: "Workforce Insight",

  /* ===== SHORT LABELS ===== */
  tracey: "TRACEY",
  asset: "Asset",
  hr: "HR",
  finance: "Finance",
  payroll: "Payroll",
  seo: "AI SEO",
  salesTractionShort: "Sales",
  supportHubShort: "Support",
  controlTowerShort: "Tower",
  workforceInsightShort: "Workforce",

  /* ===== AGENT LABELS (PRIMARY DISPLAY SOURCE) ===== */
  traceyAgent: "TRACEY",
  assetAgent: "Assets",
  hrAgent: "HR Operations",
  financeAgent: "Finance Operations",
  payrollAgent: "Payroll Agent",
  aiSeoAgent: "AI SEO Agent",
  schedulerAgent: "Scheduling",
  opsIntakeAgent: "Situation Center",
  salesTractionAgent: "Sales Traction",
  supportHubAgent: "Support Hub",
  claimsAgent: "Claims Review",
  controlTowerAgent: "Control Tower",
  replayAgent: "Replay", // ✅ ADD
  roomControlAgent: "Room Operations",
  workforceInsightAgent: "Workforce Insight",

  group: {
    pinned: "Pinned",
    home: "Home",
    monitor: "Monitor",
    investigate: "Investigate",
    operate: "Operate",
    knowledge: "Knowledge",
  },

  actions: {
    reset: "Reset", // ✅ ADD
    pin: "Pin", // ✅ ADD
    unpin: "Unpin", // ✅ ADD
    resetPinnedConfirm: "Reset pinned apps?", // optional
    expandAll: "Expand all",
    collapseAll: "Collapse all",
  },
};

export default platform;
