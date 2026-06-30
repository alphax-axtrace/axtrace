/* ======================================================================
   src/i18n/dictionaries/zh-CN/workspace.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: workspace UI labels for shared operational and agent views
   - KEEP: shell-level UI text only

   2026-04-04
   - REFACTOR: split Control Tower domain strings into dedicated controlTower.ts
   - KEEP: workspace dictionary focused on shared shell / cross-agent labels
   ====================================================================== */

const workspace = {
  /* ===== SHARED ===== */
  confidence: "置信度",
  executiveSummary: "执行摘要",
  findings: "发现",
  nextActions: "下一步行动",
  viewGeneratedJson: "查看生成的 JSON",
  hideGeneratedJson: "隐藏生成的 JSON",
  noFindingsReturned: "未返回任何结果。",
  mobileDesktopJsonHint:
    "小屏显示移动卡片 • 桌面显示完整表格 • 下方可查看 JSON",
  computing: "计算中…",

  /* ===== ASSET ===== */
  assetAgentOutput: "资产代理输出",
  prompt: "提示词",
  revenueExposure: "收入风险敞口",
  exposure: "风险敞口",
  opportunityValue: "机会价值",
  opportunity: "机会",
  generateOutreachEmail: "生成外联邮件",
  createServiceSchedule: "创建服务计划",
  exportCsv: "导出 CSV",
  expiringUnder6m: "6个月内到期",
  atRiskCustomers: "高风险客户",
  potentialValue: "潜在价值",
  dataConfidence: "数据置信度",
  installedAssetsNearExpiry: "临近到期的已安装资产",
  inventoryItemsAging: "库存老化项目",
  asset: "资产",
  customer: "客户",
  country: "国家",
  model: "型号",
  install: "安装时间",
  warrantyExpiry: "保修到期",
  lastService: "最近服务",
  sku: "SKU",
  qty: "数量",
  aging: "老化",
  agingDays: "老化天数",
  unitCost: "单位成本",
  stockValue: "库存价值",

  /* ===== SCHEDULER ===== */
  week: "周",
  unassigned: "未分配",
  filled: "已填补",
  totalSlots: "总班次",
  unassignedSlotsSample: "未分配班次（示例）",
  openBoardInspectAssign: "打开排班板 → 检查 → 指派以关闭缺口",
  noUnassignedListReturned: "未返回未分配列表。",
  topRuleConflicts: "主要规则冲突",
  ruleConflictsHint: "从排班输出中检测到的常见阻塞项",
  blocker: "阻塞项",
  affected: "受影响",
  noBlockersReturned: "未返回阻塞项。",
  openBoard: "打开排班板",
  showGapsNextWeek: "显示下周缺口",
  inspectConflicts: "检查冲突",
  autofillWithFairness: "按公平规则自动填补",

  /* ===== TRACEY / FALLBACK NARRATIVE ===== */
  executionInProgress: "执行中",
  aiTraceabilityInquiry: "AI 可追溯性查询",
  traceyGeneratingDecisionBrief: "TRACEY 正在生成带证据关联的可追溯决策摘要。",
  noDecisionBriefReturned: "未返回决策摘要。",
  unverifiableAiDecisionsRisk: "不可验证的 AI 决策会带来治理风险。",
  waitWhileTraceyCompiles: "请等待 TRACEY 汇总证据与治理检查结果。",
  adoptStructuredAiTraceability:
    "在扩大企业部署前，应先采用结构化 AI 可追溯体系。",
  collectingEvidence: "正在收集证据…",
  checkingPolicyAlignment: "正在检查策略一致性…",
  preparingAuditMetadata: "正在准备审计元数据…",
  improvesAuditDefensibility: "提升审计可辩护性",
  enablesStructuredEvidenceLinkage: "支持结构化证据关联",
  supportsRegulatoryAlignment: "支持合规对齐",
  reducingHallucinationRisk: "正在降低幻觉风险…",
  validatingConsistency: "正在验证一致性…",
  detectingContradictions: "正在检测矛盾…",
  reducesHallucinationRisk: "降低幻觉风险",
  improvesAccountability: "提升问责能力",
  enhancesTransparency: "增强透明度",
  preparingCustomerReadyNarrative: "正在准备客户可用叙述…",
  summarizingBusinessImpact: "正在总结业务影响…",
  generatingTrustScore: "正在生成信任评分…",
  buildsStakeholderTrust: "建立利益相关方信任",
  acceleratesEnterpriseAdoption: "加速企业采用",
  strengthensGovernancePositioning: "强化治理定位",

  /* ===== SHARED WORKSPACE / SHELL ===== */
  controlTower: "控制塔",
  smartFactory: "智能工厂",
  overview: "总览",
  attentionView: "关注",
  lastUpdated: "更新时间",

  access: {
    deniedTitle: "访问被拒绝",
    checking: "正在检查工作区访问权限...",
    provisionedHint: "请使用已开通此租户权限的账号登录。",
    reason: {
      loginRequired: "需要登录。",
      userNotProvisioned: "您的账号尚未开通此工作区权限。",
      userInactive: "您的账号已停用。",
      tenantMismatch: "您的账号不属于此租户。",
      accessCheckFailed: "目前无法验证工作区访问权限。",
      default: "您无权访问此工作区。",
    },
    actions: {
      retry: "重试",
      returnToLogin: "返回登录",
    },
  },
};

export default workspace;
