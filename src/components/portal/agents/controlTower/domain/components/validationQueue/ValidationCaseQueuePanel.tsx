"use client";

import {
  AxQueueProvider,
} from "@/components/shared/ui/axQueue";

import {
  ValidationCaseQueueSection,
} from "./ValidationCaseQueueSection";

type Props = {
  tenantId: string;
};

export function ValidationCaseQueuePanel({
  tenantId,
}: Props) {
  return (
    <AxQueueProvider>
      <ValidationCaseQueueSection tenantId={tenantId} />
    </AxQueueProvider>
  );
}