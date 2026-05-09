/* ======================================================================
   src/i18n/dictionaries/zh-CN/claims.ts
   ====================================================================== */

const claims = {
  /* ===== CORE ===== */
  title: "报销审核",

  /* ===== STATUS ===== */
  pending: "待处理",
  pendingHod: "待主管审批",
  pendingCeo: "待 CEO 审批",
  approved: "已批准",
  rejected: "已拒绝",
  paid: "已付款",
  incomplete: "资料不完整",
  anomaly: "异常",

  /* ===== VALIDATION ===== */
  policyValidation: "政策验证",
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
  editSelectedEmployeeMapping: "编辑已选员工映射",
  employeeListing: "员工列表",

  phone: "电话",
  employeeId: "员工 ID",
  employeeName: "员工姓名",
  status: "状态",
  active: "启用",

  new: "新增",
  save: "保存",
  update: "更新",
  saving: "保存中...",

  total: "总计",
  mappings: "个映射",

  /* ===== PAGINATION ===== */
  page: "页",
  prev: "上一页",
  next: "下一页",
  showing: "显示",
  of: "共",

  /* ===== TABLE ===== */
  claimId: "报销 ID",
  employee: "员工",
  submitted: "提交时间",
  category: "类别",
  description: "描述",
  amount: "金额",
  client: "客户",
  rejectedReason: "拒绝原因",

  /* ===== DRAWER ===== */
  claimDetail: "报销详情",
  summary: "摘要",
  submittedLocal: "提交时间（本地）",
  submittedBy: "提交人",
  currentApprovalStage: "当前审批阶段",
  completedStages: "已完成阶段",
  financeStage: "财务",
  receipt: "收据",
  audit: "审计",
  by: "由",

  employeeNamePlaceholder: "员工姓名",
  submittedByPlaceholder: "提交人",

  noReceiptPreviewUrl: "没有收据预览链接。",
  noAuditRecords: "没有审计记录。",

  copyFullClaimId: "复制完整报销 ID",

  markAsPaid: "标记为已付款",
  rejectClaim: "拒绝报销",
  confirmReject: "确认拒绝",

  rejectReasonHelp: "请提供原因。此记录将写入审计日志。",
  rejectReasonRequired: "拒绝原因（必填）",

  approving: "批准中...",
  rejecting: "拒绝中...",
  marking: "标记中...",

  /* ===== AUDIT ACTION LABELS ===== */
  submittedAction: "已提交",
  caseUpserted: "案件已更新",
  remarkAdded: "备注已添加",
  categorySelected: "类别已选择",

  /* ===== CATEGORY DISPLAY ===== */
  categoryOthers: "其他",
  categoryMeal: "餐饮",
  categoryTransport: "交通",
  categoryHotel: "酒店",
  categoryWear: "服饰",

  /* ===== ERRORS / STATES ===== */
  noEmployeeMappingsFound: "未找到员工映射。",
  failedToLoadEmployeeDirectory: "加载员工目录失败",
  failedToSaveEmployeeDirectory: "保存员工目录失败",

  noClaimsFound: "未找到报销记录。",
  failedToLoadClaims: "加载报销失败",
  failedToLoadClaimDetail: "加载报销详情失败",

  approveFailed: "批准失败",
  rejectFailed: "拒绝失败",
  markPaidFailed: "标记付款失败",
  saveFailed: "保存失败",
};

export default claims;