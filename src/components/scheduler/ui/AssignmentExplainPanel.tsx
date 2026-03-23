/* ======================================================================
   src/components/scheduler/ui/AssignmentExplainPanel.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Investor-ready explainability panel for manual assignment decisions.

   This component is responsible for:
   - rendering a clear assignment decision status
   - showing override risk level with strong visual hierarchy
   - explaining WHY the current manual decision is good / risky
   - surfacing the recommended worker as the safer alternative
   - reinforcing human-in-the-loop governance messaging

   DESIGN INTENT
   ----------------------------------------------------------------------
   - UI-only presentation component
   - no engine logic
   - no scoring logic
   - no side effects
   - additive-only
   - consumes application-layer validation output only

   PHASE
   ----------------------------------------------------------------------
   Phase 7 — Decision Explainability + UX Polish

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-21
   - ADD: AssignmentExplainPanel initial investor-ready version
   - ADD: decision status header with override badge
   - ADD: concise summary section for 3-second readability
   - ADD: reason list section with capped human-readable items
   - ADD: recommended worker section for guided decision support
   - ADD: governance note for medium/high-risk manual overrides
   - KEEP: UI-only, additive-only, no engine or scoring changes
   ====================================================================== */

"use client";

import React from "react";
import type {
    ManualOverrideLevel,
    ManualVsAutoValidationResult,
} from "../application/validateManualVsAutoAssignment";

type AssignmentExplainPanelProps = {
    validation: ManualVsAutoValidationResult | null | undefined;
    recommendedWorkerId?: string | null;
    recommendedWorkerName?: string | null;
    recommendedSummary?: string | null;
    className?: string;
};

function getOverrideLabel(level: ManualOverrideLevel): string {
    switch (level) {
        case "aligned":
            return "Aligned";
        case "low_risk_override":
            return "Low Risk Override";
        case "medium_risk_override":
            return "Needs Review";
        case "high_risk_override":
            return "High-Risk Override";
    }
}

function getStatusTitle(level: ManualOverrideLevel): string {
    switch (level) {
        case "aligned":
            return "System-aligned decision";
        case "low_risk_override":
            return "Safe manual override";
        case "medium_risk_override":
            return "Manual override requires review";
        case "high_risk_override":
            return "High-risk manual override";
    }
}

function getStatusDescription(level: ManualOverrideLevel): string {
    switch (level) {
        case "aligned":
            return "This selection matches the current scheduler recommendation.";
        case "low_risk_override":
            return "This selection is acceptable and remains close to the scheduler recommendation.";
        case "medium_risk_override":
            return "This selection is valid, but it differs from the system's preferred assignment.";
        case "high_risk_override":
            return "This selection may violate scheduling constraints or create operational risk.";
    }
}

function getBadgeClassName(level: ManualOverrideLevel): string {
    const base =
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold";

    switch (level) {
        case "aligned":
            return `${base} bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300`;
        case "low_risk_override":
            return `${base} bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300`;
        case "medium_risk_override":
            return `${base} bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300`;
        case "high_risk_override":
            return `${base} bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300`;
    }
}

function getPanelClassName(level: ManualOverrideLevel): string {
    const base = "rounded-2xl border p-4 shadow-sm";

    switch (level) {
        case "aligned":
            return `${base} border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/40 dark:bg-emerald-950/10`;
        case "low_risk_override":
            return `${base} border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950`;
        case "medium_risk_override":
            return `${base} border-amber-200 bg-amber-50/40 dark:border-amber-900/40 dark:bg-amber-950/10`;
        case "high_risk_override":
            return `${base} border-red-200 bg-red-50/40 dark:border-red-900/40 dark:bg-red-950/10`;
    }
}

function getDotClassName(level: ManualOverrideLevel): string {
    const base = "h-2.5 w-2.5 rounded-full";

    switch (level) {
        case "aligned":
            return `${base} bg-emerald-500`;
        case "low_risk_override":
            return `${base} bg-slate-400`;
        case "medium_risk_override":
            return `${base} bg-amber-500`;
        case "high_risk_override":
            return `${base} bg-red-500`;
    }
}

function shouldShowGovernanceNote(level: ManualOverrideLevel): boolean {
    return (
        level === "medium_risk_override" || level === "high_risk_override"
    );
}

function buildRecommendedWorkerLabel(args: {
    recommendedWorkerName?: string | null;
    recommendedWorkerId?: string | null;
}): string {
    const { recommendedWorkerName, recommendedWorkerId } = args;

    if (recommendedWorkerName && recommendedWorkerId) {
        return `${recommendedWorkerName} (${recommendedWorkerId})`;
    }

    if (recommendedWorkerName) {
        return recommendedWorkerName;
    }

    if (recommendedWorkerId) {
        return recommendedWorkerId;
    }

    return "No recommendation available";
}

export default function AssignmentExplainPanel(
    props: AssignmentExplainPanelProps
) {
    const {
        validation,
        recommendedWorkerId = null,
        recommendedWorkerName = null,
        recommendedSummary = null,
        className = "",
    } = props;

    if (!validation || !validation.isValidated) {
        return (
            <section className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Assignment Decision
                </div>

                <div className="mt-2 font-semibold text-slate-900 dark:text-slate-100">
                    No valid assignment available
                </div>

                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    All candidates are currently blocked by scheduling constraints.
                </div>
            </section>
        );
    }

    const level = validation.overrideLevel;
    const reasons = validation.reasons.filter(Boolean).slice(0, 3);

    const hasRecommendedWorker =
        Boolean(recommendedWorkerId) || Boolean(recommendedWorkerName);

    const resolvedRecommendedWorkerId =
        recommendedWorkerId ?? validation.bestMatchWorkerId ?? null;

    const recommendedLabel = buildRecommendedWorkerLabel({
        recommendedWorkerName,
        recommendedWorkerId: resolvedRecommendedWorkerId,
    });

    const resolvedRecommendedSummary =
        recommendedSummary ??
        (hasRecommendedWorker
            ? "Better fit based on scheduler alignment and lower override risk."
            : null);

    return (
        <section className={[getPanelClassName(level), className].join(" ").trim()}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Assignment Decision
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                        <span className={getDotClassName(level)} aria-hidden="true" />
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {getStatusTitle(level)}
                        </h3>
                    </div>

                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {validation.summary || getStatusDescription(level)}
                    </p>
                </div>

                <div className={getBadgeClassName(level)}>
                    {getOverrideLabel(level)}
                </div>
            </div>

            {reasons.length > 0 ? (
                <div className="mt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Why this decision is flagged
                    </div>

                    <div className="mt-2 space-y-2">
                        {reasons.map((reason, index) => (
                            <div
                                key={`${reason}-${index}`}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200"
                            >
                                {reason}
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            {hasRecommendedWorker ? (
                <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900/40 dark:bg-blue-950/10">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                        Recommended Alternative
                    </div>

                    <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {recommendedLabel}
                    </div>

                    {resolvedRecommendedSummary ? (
                        <div className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
                            {resolvedRecommendedSummary}
                        </div>
                    ) : null}
                </div>
            ) : null}

            {shouldShowGovernanceNote(level) ? (
                <div className="mt-4 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs leading-5 text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    Manual override is allowed, but justification is recommended for governance and auditability.
                </div>
            ) : null}
        </section>
    );
}