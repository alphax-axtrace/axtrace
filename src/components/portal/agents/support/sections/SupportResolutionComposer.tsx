/* ======================================================================
   src/components/portal/agents/support/sections/SupportResolutionComposer.tsx
   ====================================================================== */

"use client";

import { useState } from "react";

type Props = {
  ticketRef: string;

  onResolve: (
    ticketRef: string,
    resolutionSummary: string,
  ) => void;

  t: (key: string) => string;

  disabled?: boolean;
};

export default function SupportResolutionComposer({
  ticketRef,
  onResolve,
  t,
  disabled = false,
}: Props) {
  const [resolutionSummary, setResolutionSummary] =
    useState("");

  const canSubmit =
    !disabled &&
    resolutionSummary.trim().length > 0;

  function handleSubmit() {
    const value = resolutionSummary.trim();

    if (!value) {
      return;
    }

    onResolve(ticketRef, value);
    setResolutionSummary("");
  }

  return (
    <section>
      <div className="mb-2 text-sm font-bold">
        {t("supportHub.resolutionSummary")}
      </div>

      <div className="rounded-[20px] border border-emerald-100 bg-emerald-50/40 p-3">
        <textarea
          value={resolutionSummary}
          disabled={disabled}
          onChange={(event) =>
            setResolutionSummary(event.target.value)
          }
          placeholder={t(
            "supportHub.resolutionPlaceholder",
          )}
          className="min-h-[100px] w-full resize-y rounded-xl border border-emerald-200 bg-white p-3 text-sm outline-none focus:border-emerald-500"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {t("supportHub.resolveTicket")}
          </button>
        </div>
      </div>
    </section>
  );
}