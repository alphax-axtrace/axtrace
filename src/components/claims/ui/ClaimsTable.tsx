// src/components/claims/ui/ClaimsTable.tsx

"use client";

import type { ClaimCase } from "../types";
import {
    getAmountDisplay,
    getClaimDescription,
    getEmployeeDisplay,
} from "@/lib/claims/normalize";

type Props = {
    items: ClaimCase[];
    loading?: boolean;
    error?: string | null;
    onOpenDetail: (id: string) => void | Promise<void>;
    emptyText?: string;
    resolvedRejectReasons?: Record<string, string>;
};

function safeStr(v: unknown, d = "—"): string {
    if (v === null || v === undefined) return d;
    const s = String(v).trim();
    return s || d;
}

function shortId(id?: string | null): string {
    const s = (id || "").trim();
    if (!s) return "—";
    if (s.length <= 18) return s;
    return `${s.slice(0, 8)}...${s.slice(-6)}`;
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

export default function ClaimsTable({
    items,
    loading = false,
    error = null,
    onOpenDetail,
    emptyText = "No claims found.",
    resolvedRejectReasons = {},
}: Props) {
    return (
        <div
            className="overflow-hidden rounded-2xl border"
            style={{
                borderColor: "var(--ax-border-active)",
                background: "var(--ax-panel)",
            }}
        >
            <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px] table-fixed text-sm">
                    <thead
                        className="text-[11px] uppercase"
                        style={{ background: "var(--ax-panel-2)" }}
                    >
                        <tr>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Claim ID
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Employee
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Status
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Submitted
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Category
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Description
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Amount
                            </th>
                            <th className="px-4 py-3 text-left font-semibold opacity-70">
                                Client
                            </th>
                            <th className="w-[200px] max-w-[200px] px-4 py-3 text-left font-semibold opacity-70">
                                Rejected Reason
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            <tr>
                                <td
                                    colSpan={9}
                                    className="px-4 py-10 text-center text-sm opacity-70"
                                >
                                    Loading...
                                </td>
                            </tr>
                        ) : error ? (
                            <tr>
                                <td
                                    colSpan={9}
                                    className="px-4 py-10 text-center text-sm text-rose-600"
                                >
                                    {error}
                                </td>
                            </tr>
                        ) : items.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={9}
                                    className="px-4 py-10 text-center text-sm opacity-70"
                                >
                                    {emptyText}
                                </td>
                            </tr>
                        ) : (
                            items.map((c) => {
                                const rejectedReason =
                                    normStatus(c.status) === "REJECTED"
                                        ? safeStr(resolvedRejectReasons[c.id], "—")
                                        : "—";

                                const employeeText = getEmployeeDisplay(c);
                                const descriptionText = getClaimDescription(c);
                                const amountText = getAmountDisplay(c);

                                return (
                                    <tr
                                        key={c.id}
                                        className="cursor-pointer border-t transition-colors hover:bg-black/[0.02]"
                                        style={{ borderColor: "var(--ax-border-active)" }}
                                        onClick={() => void onOpenDetail(c.id)}
                                    >
                                        <td className="px-4 py-3">
                                            <div className="font-mono text-xs" title={c.id}>
                                                {shortId(c.id)}
                                            </div>
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="max-w-[180px] truncate" title={employeeText}>
                                                {employeeText}
                                            </div>
                                        </td>

                                        <td className="px-4 py-3">
                                            <span className={pillClass(c.status)}>
                                                {normStatus(c.status)}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3">
                                            {fmtLocal(
                                                c.submittedAtLocalIso ?? null,
                                                c.submittedAt ?? null
                                            )}
                                        </td>

                                        <td className="px-4 py-3">
                                            <div
                                                className="max-w-[180px] truncate"
                                                title={safeStr(c.categoryLabel)}
                                            >
                                                {safeStr(c.categoryLabel)}
                                            </div>
                                        </td>

                                        <td className="px-4 py-3">
                                            <div
                                                className="max-w-[280px] truncate"
                                                title={descriptionText}
                                            >
                                                {descriptionText}
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3">
                                            <div className="max-w-[140px] truncate" title={amountText}>
                                                {amountText}
                                            </div>
                                        </td>

                                        <td className="px-4 py-3">
                                            <div
                                                className="max-w-[180px] truncate"
                                                title={safeStr(c.clientName)}
                                            >
                                                {safeStr(c.clientName)}
                                            </div>
                                        </td>

                                        <td className="w-[200px] max-w-[200px] px-4 py-3">
                                            <div
                                                className={
                                                    normStatus(c.status) === "REJECTED"
                                                        ? "truncate text-rose-700"
                                                        : "truncate opacity-60"
                                                }
                                                title={rejectedReason}
                                            >
                                                {rejectedReason}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}