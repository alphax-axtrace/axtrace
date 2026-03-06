"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import ClaimsTable from "./ClaimsTable";
import ClaimsDetailDrawer from "./ClaimsDetailDrawer";

import { getClaimDetail, listClaims } from "../api";

import type { ClaimCase, AuditItem, ClaimDetail } from "../types";

import { normalizeClaimStatus } from "../engine/status";
import { getRejectedReasonFromAudit } from "../engine/audit";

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

function extractRejectReasonFromDetail(detail: ClaimDetail): string {
    const direct =
        safeStr((detail as any)?.claim?.rejectReason).trim() ||
        safeStr((detail as any)?.claim?.rejectedReason).trim() ||
        safeStr((detail as any)?.rejectReason).trim() ||
        safeStr((detail as any)?.rejectedReason).trim();

    if (direct) return direct;

    return getRejectedReasonFromAudit(detail?.audit ?? []);
}

export default function ClaimsWorkspace({ statusLabel }: Props) {
    const [rows, setRows] = useState<ClaimCase[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [detailOpen, setDetailOpen] = useState(false);

    const [resolvedRejectReasons, setResolvedRejectReasons] =
        useState<Record<string, string>>({});

    const workspace = "MAIN";

    const loadClaims = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            const r = await listClaims({
                workspace,
                limit: 50,
            });

            function normalizeTs(v: unknown): number {
                const n = Number(v ?? 0);

                if (!Number.isFinite(n) || n <= 0) return 0;

                // 秒 → 毫秒
                if (n < 1000000000000) {
                    return n * 1000;
                }

                return n;
            }

            const sorted = [...(r.items ?? [])].sort((a, b) => {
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
            });
         
            setRows(sorted);
        } catch (e: unknown) {
            const msg =
                e instanceof Error
                    ? e.message
                    : String(e || "Failed to load claims.");

            setError(msg);

            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [workspace]);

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
                <StatCard label="Total" value={kpi.total} />
                <StatCard label="Submitted" value={kpi.submitted} />
                <StatCard label="Approved" value={kpi.approved} />
                <StatCard label="Paid" value={kpi.paid} />
                <StatCard label="Rejected" value={kpi.rejected} />
            </div>

            <ClaimsTable
                items={rows}
                loading={loading}
                error={error}
                onOpenDetail={onOpenDetail}
                emptyText="No claims found."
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