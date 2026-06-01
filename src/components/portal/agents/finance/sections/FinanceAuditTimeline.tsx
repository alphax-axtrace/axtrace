"use client";

import type { FinanceApprovalEvent } from "@/lib/finance/types";

import {
  formatFinanceDate,
  formatFinanceRaw,
} from "../selectors";

type Props = {
  events: FinanceApprovalEvent[];
  loading: boolean;
  error: string;
  t: (key: string) => string;
};

export default function FinanceAuditTimeline({
  events,
  loading,
  error,
  t,
}: Props) {
  if (loading) {
    return (
      <div className="text-sm text-slate-500">
        {t("common.loading")}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="text-sm text-slate-500">
        {t("finance.timeline.noEvents")}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {events.map((event, index) => {
        const title =
          event.decision ||
          event.event_type ||
          t("finance.sections.timeline");

        const key =
          event.event_id ||
          event.sk ||
          `${title}-${index}`;

        return (
          <div
            key={key}
            className="rounded-2xl border border-slate-100 p-3"
          >
            <div className="text-sm font-semibold text-slate-900">
              {formatFinanceRaw(title)}
            </div>

            <div className="mt-1 text-xs text-slate-500">
              {event.actor || event.created_by || "-"} ·{" "}
              {formatFinanceDate(event.created_at)}
            </div>

            {event.stage ? (
              <div className="mt-2 text-xs text-slate-500">
                {t("finance.fields.currentStage")}:{" "}
                {formatFinanceRaw(event.stage)}
              </div>
            ) : null}

            {event.comment || event.reason ? (
              <div className="mt-2 rounded-xl bg-slate-50 p-2 text-sm text-slate-700">
                {event.comment || event.reason}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}