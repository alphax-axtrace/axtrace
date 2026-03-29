"use client";

/* ======================================================================
   src/components/scheduler/ui/SchedulerMiniDetailSheet.tsx

   PURPOSE
   ----------------------------------------------------------------------
   WeChat-style detail sheet for Scheduler mini mode.

   This component provides:
   - inspector replacement for mini / mobile UI
   - slide-up contextual detail surface
   - assignment summary / recommendation / reasoning view
   - optional action entry points for assign / swap / override

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - mobile-first
   - WeChat / Doubao style
   - additive-only
   - no direct scheduler mutation logic
   - parent-controlled open / close state
   - optional action handlers only
   - translation-safe rendering

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-29
   - ADD: Scheduler mini detail sheet shell
   - ADD: recommendation / confidence / reasoning sections
   - ADD: optional CTA actions for assign / swap / override
   - ADD: safe empty-state fallback
   - KEEP: no scheduler business logic mutation inside component
   ====================================================================== */

import { useEffect } from "react";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  ClipboardList,
  MapPin,
  ShieldAlert,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

import { useI18n } from "@/i18n/LanguageProvider";

export type SchedulerMiniDetailData = {
  dayLabel?: string;
  dateLabel?: string;
  outletName?: string;
  shiftLabel?: string;
  timeLabel?: string;
  priorityLabel?: string;
  openShiftCountLabel?: string;

  suggestedWorkerName?: string;
  suggestedWorkerId?: string;
  suggestedWorkerMeta?: string;

  confidenceLabel?: string;
  confidenceValue?: number | null;

  statusTone?: "default" | "success" | "warning" | "danger";
  recommendationReason?: string;
  remarks?: string;

  insights?: string[];
  constraints?: string[];
};

type SchedulerMiniDetailSheetProps = {
  open: boolean;
  detail: SchedulerMiniDetailData | null;
  onClose: () => void;
  onAssign?: () => void;
  onSwap?: () => void;
  onOverride?: () => void;
};

function getToneClasses(tone: SchedulerMiniDetailData["statusTone"]): string {
  if (tone === "success") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";
  }

  if (tone === "warning") {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300";
  }

  if (tone === "danger") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300";
  }

  return "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200";
}

function getConfidenceBarWidth(value?: number | null): string {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "0%";
  }

  const clamped = Math.max(0, Math.min(100, value));
  return `${clamped}%`;
}

export function SchedulerMiniDetailSheet({
  open,
  detail,
  onClose,
  onAssign,
  onSwap,
  onOverride,
}: SchedulerMiniDetailSheetProps) {
  const { t } = useI18n();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleEscape);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const hasDetail = !!detail;

  const insights = detail?.insights ?? [];
  const constraints = detail?.constraints ?? [];

  function handleAssign() {
    if (onAssign) {
      onAssign();
    }
    onClose();
  }

  function handleSwap() {
    if (onSwap) {
      onSwap();
    }
    onClose();
  }

  function handleOverride() {
    if (onOverride) {
      onOverride();
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[90]">
      <button
        type="button"
        aria-label={t("scheduler.miniDetail.closeSheet")}
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="absolute inset-x-0 bottom-0">
        <div
          className="mx-auto w-full max-w-[640px] rounded-t-[28px] border border-slate-200 bg-white shadow-[0_-16px_48px_rgba(15,23,42,0.18)] dark:border-slate-800 dark:bg-slate-950 dark:shadow-none"
          style={{
            paddingBottom: "max(env(safe-area-inset-bottom, 0px), 12px)",
            maxHeight: "86vh",
          }}
        >
          <div className="flex justify-center pt-3">
            <div className="h-1.5 w-12 rounded-full bg-slate-200 dark:bg-slate-700" />
          </div>

          <div className="flex items-start justify-between px-4 pb-2 pt-3">
            <div className="min-w-0 pr-3">
              <div className="text-[17px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {t("scheduler.miniDetail.title")}
              </div>
              <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                {t("scheduler.miniDetail.subtitle")}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t("scheduler.miniDetail.close")}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X size={18} />
            </button>
          </div>

          <div className="overflow-y-auto px-3 pb-3">
            {!hasDetail ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  {t("scheduler.miniDetail.emptyTitle")}
                </div>
                <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {t("scheduler.miniDetail.emptyDescription")}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-[24px] border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-[18px] font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                          {detail.dayLabel || t("scheduler.miniDetail.notAvailable")}
                        </div>

                        {detail.priorityLabel ? (
                          <span
                            className={[
                              "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium",
                              getToneClasses(detail.statusTone),
                            ].join(" ")}
                          >
                            {detail.priorityLabel}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                        {[detail.dateLabel, detail.openShiftCountLabel]
                          .filter(Boolean)
                          .join(" · ")}
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                      <ClipboardList size={14} />
                      <span>{t("scheduler.miniDetail.shiftDetail")}</span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/70">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm dark:bg-slate-950 dark:text-slate-200">
                          <MapPin size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                            {t("scheduler.miniDetail.outlet")}
                          </div>
                          <div className="mt-1 text-[14px] font-semibold text-slate-900 dark:text-slate-100">
                            {detail.outletName || t("scheduler.miniDetail.notAvailable")}
                          </div>
                          <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                            {[detail.shiftLabel, detail.timeLabel]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/70">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm dark:bg-slate-950 dark:text-slate-200">
                          <UserRound size={18} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                            {t("scheduler.miniDetail.recommendedWorker")}
                          </div>
                          <div className="mt-1 text-[14px] font-semibold text-slate-900 dark:text-slate-100">
                            {detail.suggestedWorkerName ||
                              t("scheduler.miniDetail.noRecommendation")}
                          </div>

                          <div className="mt-1 text-[12px] text-slate-500 dark:text-slate-400">
                            {[detail.suggestedWorkerId, detail.suggestedWorkerMeta]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-2">
                    <Sparkles size={16} className="text-slate-500 dark:text-slate-400" />
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t("scheduler.miniDetail.aiRecommendation")}
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/70">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-[12px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                        {detail.confidenceLabel || t("scheduler.miniDetail.confidence")}
                      </div>
                      <div className="text-[13px] font-semibold text-slate-900 dark:text-slate-100">
                        {typeof detail.confidenceValue === "number"
                          ? `${detail.confidenceValue}%`
                          : t("scheduler.miniDetail.notAvailable")}
                      </div>
                    </div>

                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-slate-900 transition-all dark:bg-slate-200"
                        style={{ width: getConfidenceBarWidth(detail.confidenceValue) }}
                      />
                    </div>

                    <div className="mt-3 text-[13px] leading-6 text-slate-600 dark:text-slate-300">
                      {detail.recommendationReason ||
                        t("scheduler.miniDetail.noRecommendationReason")}
                    </div>
                  </div>

                  {detail.remarks ? (
                    <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 dark:border-slate-800 dark:bg-slate-900/70">
                      <div className="text-[12px] font-medium uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                        {t("scheduler.miniDetail.remarks")}
                      </div>
                      <div className="mt-2 text-[13px] leading-6 text-slate-600 dark:text-slate-300">
                        {detail.remarks}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-slate-500 dark:text-slate-400" />
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t("scheduler.miniDetail.keyInsights")}
                    </div>
                  </div>

                  {insights.length > 0 ? (
                    <div className="mt-3 space-y-2">
                      {insights.map((item, index) => (
                        <div
                          key={`${item}-${index}`}
                          className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3 text-[13px] leading-6 text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300"
                        >
                          {item}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                      {t("scheduler.miniDetail.noInsights")}
                    </div>
                  )}
                </div>

                <div className="rounded-[24px] border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={16} className="text-slate-500 dark:text-slate-400" />
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {t("scheduler.miniDetail.constraints")}
                    </div>
                  </div>

                  {constraints.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {constraints.map((item, index) => (
                        <span
                          key={`${item}-${index}`}
                          className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[12px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-3 text-[13px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                      {t("scheduler.miniDetail.noConstraints")}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 px-3 pb-3 pt-3 dark:border-slate-800">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={handleAssign}
                disabled={!onAssign || !hasDetail}
                className={[
                  "inline-flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-medium transition",
                  !onAssign || !hasDetail
                    ? "cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
                    : "bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200",
                ].join(" ")}
              >
                <CheckCircle2 size={16} />
                <span>{t("scheduler.miniDetail.assign")}</span>
              </button>

              <button
                type="button"
                onClick={handleSwap}
                disabled={!onSwap || !hasDetail}
                className={[
                  "inline-flex h-11 items-center justify-center gap-2 rounded-2xl border text-sm font-medium transition",
                  !onSwap || !hasDetail
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                ].join(" ")}
              >
                <ArrowRightLeft size={16} />
                <span>{t("scheduler.miniDetail.swap")}</span>
              </button>

              <button
                type="button"
                onClick={handleOverride}
                disabled={!onOverride || !hasDetail}
                className={[
                  "inline-flex h-11 items-center justify-center gap-2 rounded-2xl border text-sm font-medium transition",
                  !onOverride || !hasDetail
                    ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                ].join(" ")}
              >
                <ShieldAlert size={16} />
                <span>{t("scheduler.miniDetail.override")}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}