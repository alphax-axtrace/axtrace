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
   ====================================================================== */

const platform = {
  /* ===== CORE ===== */
  dashboard: "Dashboard",
  workspace: "Workspace",
  settings: "Settings",
  logout: "Log out",

  /* ===== NAV ===== */
  apps: "Apps",
  newChat: "New chat",

  /* ===== DOMAIN ===== */
  claims: "Claims",
  scheduler: "Scheduler",

  /* ===== SHORT LABELS ===== */
  tracey: "TRACEY",
  asset: "Asset",
  hr: "HR",
  finance: "Finance",
  seo: "AI SEO",

  /* ===== AGENT LABELS (used in sidebar / welcome shell) ===== */
  traceyAgent: "TRACEY Agent",
  assetAgent: "Asset Agent",
  hrAgent: "HR Agent",
  financeAgent: "Finance Agent",
  aiSeoAgent: "AI SEO Agent",
  schedulerAgent: "Scheduler Agent",
  claimsAgent: "Claims Agent",
};

export default platform;