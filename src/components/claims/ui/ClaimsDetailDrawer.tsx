// src/components/claims/ui/ClaimsDetailDrawer.tsx

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AuditItem, ClaimDetail } from "../types";
import {
    getClaimDetail,
    updateClaimInfo,
    updateClaimStatus,
} from "../api";
import {
    canApproveClaim,
    canEditClaim,
    canMarkClaimPaid,
    canRejectClaim,
} from "../engine/status";
import { getRejectedReasonFromAudit } from "../engine/audit";
import {
    getAmountDisplay,
    getClaimDescription,
    getEmployeeDisplay,
} from "@/lib/claims/normalize";

type Props = {
    open: boolean;
    claimId: string | null;
    onClose: () => void;
    onChanged?: () => Promise<void> | void;
};

function safeStr(v: unknown, d = "—"): string {
    const s = v == null ? "" : String(v);
    return s.trim() ? s.trim() : d;
}

function normStatus(v: unknown): string {
    return safeStr(v, "—").toUpperCase();
}

function pillClass(statusRaw: unknown): string {
    const s = normStatus(statusRaw);
    const base =
        "inline-flex items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold border";

    if (s === "APPROVED") {
        return `${base} border-emerald-400 text-emerald-700 bg-emerald-50`;
    }
    if (s === "REJECTED") {
        return `${base} border-rose-400 text-rose-700 bg-rose-50`;
    }
    if (s === "PAID") {
        return `${base} border-sky-400 text-sky-700 bg-sky-50`;
    }
    if (s === "PENDING_HOD" || s === "PENDING_CEO") {
        return `${base} border-violet-300 text-violet-700 bg-violet-50`;
    }
    if (s === "SUBMITTED" || s === "PENDING") {
        return `${base} border-amber-300 text-amber-700 bg-amber-50`;
    }
    return `${base} border-slate-300 text-slate-700 bg-slate-50`;
}

function fmtLocal(iso?: string | null, epoch?: number | null): string {
    const s = (iso ?? "").trim();
    if (s) {
        const m = s.match(/^(\d{4}-\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
        if (m) return `${m[1]} ${m[2]}`;
        return s;
    }

    const n = typeof epoch === "number" ? epoch : Number(epoch);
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

function fmtTs(ts?: number | null): string {
    if (!ts) return "—";

    const ms = ts < 10_000_000_000 ? ts * 1000 : ts;
    const d = new Date(ms);

    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString();
}

function shortId(id: string): string {
    const s = (id || "").trim();
    if (!s) return "—";
    if (s.length <= 18) return s;
    return `${s.slice(0, 8)}...${s.slice(-6)}`;
}

function buildPageRange(page: number, totalPages: number): number[] {
    if (totalPages <= 7) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    const out: number[] = [];
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);

    out.push(1);
    for (let p = start; p <= end; p++) out.push(p);
    out.push(totalPages);

    return Array.from(new Set(out)).sort((a, b) => a - b);
}

function formatStageLabel(v?: string | null): string {
    const s = safeStr(v, "").toUpperCase();
    if (!s) return "—";
    if (s === "HOD") return "HOD";
    if (s === "CEO") return "CEO";
    if (s === "FINANCE") return "Finance";
    return s;
}

export default function ClaimsDetailDrawer({
    open,
    onClose,
    claimId,
    onChanged,
}: Props) {
    const [data, setData] = useState<ClaimDetail | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [copied, setCopied] = useState(false);

    const [actLoading, setActLoading] =
        useState<"APPROVE" | "REJECT" | "PAID" | "">("");

    const [actError, setActError] = useState("");
    const [infoSaving, setInfoSaving] = useState(false);
    const [infoError, setInfoError] = useState("");

    const [editOpen, setEditOpen] = useState(false);
    const [draftCategory, setDraftCategory] = useState("");
    const [draftRemark, setDraftRemark] = useState("");
    const [draftClient, setDraftClient] = useState("");
    const [draftEmployeeId, setDraftEmployeeId] = useState("");
    const [draftEmployeeName, setDraftEmployeeName] = useState("");
    const [draftSubmittedBy, setDraftSubmittedBy] = useState("");
    const [draftAmount, setDraftAmount] = useState("");
    const [draftCurrency, setDraftCurrency] = useState("");

    const [rejectOpen, setRejectOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState("");

    const [auditPage, setAuditPage] = useState(1);
    const AUDIT_PER_PAGE = 5;

    const claim = data?.claim ?? null;
    const receipt = data?.receipt ?? null;
    const audit: AuditItem[] = Array.isArray(data?.audit) ? data.audit : [];

    const id = safeStr(claim?.id ?? claimId, "—");
    const status = normStatus(claim?.status);
    const workspace = safeStr(claim?.workspace, "—");
    const submitted = fmtLocal(
        claim?.submittedAtLocalIso ?? null,
        claim?.submittedAt ?? null
    );

    const category = safeStr(claim?.categoryLabel, "—");
    const descriptionText = getClaimDescription(claim);
    const client = safeStr(claim?.clientName, "—");
    const employeeText = getEmployeeDisplay(claim);
    const employeeIdText = safeStr(claim?.employeeId, "—");
    const submittedByText = safeStr(claim?.submittedBy, "—");
    const amountText = getAmountDisplay(claim);

    const currentStage = safeStr(claim?.approvalState?.currentStage, "—");
    const completedStages = Array.isArray(claim?.approvalState?.completedStages)
        ? claim!.approvalState!.completedStages!
        : [];

    const canEdit = canEditClaim(claim?.status);
    const canApprove = canApproveClaim(claim?.status);
    const canReject = canRejectClaim(claim?.status);
    const canMarkPaid = canMarkClaimPaid(claim?.status);

    const isBusy = loading || infoSaving || actLoading !== "";

    const rejectedReason = useMemo(() => {
        return getRejectedReasonFromAudit(audit);
    }, [audit]);

    const receiptUrl = receipt?.previewUrl ?? null;
    const receiptType = (receipt?.contentType ?? "").toLowerCase();
    const isPdf =
        receiptType.includes("pdf") ||
        (receiptUrl ? receiptUrl.toLowerCase().includes(".pdf") : false);

    const auditSorted: AuditItem[] = useMemo(() => {
        const arr: AuditItem[] = Array.isArray(audit) ? [...audit] : [];
        arr.sort((a, b) => (Number(b?.ts ?? 0) || 0) - (Number(a?.ts ?? 0) || 0));
        return arr;
    }, [audit]);

    const auditTotalPages = useMemo(() => {
        return Math.max(1, Math.ceil(auditSorted.length / AUDIT_PER_PAGE));
    }, [auditSorted.length]);

    const auditPageItems = useMemo(() => {
        const start = (auditPage - 1) * AUDIT_PER_PAGE;
        return auditSorted.slice(start, start + AUDIT_PER_PAGE);
    }, [auditSorted, auditPage]);

    const auditPageButtons = useMemo(() => {
        return buildPageRange(auditPage, auditTotalPages);
    }, [auditPage, auditTotalPages]);

    const doCopy = useCallback(async () => {
        const full = String(claim?.id ?? "").trim();
        if (!full) return;
        try {
            await navigator.clipboard.writeText(full);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 900);
        } catch {
            // ignore
        }
    }, [claim?.id]);

    async function loadDetail() {
        if (!open || !claimId) return;

        setLoading(true);
        setError("");

        try {
            const d = await getClaimDetail(claimId);
            setData(d ?? null);
        } catch (e: unknown) {
            const msg =
                e instanceof Error ? e.message : "Failed to load claim detail";
            setError(String(msg));
            setData(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!open) return;

        setData(null);
        setError("");
        setActError("");
        setInfoError("");
        setRejectOpen(false);
        setRejectReason("");
        setEditOpen(false);
        setAuditPage(1);

        void loadDetail();
    }, [open, claimId]);

    useEffect(() => {
        if (auditPage > auditTotalPages) {
            setAuditPage(auditTotalPages);
        }
    }, [auditPage, auditTotalPages]);

    async function doApprove() {
        if (!claim?.id || !canApprove) return;

        setActLoading("APPROVE");
        setActError("");

        try {
            const out = await updateClaimStatus({
                id: claim.id,
                action: "APPROVE",
            });

            if (!out?.ok) {
                throw new Error(out?.reason || "Approve failed");
            }

            await loadDetail();
            await onChanged?.();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Approve failed";
            setActError(String(msg));
        } finally {
            setActLoading("");
        }
    }

    async function doReject() {
        if (!claim?.id || !canReject) return;
        const reason = rejectReason.trim();
        if (!reason) return;

        setActLoading("REJECT");
        setActError("");

        try {
            const out = await updateClaimStatus({
                id: claim.id,
                action: "REJECT",
                reason,
            });

            if (!out?.ok) {
                throw new Error(out?.reason || "Reject failed");
            }

            setRejectOpen(false);
            setRejectReason("");

            await loadDetail();
            await onChanged?.();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Reject failed";
            setActError(String(msg));
        } finally {
            setActLoading("");
        }
    }

    async function doMarkPaid() {
        if (!claim?.id || !canMarkPaid) return;

        setActLoading("PAID");
        setActError("");

        try {
            const out = await updateClaimStatus({
                id: claim.id,
                action: "PAID",
            });

            if (!out?.ok) {
                throw new Error(out?.reason || "Mark paid failed");
            }

            await loadDetail();
            await onChanged?.();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Mark paid failed";
            setActError(String(msg));
        } finally {
            setActLoading("");
        }
    }

    async function doSaveInfo() {
        if (!claim?.id || !canEdit) return;

        setInfoSaving(true);
        setInfoError("");

        try {
            const out = await updateClaimInfo({
                id: claim.id,
                categoryLabel: draftCategory.trim() || null,
                categoryRemark: draftRemark.trim() || null,
                clientName: draftClient.trim() || null,
                description: draftRemark.trim() || null,

                employeeId: draftEmployeeId.trim() || null,
                employeeName: draftEmployeeName.trim() || null,
                submittedBy: draftSubmittedBy.trim() || null,

                amount:
                    draftAmount.trim() === ""
                        ? null
                        : Number.isFinite(Number(draftAmount))
                            ? Number(draftAmount)
                            : null,
                currency: draftCurrency.trim() || null,
            });

            if (!out?.ok) {
                throw new Error("Save failed");
            }

            setEditOpen(false);

            await loadDetail();
            await onChanged?.();
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : "Save failed";
            setInfoError(String(msg));
        } finally {
            setInfoSaving(false);
        }
    }

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                aria-label="Close"
                className="absolute inset-0 bg-black/40"
                onClick={onClose}
            />

            <div
                className="absolute right-0 top-0 h-full w-[92vw] max-w-xl rounded-l-2xl border-l overflow-y-auto"
                style={{
                    borderColor: "var(--ax-border-active)",
                    background: "var(--ax-panel)",
                }}
            >
                <div
                    className="px-4 py-3 border-b"
                    style={{ borderColor: "var(--ax-border-active)" }}
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="text-sm font-semibold">Claim Detail</div>

                            <div className="mt-1 flex items-center gap-2 min-w-0">
                                <div
                                    className="font-mono text-[12px] opacity-80 truncate"
                                    title={id}
                                >
                                    {shortId(String(claim?.id ?? claimId ?? ""))}
                                </div>

                                {claim?.id ? (
                                    <button
                                        type="button"
                                        className={[
                                            "text-[11px] px-2 py-0.5 rounded-md border",
                                            "hover:bg-[var(--ax-panel-2)]",
                                            copied
                                                ? "border-emerald-400 text-emerald-700"
                                                : "border-slate-200 opacity-80",
                                        ].join(" ")}
                                        onClick={doCopy}
                                        title="Copy full claim id"
                                    >
                                        {copied ? "Copied" : "Copy"}
                                    </button>
                                ) : null}
                            </div>
                        </div>

                        <div className="shrink-0">
                            <span className={pillClass(status)}>{status}</span>
                        </div>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-3 text-xs opacity-80">
                        <div>
                            <div className="text-[11px] opacity-70">Submitted (Local)</div>
                            <div className="font-semibold text-sm opacity-95">{submitted}</div>
                        </div>
                        <div>
                            <div className="text-[11px] opacity-70">Workspace</div>
                            <div className="font-semibold text-sm opacity-95">{workspace}</div>
                        </div>
                    </div>

                    {error ? <div className="text-xs text-rose-600 mt-2">{error}</div> : null}
                    {actError ? <div className="text-xs text-rose-600 mt-2">{actError}</div> : null}
                    {infoError ? <div className="text-xs text-rose-600 mt-2">{infoError}</div> : null}
                </div>

                <div className="p-4 space-y-4">
                    {/* Summary */}
                    <div
                        className="rounded-2xl border p-4"
                        style={{
                            borderColor: "var(--ax-border-active)",
                            background: "var(--ax-panel)",
                        }}
                    >
                        <div className="flex items-center justify-between">
                            <div className="text-sm font-semibold">Summary</div>

                            {!editOpen ? (
                                <button
                                    type="button"
                                    disabled={!canEdit || isBusy}
                                    className="text-xs px-3 py-1 rounded-lg border font-semibold disabled:opacity-50"
                                    style={{
                                        borderColor:
                                            ((canEdit && !isBusy && status === "SUBMITTED") ||
                                                status === "PENDING")
                                                ? "#2563eb"
                                                : "var(--ax-border-active)",
                                        background:
                                            ((canEdit && !isBusy && status === "SUBMITTED") ||
                                                status === "PENDING")
                                                ? "#2563eb"
                                                : "transparent",
                                        color:
                                            ((canEdit && !isBusy && status === "SUBMITTED") ||
                                                status === "PENDING")
                                                ? "#ffffff"
                                                : "inherit",
                                    }}
                                    onClick={() => {
                                        setDraftCategory(String(claim?.categoryLabel ?? ""));
                                        setDraftRemark(
                                            String(claim?.description ?? claim?.categoryRemark ?? "")
                                        );
                                        setDraftClient(String(claim?.clientName ?? ""));
                                        setDraftEmployeeId(String(claim?.employeeId ?? ""));
                                        setDraftEmployeeName(String(claim?.employeeName ?? ""));
                                        setDraftSubmittedBy(String(claim?.submittedBy ?? ""));
                                        setDraftAmount(
                                            claim?.amount != null ? String(claim.amount) : ""
                                        );
                                        setDraftCurrency(String(claim?.currency ?? ""));
                                        setInfoError("");
                                        setEditOpen(true);
                                    }}
                                >
                                    Edit
                                </button>
                            ) : null}
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-[11px] opacity-70">Employee</div>
                                {!editOpen ? (
                                    <div className="text-sm font-semibold mt-0.5">
                                        {employeeText}
                                    </div>
                                ) : (
                                    <input
                                        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                                        style={{
                                            borderColor: "var(--ax-border-active)",
                                            background: "var(--ax-panel)",
                                        }}
                                        value={draftEmployeeName}
                                        onChange={(e) => setDraftEmployeeName(e.target.value)}
                                        disabled={infoSaving}
                                        placeholder="Employee name"
                                    />
                                )}
                            </div>

                            <div>
                                <div className="text-[11px] opacity-70">Employee ID</div>
                                {!editOpen ? (
                                    <div className="text-sm font-semibold mt-0.5">
                                        {employeeIdText}
                                    </div>
                                ) : (
                                    <input
                                        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                                        style={{
                                            borderColor: "var(--ax-border-active)",
                                            background: "var(--ax-panel)",
                                        }}
                                        value={draftEmployeeId}
                                        onChange={(e) => setDraftEmployeeId(e.target.value)}
                                        disabled={infoSaving}
                                        placeholder="Employee ID"
                                    />
                                )}
                            </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-[11px] opacity-70">Submitted By</div>
                                {!editOpen ? (
                                    <div className="text-sm font-semibold mt-0.5">
                                        {submittedByText}
                                    </div>
                                ) : (
                                    <input
                                        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                                        style={{
                                            borderColor: "var(--ax-border-active)",
                                            background: "var(--ax-panel)",
                                        }}
                                        value={draftSubmittedBy}
                                        onChange={(e) => setDraftSubmittedBy(e.target.value)}
                                        disabled={infoSaving}
                                        placeholder="Submitted by"
                                    />
                                )}
                            </div>

                            <div>
                                <div className="text-[11px] opacity-70">Client</div>
                                {!editOpen ? (
                                    <div className="text-sm font-semibold mt-0.5">{client}</div>
                                ) : (
                                    <input
                                        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                                        style={{
                                            borderColor: "var(--ax-border-active)",
                                            background: "var(--ax-panel)",
                                        }}
                                        value={draftClient}
                                        onChange={(e) => setDraftClient(e.target.value)}
                                        disabled={infoSaving}
                                    />
                                )}
                            </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-[11px] opacity-70">Category</div>
                                {!editOpen ? (
                                    <div className="text-sm font-semibold mt-0.5">{category}</div>
                                ) : (
                                    <input
                                        className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                                        style={{
                                            borderColor: "var(--ax-border-active)",
                                            background: "var(--ax-panel)",
                                        }}
                                        value={draftCategory}
                                        onChange={(e) => setDraftCategory(e.target.value)}
                                        disabled={infoSaving}
                                    />
                                )}
                            </div>

                            <div>
                                <div className="text-[11px] opacity-70">Amount</div>
                                {!editOpen ? (
                                    <div className="text-sm font-semibold mt-0.5">{amountText}</div>
                                ) : (
                                    <div className="mt-1 grid grid-cols-[88px_minmax(0,1fr)] gap-2">
                                        <input
                                            className="w-full rounded-xl border px-3 py-2 text-sm"
                                            style={{
                                                borderColor: "var(--ax-border-active)",
                                                background: "var(--ax-panel)",
                                            }}
                                            value={draftCurrency}
                                            onChange={(e) => setDraftCurrency(e.target.value)}
                                            disabled={infoSaving}
                                            placeholder="SGD"
                                        />

                                        <input
                                            className="w-full min-w-0 rounded-xl border px-3 py-2 text-sm"
                                            style={{
                                                borderColor: "var(--ax-border-active)",
                                                background: "var(--ax-panel)",
                                            }}
                                            value={draftAmount}
                                            onChange={(e) => setDraftAmount(e.target.value)}
                                            disabled={infoSaving}
                                            placeholder="0.00"
                                            inputMode="decimal"
                                        />
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-3">
                            <div className="text-[11px] opacity-70">Description</div>
                            {!editOpen ? (
                                <div className="text-sm font-semibold mt-0.5">
                                    {descriptionText}
                                </div>
                            ) : (
                                <textarea
                                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
                                    style={{
                                        borderColor: "var(--ax-border-active)",
                                        background: "var(--ax-panel)",
                                    }}
                                    rows={3}
                                    value={draftRemark}
                                    onChange={(e) => setDraftRemark(e.target.value)}
                                    disabled={infoSaving}
                                />
                            )}
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-4">
                            <div>
                                <div className="text-[11px] opacity-70">Current Approval Stage</div>
                                <div className="text-sm font-semibold mt-0.5">
                                    {formatStageLabel(currentStage)}
                                </div>
                            </div>

                            <div>
                                <div className="text-[11px] opacity-70">Completed Stages</div>
                                <div className="text-sm font-semibold mt-0.5">
                                    {completedStages.length
                                        ? completedStages.map((s) => formatStageLabel(s)).join(", ")
                                        : "—"}
                                </div>
                            </div>
                        </div>

                        {editOpen ? (
                            <div className="mt-4 flex gap-2">
                                <button
                                    type="button"
                                    disabled={infoSaving}
                                    className="px-3 py-2 rounded-xl border text-sm font-semibold disabled:opacity-50"
                                    style={{ borderColor: "var(--ax-border-active)" }}
                                    onClick={() => {
                                        setEditOpen(false);
                                        setInfoError("");
                                    }}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    disabled={infoSaving}
                                    className="px-3 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
                                    style={{ background: "#2563eb" }}
                                    onClick={doSaveInfo}
                                >
                                    {infoSaving ? "Saving..." : "Save"}
                                </button>
                            </div>
                        ) : null}

                        {status === "REJECTED" && rejectedReason ? (
                            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3">
                                <div className="text-[11px] font-semibold text-rose-700">
                                    Rejected Reason
                                </div>
                                <div className="text-sm mt-1 text-rose-800">
                                    {safeStr(rejectedReason, "—")}
                                </div>
                            </div>
                        ) : null}
                    </div>

                    {/* Receipt */}
                    <div
                        className="rounded-2xl border p-4"
                        style={{
                            borderColor: "var(--ax-border-active)",
                            background: "var(--ax-panel)",
                        }}
                    >
                        <div className="flex items-center justify-between">
                            <div className="text-sm font-semibold">Receipt</div>
                            {receiptUrl ? (
                                <a
                                    className="text-xs underline opacity-80 hover:opacity-100"
                                    href={receiptUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Open
                                </a>
                            ) : null}
                        </div>

                        {!receiptUrl ? (
                            <div className="text-sm opacity-70 mt-2">
                                No receipt preview URL.
                            </div>
                        ) : isPdf ? (
                            <div className="mt-3">
                                <object
                                    data={receiptUrl}
                                    type="application/pdf"
                                    width="100%"
                                    height="520"
                                />
                            </div>
                        ) : (
                            <div
                                className="mt-3 rounded-xl border overflow-hidden"
                                style={{ borderColor: "var(--ax-border-active)" }}
                            >
                                <img
                                    src={receiptUrl}
                                    alt="receipt"
                                    className="w-full"
                                    style={{
                                        maxHeight: 560,
                                        objectFit: "contain",
                                        background: "white",
                                    }}
                                />
                            </div>
                        )}
                    </div>

                    {/* Audit */}
                    <div
                        className="rounded-2xl border p-4"
                        style={{
                            borderColor: "var(--ax-border-active)",
                            background: "var(--ax-panel)",
                        }}
                    >
                        <div className="flex items-center justify-between">
                            <div className="text-sm font-semibold">Audit</div>
                            <div className="text-[11px] opacity-70">
                                Total {auditSorted.length} · {AUDIT_PER_PAGE}/page
                            </div>
                        </div>

                        <div className="mt-3 space-y-2">
                            {auditPageItems.length ? (
                                auditPageItems.map((a, idx) => (
                                    <div
                                        key={`${auditPage}-${a.ts ?? 0}-${idx}`}
                                        className="rounded-xl border p-3"
                                        style={{
                                            borderColor: "var(--ax-border-active)",
                                            background: "var(--ax-panel)",
                                        }}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="text-xs font-semibold">
                                                {safeStr(a.action, "—")}
                                            </div>
                                            <div className="text-[11px] opacity-70">
                                                {fmtTs(a.ts ?? null)}
                                            </div>
                                        </div>

                                        {a.message ? (
                                            <div className="text-sm mt-2 opacity-90">{a.message}</div>
                                        ) : null}

                                        <div className="text-[11px] opacity-70 mt-2">
                                            by: {safeStr(a.by, "—")}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-sm opacity-70">No audit records.</div>
                            )}
                        </div>

                        {auditSorted.length > 0 ? (
                            <div className="mt-4">
                                <div className="flex items-center justify-center gap-2">
                                    <button
                                        type="button"
                                        disabled={auditPage <= 1}
                                        className="h-8 w-8 rounded-md border text-sm disabled:opacity-40"
                                        style={{ borderColor: "var(--ax-border-active)" }}
                                        onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                                    >
                                        {"<"}
                                    </button>

                                    {auditPageButtons.map((p) => (
                                        <button
                                            key={p}
                                            type="button"
                                            className={[
                                                "h-8 min-w-8 px-2 rounded-md border text-sm",
                                                p === auditPage
                                                    ? "font-extrabold"
                                                    : "font-semibold opacity-80",
                                            ].join(" ")}
                                            style={{
                                                borderColor: "var(--ax-border-active)",
                                                background:
                                                    p === auditPage ? "var(--ax-panel-2)" : "transparent",
                                            }}
                                            onClick={() => setAuditPage(p)}
                                        >
                                            {p}
                                        </button>
                                    ))}

                                    <button
                                        type="button"
                                        disabled={auditPage >= auditTotalPages}
                                        className="h-8 w-8 rounded-md border text-sm disabled:opacity-40"
                                        style={{ borderColor: "var(--ax-border-active)" }}
                                        onClick={() =>
                                            setAuditPage((p) => Math.min(auditTotalPages, p + 1))
                                        }
                                    >
                                        {">"}
                                    </button>
                                </div>

                                <div className="text-center text-[11px] opacity-60 mt-2">
                                    Page {auditPage} / {auditTotalPages}
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* bottom action bar */}
                {claim?.id ? (
                    <div className="sticky bottom-0 p-4 pt-0">
                        <div className="flex flex-wrap gap-2 justify-end">
                            {canApprove ? (
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    className="px-4 py-2 rounded-xl font-semibold text-white disabled:opacity-50"
                                    style={{ background: "#16a34a" }}
                                    onClick={doApprove}
                                >
                                    {actLoading === "APPROVE" ? "Approving..." : "Approve"}
                                </button>
                            ) : null}

                            {canReject ? (
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    className="px-4 py-2 rounded-xl font-semibold text-white disabled:opacity-50"
                                    style={{ background: "#dc2626" }}
                                    onClick={() => setRejectOpen(true)}
                                >
                                    Reject
                                </button>
                            ) : null}

                            {canMarkPaid ? (
                                <button
                                    type="button"
                                    disabled={isBusy}
                                    className="px-4 py-2 rounded-xl font-semibold text-white disabled:opacity-50"
                                    style={{ background: "#0284c7" }}
                                    onClick={doMarkPaid}
                                >
                                    {actLoading === "PAID" ? "Marking..." : "Mark as Paid"}
                                </button>
                            ) : null}
                        </div>
                    </div>
                ) : null}

                {/* reject modal */}
                {rejectOpen ? (
                    <div
                        className="fixed inset-0 z-[60] flex items-center justify-center p-4"
                        style={{ background: "rgba(0,0,0,0.35)" }}
                        onClick={() => {
                            if (actLoading) return;
                            setRejectOpen(false);
                        }}
                    >
                        <div
                            className="w-[min(520px,100%)] rounded-2xl border p-4"
                            style={{
                                background: "#fff",
                                borderColor: "var(--ax-border-active)",
                            }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="font-bold">Reject Claim</div>
                            <div className="text-xs opacity-70 mt-1">
                                Please provide a reason. This will be recorded in audit.
                            </div>

                            <textarea
                                className="mt-3 w-full rounded-xl border p-3 text-sm outline-none"
                                style={{ borderColor: "var(--ax-border-active)" }}
                                rows={4}
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                placeholder="Reject reason (required)"
                                disabled={actLoading !== ""}
                            />

                            <div className="mt-4 flex justify-end gap-2">
                                <button
                                    type="button"
                                    className="px-4 py-2 rounded-xl border font-semibold"
                                    style={{ borderColor: "var(--ax-border-active)" }}
                                    disabled={actLoading !== ""}
                                    onClick={() => setRejectOpen(false)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    className="px-4 py-2 rounded-xl font-semibold text-white disabled:opacity-50"
                                    style={{ background: "#dc2626" }}
                                    disabled={actLoading !== "" || !rejectReason.trim()}
                                    onClick={doReject}
                                >
                                    {actLoading === "REJECT" ? "Rejecting..." : "Confirm Reject"}
                                </button>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}