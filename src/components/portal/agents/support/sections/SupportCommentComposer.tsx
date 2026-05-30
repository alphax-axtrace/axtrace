/* ======================================================================
   src/components/portal/agents/support/sections/SupportCommentComposer.tsx
   ====================================================================== */

"use client";

import { useState } from "react";

type Props = {
  ticketRef: string;

  onAddComment: (
    ticketRef: string,
    comment: string,
  ) => void;

  t: (key: string) => string;

  disabled?: boolean;
};

export default function SupportCommentComposer({
  ticketRef,
  onAddComment,
  t,
  disabled = false,
}: Props) {
  const [commentText, setCommentText] =
    useState("");

  const canSubmit =
    !disabled &&
    commentText.trim().length > 0;

  function handleSubmit() {
    const value = commentText.trim();

    if (!value) {
      return;
    }

    onAddComment(ticketRef, value);

    setCommentText("");
  }

  return (
    <section>
      <div className="mb-2 text-sm font-bold">
        {t("supportHub.addComment")}
      </div>

      <div className="rounded-[20px] border border-slate-200 bg-white p-3">
        <textarea
          value={commentText}
          disabled={disabled}
          onChange={(event) =>
            setCommentText(
              event.target.value,
            )
          }
          placeholder={t(
            "supportHub.commentPlaceholder",
          )}
          className="min-h-[120px] w-full resize-y rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {t("supportHub.addComment")}
          </button>
        </div>
      </div>
    </section>
  );
}