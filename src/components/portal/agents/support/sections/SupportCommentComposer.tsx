/* ======================================================================
   src/components/portal/agents/support/sections/SupportCommentComposer.tsx
   ====================================================================== */

"use client";

import AxComposer from "@/components/shared/ui/AxComposer";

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
  return (
    <AxComposer
      title={t("supportHub.addComment")}
      placeholder={t("supportHub.commentPlaceholder")}
      submitLabel={t("supportHub.addComment")}
      disabled={disabled}
      onSubmit={(value) =>
        onAddComment(ticketRef, value)
      }
    />
  );
}