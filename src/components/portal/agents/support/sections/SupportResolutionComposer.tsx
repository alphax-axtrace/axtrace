/* ======================================================================
   src/components/portal/agents/support/sections/SupportResolutionComposer.tsx
   ====================================================================== */

"use client";

import AxComposer from "@/components/shared/ui/AxComposer";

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
  return (
    <AxComposer
      title={t("supportHub.resolutionSummary")}
      placeholder={t(
        "supportHub.resolutionPlaceholder",
      )}
      submitLabel={t("supportHub.resolveTicket")}
      disabled={disabled}
      variant="success"
      minHeightClass="min-h-[100px]"
      onSubmit={(value) =>
        onResolve(ticketRef, value)
      }
    />
  );
}