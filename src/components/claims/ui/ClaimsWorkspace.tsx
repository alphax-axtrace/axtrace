"use client";

/* ======================================================================
   src/components/claims/ui/ClaimsWorkspace.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-24
   - ✅ I18N PATCH: localize KPI stat card labels (Total, Submitted, Approved, Paid, Rejected)
   - ✅ KEEP: KPI calculation logic unchanged
   - ✅ KEEP: data fetching, sorting, and hydration logic unchanged
   - ✅ KEEP: ClaimsTable and ClaimsDetailDrawer behavior unchanged
   - ✅ NO BREAK: display-layer only

   2026-03-24 (type safety)
   - ✅ FIX: remove `any` usage from reject reason extraction
   - ✅ KEEP: same reject reason fallback behavior

   2026-04-07
   - ✅ FIX: narrow listClaims response items to ClaimCase[] before sorting
   - ✅ FIX: add typed sort callback parameters
   - ✅ FIX: avoid unknown[] → ClaimCase[] setState mismatch
   - ✅ FIX: mark unused statusLabel prop intentionally unused
   - ✅ KEEP: existing loading, sorting, KPI, and drawer logic unchanged
   ====================================================================== */

import { useCallback, useEffect, useMemo, useState } from "react";

import ClaimsTable from "./ClaimsTable";
import ClaimsDetailDrawer from "./ClaimsDetailDrawer";

import { getClaimDetail, listClaims } from "../api";

import type { ClaimCase, ClaimDetail } from "../types";

import { normalizeClaimStatus } from "../engine/status";
import { getRejectedReasonFromAudit } from "../engine/audit";

import { useI18n } from "@/i18n/LanguageProvider";

type Props = {
  statusLabel?: string;
};

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div
      className="rounded-2xl border px-4 py-3"
      style={{
        borderColor: "var(--ax-border-active)",
        background: "var(--ax-panel)",
      }}
    >
      <div className="text-[11px] opacity-70">{label}</div>
      <div className="text-2xl font-semibold mt-1">{value}</div>
    </div>
  );
}

function safeStr(v: unknown, d = ""): string {
  if (v === null || v === undefined) return d;
  return String(v);
}

function getRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function isClaimCase(v: unknown): v is ClaimCase {
  if (typeof v !== "object" || v === null || Array.isArray(v)) {
    return false;
  }

  const record = v as Record<string, unknown>;
  return typeof record.id === "string";
}

function extractRejectReasonFromDetail(detail: ClaimDetail): string {
  const detailRecord = getRecord(detail);
  const claimRecord = getRecord(detailRecord?.claim);

  const direct =
    safeStr(claimRecord?.rejectReason).trim() ||
    safeStr(claimRecord?.rejectedReason).trim() ||
    safeStr(detailRecord?.rejectReason).trim() ||
    safeStr(detailRecord?.rejectedReason).trim();

  if (direct) return direct;

  return getRejectedReasonFromAudit(detail.audit ?? []);
}

export default function ClaimsWorkspace({ statusLabel: _statusLabel }: Props) {
  const { t } = useI18n();

  const tx = useCallback(
    (key: string, fallback: string): string => {
      const value = t(key);
      return value && value !== key ? value : fallback;
    },
    [t]
  );

  const [rows, setRows] = useState<ClaimCase[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [resolvedRejectReasons, setResolvedRejectReasons] = useState<
    Record<string, string>
  >({});

  const workspace = "MAIN";

  const loadClaims = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const r = await listClaims({
        limit: 50,
      });

      function normalizeTs(v: unknown): number {
        const n = Number(v ?? 0);

        if (!Number.isFinite(n) || n <= 0) return 0;

        if (n < 1000000000000) {
          return n * 1000;
        }

        return n;
      }

      const claimItems: ClaimCase[] = Array.isArray(r.items)
        ? r.items.filter(isClaimCase)
        : [];

      const sorted: ClaimCase[] = [...claimItems].sort(
        (a: ClaimCase, b: ClaimCase) => {
          const aTs = normalizeTs(a.submittedAt);
          const bTs = normalizeTs(b.submittedAt);

          if (bTs !== aTs) {
            return bTs - aTs;
          }

          const aIso = String(a.submittedAtLocalIso ?? "");
          const bIso = String(b.submittedAtLocalIso ?? "");

          if (aIso && bIso) {
            return bIso.localeCompare(aIso);
          }

          return 0;
        }
      );

      setRows(sorted);
    } catch (e: unknown) {
      const msg =
        e instanceof Error
          ? e.message
          : String(
              e || tx("claims.failedToLoadClaims", "Failed to load claims.")
            );

      setError(msg);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [tx]);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  useEffect(() => {
    let cancelled = false;

    const targets = rows.filter(
      (r) =>
        normalizeClaimStatus(r.status) === "REJECTED" &&
        r.id &&
        !resolvedRejectReasons[r.id]
    );

    if (!targets.length) return;

    async function hydrateRejectReasons() {
      const updates: Record<string, string> = {};

      await Promise.allSettled(
        targets.map(async (r) => {
          try {
            const d = await getClaimDetail(r.id);
            const reason = extractRejectReasonFromDetail(d);
            if (reason) updates[r.id] = reason;
          } catch {
            // ignore
          }
        })
      );

      if (cancelled) return;

      if (Object.keys(updates).length > 0) {
        setResolvedRejectReasons((prev) => ({
          ...prev,
          ...updates,
        }));
      }
    }

    void hydrateRejectReasons();

    return () => {
      cancelled = true;
    };
  }, [rows, resolvedRejectReasons]);

  async function onOpenDetail(id: string) {
    setSelectedId(id);
    setDetailOpen(true);

    const row = rows.find((r) => r.id === id);

    if (
      row &&
      normalizeClaimStatus(row.status) === "REJECTED" &&
      !resolvedRejectReasons[id]
    ) {
      try {
        const d = await getClaimDetail(id);
        const reason = extractRejectReasonFromDetail(d);

        if (reason) {
          setResolvedRejectReasons((prev) => ({
            ...prev,
            [id]: reason,
          }));
        }
      } catch {
        // ignore
      }
    }
  }

  const kpi = useMemo(() => {
    const total = rows.length;

    const approved = rows.filter(
      (r) => normalizeClaimStatus(r.status) === "APPROVED"
    ).length;

    const paid = rows.filter(
      (r) => normalizeClaimStatus(r.status) === "PAID"
    ).length;

    const rejected = rows.filter(
      (r) => normalizeClaimStatus(r.status) === "REJECTED"
    ).length;

    const submitted = rows.filter((r) => {
      const s = normalizeClaimStatus(r.status);
      return s === "SUBMITTED" || s === "PENDING";
    }).length;

    return {
      total,
      submitted,
      approved,
      paid,
      rejected,
    };
  }, [rows]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <StatCard label={tx("claims.total", "Total")} value={kpi.total} />
        <StatCard
          label={tx("claims.submitted", "Submitted")}
          value={kpi.submitted}
        />
        <StatCard
          label={tx("claims.approved", "Approved")}
          value={kpi.approved}
        />
        <StatCard label={tx("claims.paid", "Paid")} value={kpi.paid} />
        <StatCard
          label={tx("claims.rejected", "Rejected")}
          value={kpi.rejected}
        />
      </div>

      <ClaimsTable
        items={rows}
        loading={loading}
        error={error}
        onOpenDetail={onOpenDetail}
        emptyText={tx("claims.noClaimsFound", "No claims found.")}
        resolvedRejectReasons={resolvedRejectReasons}
      />

      <ClaimsDetailDrawer
        open={detailOpen}
        onClose={() => {
          setDetailOpen(false);
          setSelectedId(null);
        }}
        claimId={selectedId}
        onChanged={loadClaims}
      />
    </div>
  );
}