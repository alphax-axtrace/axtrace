import type { AuditItem } from "../types";

function safeStr(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function norm(v: unknown): string {
  return safeStr(v).toUpperCase();
}

/**
 * 从 audit 列表中提取 reject reason
 *
 * 支持以下情况：
 * 1. action = REJECTED / REJECT / STATUS_REJECTED
 * 2. message = "Reason: xxx"
 * 3. message 直接就是 reject 原因
 * 4. audit 按时间倒序 / 正序都兼容
 */
export function getRejectedReasonFromAudit(audit: AuditItem[] = []): string {
  if (!Array.isArray(audit) || audit.length === 0) return "";

  // 先按时间倒序，优先取最新 reject
  const sorted = [...audit].sort(
    (a, b) => Number(b?.ts ?? 0) - Number(a?.ts ?? 0)
  );

  for (const item of sorted) {
    const action = norm(item?.action);
    const message = safeStr(item?.message);

    const isRejectedAction =
      action === "REJECTED" ||
      action === "REJECT" ||
      action === "STATUS_REJECTED";

    if (!isRejectedAction) continue;

    if (!message) return "";

    // 情况 1: "Reason: xxx"
    const m1 = message.match(/^reason\s*:\s*(.+)$/i);
    if (m1?.[1]) {
      return m1[1].trim();
    }

    // 情况 2: "Rejected reason: xxx"
    const m2 = message.match(/^rejected\s*reason\s*:\s*(.+)$/i);
    if (m2?.[1]) {
      return m2[1].trim();
    }

    // 情况 3: 直接把 message 当理由
    return message;
  }

  return "";
}