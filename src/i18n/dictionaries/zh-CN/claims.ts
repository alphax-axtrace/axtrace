/* ======================================================================
   src/i18n/dictionaries/zh-CN/claims.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-24
   - ADD: Chinese translation for full Claims workspace UI
   - KEEP: key parity with en/claims.ts

   2026-03-24 (update)
   - ADD: paid status/card label for Claims workspace KPI row

   2026-03-24 (final)
   - ADD: drawer-specific labels (claimDetail, summary)
   - ADD: claim loading error (failedToLoadClaimDetail)
   - ALIGN: keys used across ClaimsWorkspace, ClaimsTable, ClaimsDetailDrawer
   - KEEP: no overlap with common.ts

   2026-03-24 (drawer expansion)
   - ADD: ClaimsDetailDrawer labels, placeholders, audit labels, receipt labels, and action states
   - KEEP: strict parity with en/claims.ts
   ====================================================================== */

const claims = {
  /* ===== CORE ===== */
  title: "理赔代理",

  /* ===== STATUS ===== */
  pending: "待处理",
  approved: "已批准",
  rejected: "已拒绝",
  paid: "已付款",
  incomplete: "不完整",
  anomaly: "异常",

  /* ===== VALIDATION ===== */
  policyValidation: "政策校验",
  missingDocuments: "缺少文件",

  /* ===== ACTIONS ===== */
  approve: "批准",
  reject: "拒绝",
  review: "审核",

  /* ===== META ===== */
  traceability: "可追溯性",

  /* ===== EMPLOYEE DIRECTORY ===== */
  employeeDirectoryConfig: "员工目录配置",
  addNewEmployeeMapping: "新增员工映射",
  editSelectedEmployeeMapping: "编辑员工映射",
  employeeListing: "员工列表",

  phone: "电话",
  employeeId: "员工编号",
  employeeName: "员工姓名",
  status: "状态",
  active: "启用",

  new: "新增",
  save: "保存",
  update: "更新",
  saving: "保存中...",

  total: "总数",
  mappings: "条记录",

  /* ===== PAGINATION ===== */
  page: "页",
  prev: "上一页",
  next: "下一页",
  showing: "显示",
  of: "共",

  /* ===== TABLE ===== */
  claimId: "理赔编号",
  employee: "员工",
  submitted: "提交时间",
  category: "类别",
  description: "描述",
  amount: "金额",
  client: "客户",
  rejectedReason: "拒绝原因",

  /* ===== DRAWER ===== */
  claimDetail: "理赔详情",
  summary: "摘要",
  submittedLocal: "提交时间（本地）",
  submittedBy: "提交人",
  currentApprovalStage: "当前审批阶段",
  completedStages: "已完成阶段",
  receipt: "凭证",
  audit: "审计",
  by: "由",

  employeeNamePlaceholder: "员工姓名",
  submittedByPlaceholder: "提交人",

  noReceiptPreviewUrl: "暂无凭证预览链接。",
  noAuditRecords: "暂无审计记录。",

  copyFullClaimId: "复制完整理赔编号",

  markAsPaid: "标记为已付款",
  rejectClaim: "拒绝理赔",
  confirmReject: "确认拒绝",

  rejectReasonHelp: "请提供原因。此内容将记录到审计日志中。",
  rejectReasonRequired: "拒绝原因（必填）",

  approving: "批准中...",
  rejecting: "拒绝中...",
  marking: "处理中...",

  /* ===== ERRORS / STATES ===== */
  noEmployeeMappingsFound: "未找到员工映射记录",
  failedToLoadEmployeeDirectory: "加载员工目录失败",
  failedToSaveEmployeeDirectory: "保存员工目录失败",

  noClaimsFound: "未找到理赔记录",
  failedToLoadClaims: "加载理赔失败",
  failedToLoadClaimDetail: "加载理赔详情失败",

  approveFailed: "批准失败",
  rejectFailed: "拒绝失败",
  markPaidFailed: "标记付款失败",
  saveFailed: "保存失败",
};

export default claims;