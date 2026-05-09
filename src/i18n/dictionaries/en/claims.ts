/* ======================================================================
   src/i18n/dictionaries/en/claims.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-24
   - EXPAND: claims dictionary for full Claims workspace UI
   - ADD: employee directory labels (config, form, listing)
   - ADD: table labels (headers, pagination, empty states)
   - ADD: action labels (approve, reject, review)
   - ADD: error / loading / saving states
   - KEEP: existing keys unchanged (backward compatible)

   2026-03-24 (update)
   - ADD: paid status/card label for Claims workspace KPI row
   - KEEP: no key rename, dictionary-only patch

   2026-03-24 (final)
   - ADD: drawer-specific labels (claimDetail, summary)
   - ADD: claim loading error (failedToLoadClaimDetail)
   - ALIGN: keys used across ClaimsWorkspace, ClaimsTable, ClaimsDetailDrawer
   - KEEP: no overlap with common.ts

   2026-03-24 (drawer expansion)
   - ADD: ClaimsDetailDrawer labels, placeholders, audit labels, receipt labels, and action states
   - KEEP: same key naming style

   2026-03-24 (dynamic display mapping)
   - ADD: pendingHod / pendingCeo status labels
   - ADD: caseUpserted / remarkAdded / categorySelected audit action labels
   - ADD: financeStage label
   - ADD: known category display labels for demo/staging
   ====================================================================== */

const claims = {
  /* ===== CORE ===== */
  title: "Claims Review",

  /* ===== STATUS ===== */
  pending: "Pending",
  pendingHod: "Pending HOD",
  pendingCeo: "Pending CEO",
  approved: "Approved",
  rejected: "Rejected",
  paid: "Paid",
  incomplete: "Incomplete",
  anomaly: "Anomaly",

  /* ===== VALIDATION ===== */
  policyValidation: "Policy Validation",
  missingDocuments: "Missing Documents",

  /* ===== ACTIONS ===== */
  approve: "Approve",
  reject: "Reject",
  review: "Review",

  /* ===== META ===== */
  traceability: "Traceability",

  /* ===== EMPLOYEE DIRECTORY ===== */
  employeeDirectoryConfig: "Employee Directory Config",
  addNewEmployeeMapping: "Add new employee mapping",
  editSelectedEmployeeMapping: "Edit selected employee mapping",
  employeeListing: "Employee Listing",

  phone: "Phone",
  employeeId: "Employee ID",
  employeeName: "Employee Name",
  status: "Status",
  active: "Active",

  new: "New",
  save: "Save",
  update: "Update",
  saving: "Saving...",

  total: "Total",
  mappings: "mapping(s)",

  /* ===== PAGINATION ===== */
  page: "Page",
  prev: "Prev",
  next: "Next",
  showing: "Showing",
  of: "of",

  /* ===== TABLE ===== */
  claimId: "Claim ID",
  employee: "Employee",
  submitted: "Submitted",
  category: "Category",
  description: "Description",
  amount: "Amount",
  client: "Client",
  rejectedReason: "Rejected Reason",

  /* ===== DRAWER ===== */
  claimDetail: "Claim Detail",
  summary: "Summary",
  submittedLocal: "Submitted (Local)",
  submittedBy: "Submitted By",
  currentApprovalStage: "Current Approval Stage",
  completedStages: "Completed Stages",
  financeStage: "Finance",
  receipt: "Receipt",
  audit: "Audit",
  by: "by",

  employeeNamePlaceholder: "Employee name",
  submittedByPlaceholder: "Submitted by",

  noReceiptPreviewUrl: "No receipt preview URL.",
  noAuditRecords: "No audit records.",

  copyFullClaimId: "Copy full claim id",

  markAsPaid: "Mark as Paid",
  rejectClaim: "Reject Claim",
  confirmReject: "Confirm Reject",

  rejectReasonHelp: "Please provide a reason. This will be recorded in audit.",
  rejectReasonRequired: "Reject reason (required)",

  approving: "Approving...",
  rejecting: "Rejecting...",
  marking: "Marking...",

  /* ===== AUDIT ACTION LABELS ===== */
  submittedAction: "Submitted",
  caseUpserted: "Case Upserted",
  remarkAdded: "Remark Added",
  categorySelected: "Category Selected",

  /* ===== CATEGORY DISPLAY ===== */
  categoryOthers: "Others",
  categoryMeal: "Meal",
  categoryTransport: "Transport",
  categoryHotel: "Hotel",
  categoryWear: "Wear",

  /* ===== ERRORS / STATES ===== */
  noEmployeeMappingsFound: "No employee mappings found.",
  failedToLoadEmployeeDirectory: "Failed to load employee directory",
  failedToSaveEmployeeDirectory: "Failed to save employee directory",

  noClaimsFound: "No claims found.",
  failedToLoadClaims: "Failed to load claims",
  failedToLoadClaimDetail: "Failed to load claim detail",

  approveFailed: "Approve failed",
  rejectFailed: "Reject failed",
  markPaidFailed: "Mark paid failed",
  saveFailed: "Save failed",
};

export default claims;