// src/lib/claims/approvalRules.ts

export type ApprovalStage = "HOD" | "CEO" | "FINANCE";

export type ApprovalSnapshot = {
  requiredStages: ApprovalStage[];
  ruleVersion: number;
};

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

/**
 * Amount based approval rules
 */
export function buildApprovalSnapshot(amountRaw: unknown): ApprovalSnapshot {
  const amount = toNumber(amountRaw);

  let requiredStages: ApprovalStage[] = [];

  if (amount <= 500) {
    requiredStages = ["HOD"];
  } else if (amount <= 5000) {
    requiredStages = ["HOD", "CEO"];
  } else {
    requiredStages = ["HOD", "CEO", "FINANCE"];
  }

  return {
    requiredStages,
    ruleVersion: 1,
  };
}