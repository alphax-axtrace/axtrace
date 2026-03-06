import type { ClaimCase } from "../types";

export function safeStr(v: unknown, d = ""): string {
  if (v === null || v === undefined) return d;
  return String(v);
}

export function fmtTs(ts?: number | null): string {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

export function shortClaimId(id: string): string {
  const s = (id || "").trim();
  if (!s) return "—";
  if (s.length <= 14) return s;
  return `${s.slice(0, 8)}...${s.slice(-6)}`;
}

export function formatSubmittedLocal(row: ClaimCase): string {
  const iso = safeStr(row.submittedAtLocalIso).trim();
  if (iso) {
    const m = iso.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
    if (m) return `${m[1]} ${m[2]}`;

    const m2 = iso.match(/^(\d{4}-\d{2}-\d{2})\s(\d{2}:\d{2})/);
    if (m2) return `${m2[1]} ${m2[2]}`;

    return iso;
  }

  const tsRaw = row.submittedAt;
  const n = typeof tsRaw === "number" ? tsRaw : Number(tsRaw);
  if (!Number.isFinite(n) || n <= 0) return "—";

  const ms = n < 10_000_000_000 ? n * 1000 : n;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
}