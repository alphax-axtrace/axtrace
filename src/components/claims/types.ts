/**
 * Claim Status
 */
export type ClaimStatus =
  | "SUBMITTED"
  | "PENDING_HOD"
  | "PENDING_CEO"
  | "APPROVED"
  | "REJECTED"
  | "PAID";

/**
 * Approval Stage
 */
export type ApprovalStage = "HOD" | "CEO" | "FINANCE";

/**
 * Approval rule snapshot stored on claim
 */
export type ApprovalSnapshot = {
  ruleId?: string | null;
  requiredStages?: ApprovalStage[] | null;
  amountThresholdPath?: string | null;
};

/**
 * Current approval progress
 */
export type ApprovalState = {
  currentStage?: ApprovalStage | null;
  completedStages?: ApprovalStage[] | null;
  rejectedAtStage?: ApprovalStage | null;
};

/**
 * Claim Case (table row)
 */
export type ClaimCase = {
  id: string;

  workspace?: string | null;

  status?: ClaimStatus | null;

  employeeId?: string | null;
  employeeName?: string | null;
  submittedBy?: string | null;

  categoryId?: string | null;
  categoryLabel?: string | null;
  categoryRemark?: string | null;

  clientName?: string | null;

  description?: string | null;

  amount?: number | null;
  currency?: string | null;

  submittedAt?: number | null;
  submittedAtLocalIso?: string | null;

  tz?: string | null;

  receiptBucket?: string | null;
  receiptS3Key?: string | null;

  approvalSnapshot?: ApprovalSnapshot | null;
  approvalState?: ApprovalState | null;

  updatedAt?: number | null;
};

/**
 * Audit log item
 */
export type AuditItem = {
  ts?: number | null;
  action?: string | null;
  by?: string | null;
  message?: string | null;
  meta?: Record<string, unknown> | null;
};

/**
 * Receipt preview
 */
export type ReceiptPreview = {
  bucket?: string | null;
  key?: string | null;
  contentType?: string | null;
  previewUrl?: string | null;
};

/**
 * Claim detail (drawer)
 */
export type ClaimDetail = {
  claim: ClaimCase;
  audit: AuditItem[];
  receipt?: ReceiptPreview | null;
};

/**
 * List Claims Input
 */
export type ListClaimsInput = {
  workspace?: string;
  limit?: number;
  nextToken?: string;
};

/**
 * List Claims Result
 */
export type ListClaimsResult = {
  ok: boolean;
  items: ClaimCase[];
  nextToken: string;
};

/**
 * Get Claim Detail Result
 */
export type GetClaimDetailResult = {
  ok: boolean;
  data: ClaimDetail;
};

/**
 * Update Claim Status
 *
 * 先保持兼容现有 action 设计，
 * 下一步再升级成 approval-engine 风格。
 */
export type UpdateClaimStatusInput = {
  id: string;
  action: "APPROVE" | "REJECT" | "PAID";
  reason?: string | null;
};

export type UpdateClaimStatusResult = {
  ok: boolean;
  id: string;
  status?: ClaimStatus;
  reason?: string;
};

/**
 * Update Claim Info
 */
export type UpdateClaimInfoInput = {
  id: string;
  categoryLabel?: string | null;
  categoryRemark?: string | null;
  clientName?: string | null;
  description?: string | null;

  employeeId?: string | null;
  employeeName?: string | null;
  submittedBy?: string | null;

  amount?: number | null;
  currency?: string | null;
};

export type UpdateClaimInfoResult = {
  ok: boolean;
  id: string;
};

/**
 * Approval Rule
 *
 * 先放在 types.ts，后面做 approval engine 会用到。
 */
export type ApprovalRule = {
  ruleId: string;
  currency?: string | null;
  minAmount?: number | null;
  maxAmount?: number | null;
  requiredStages: ApprovalStage[];
  active?: boolean | null;
};