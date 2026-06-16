import type {
  AxStatusColorKey,
  AxStatusFlowStep,
  AxStatusFlowStepState,
} from "@/components/shared/ui/AxStatusFlow";

import {
  normalizeSupportStatus,
  type NormalizedSupportStatus,
} from "../engine/status";

type TranslationFn = (key: string) => string;

type ConcreteSupportStatus = Exclude<NormalizedSupportStatus, "">;

const SUPPORT_STATUS_FLOW: ConcreteSupportStatus[] = [
  "new",
  "in_progress",
  "waiting_requester",
  "resolved",
  "closed",
];

function getSupportStatusLabelKey(status: ConcreteSupportStatus): string {
  switch (status) {
    case "new":
      return "supportHub.statusNew";
    case "in_progress":
      return "supportHub.statusInProgress";
    case "waiting_requester":
      return "supportHub.statusWaitingRequester";
    case "resolved":
      return "supportHub.statusResolved";
    case "closed":
      return "supportHub.statusClosed";
  }
}

function getSupportStatusColorKey(
  status: ConcreteSupportStatus,
): AxStatusColorKey {
  switch (status) {
    case "new":
      return "green";
    case "in_progress":
      return "amber";
    case "waiting_requester":
      return "purple";
    case "resolved":
      return "green";
    case "closed":
      return "slate";
  }
}

function getSupportStatusStepState(input: {
  stepStatus: ConcreteSupportStatus;
  currentStatus: NormalizedSupportStatus;
}): AxStatusFlowStepState {
  const currentIndex = currentStatusToIndex(input.currentStatus);

  const stepIndex = SUPPORT_STATUS_FLOW.indexOf(input.stepStatus);

  if (currentIndex < 0) {
    return stepIndex === 0 ? "current" : "idle";
  }

  if (stepIndex < currentIndex) {
    return "done";
  }

  if (stepIndex === currentIndex) {
    return "current";
  }

  return "idle";
}

function currentStatusToIndex(status: NormalizedSupportStatus): number {
  if (!status) {
    return -1;
  }

  return SUPPORT_STATUS_FLOW.indexOf(status);
}

export function buildSupportTicketStatusFlow(
  status: string | null | undefined,
  t: TranslationFn,
): AxStatusFlowStep[] {
  const currentStatus = normalizeSupportStatus(status);

  return SUPPORT_STATUS_FLOW.map((stepStatus) => ({
    id: stepStatus,
    label: t(getSupportStatusLabelKey(stepStatus)),
    state: getSupportStatusStepState({
      stepStatus,
      currentStatus,
    }),
    colorKey: getSupportStatusColorKey(stepStatus),
  }));
}
