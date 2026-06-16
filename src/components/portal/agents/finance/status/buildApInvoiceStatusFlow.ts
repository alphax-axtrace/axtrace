import type {
  AxStatusColorKey,
  AxStatusFlowStep,
  AxStatusFlowStepState,
} from "@/components/shared/ui/AxStatusFlow";

import type { ApInvoiceDetail } from "@/lib/finance/types";

import { formatFinanceRaw } from "../selectors";

type TranslationFn = (key: string) => string;

const DRAFT_STAGE = "DRAFT";
const PAID_STAGE = "PAID";

const LOW_AMOUNT_LIMIT = 1999.99;
const MID_AMOUNT_LIMIT = 5000;

function translateOrRaw(
  key: string,
  fallback: string,
  t: TranslationFn,
): string {
  const translated = t(key);

  if (!translated || translated === key) {
    return fallback;
  }

  return translated;
}

function normalizeStage(value?: string | null): string {
  return String(value || "")
    .trim()
    .toUpperCase();
}

function parseAmount(value?: string | null): number {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : 0;
}

function buildFallbackApprovalRoute(invoice: ApInvoiceDetail): string[] {
  const amount = parseAmount(invoice.total_amount_base ?? invoice.total_amount);

  if (amount <= LOW_AMOUNT_LIMIT) {
    return ["HOD", "FINANCE_AUTHORISATION"];
  }

  if (amount <= MID_AMOUNT_LIMIT) {
    return ["HOD", "EXECUTIVE", "FINANCE_AUTHORISATION"];
  }

  return ["FINANCE_REVIEW", "COMMITTEE_CALL", "HOD", "FINANCE_AUTHORISATION"];
}

function getApInvoiceStepState(input: {
  stage: string;
  invoice: ApInvoiceDetail;
  completedStages: Set<string>;
}): AxStatusFlowStepState {
  const status = normalizeStage(input.invoice.status);
  const currentStage = normalizeStage(input.invoice.current_stage);

  if (input.stage === DRAFT_STAGE) {
    return status === DRAFT_STAGE ? "current" : "done";
  }

  if (input.stage === PAID_STAGE) {
    return status === PAID_STAGE ? "current" : "idle";
  }

  if (input.completedStages.has(input.stage)) {
    return "done";
  }

  if (currentStage === input.stage) {
    return "current";
  }

  return "idle";
}

function getApInvoiceStageLabel(stage: string, t: TranslationFn): string {
  return translateOrRaw(
    `finance.workflowStages.${stage}`,
    formatFinanceRaw(stage),
    t,
  );
}

function getApInvoiceStageColorKey(stage: string): AxStatusColorKey {
  switch (stage) {
    case DRAFT_STAGE:
      return "slate";
    case "HOD":
      return "amber";
    case "EXECUTIVE":
      return "orange";
    case "COMMITTEE_CALL":
      return "purple";
    case "FINANCE_REVIEW":
      return "blue";
    case "FINANCE_AUTHORISATION":
    case PAID_STAGE:
      return "green";
    default:
      return "blue";
  }
}

function buildLifecycleStages(invoice: ApInvoiceDetail): string[] {
  const backendRoute = (invoice.approval_route ?? [])
    .map(normalizeStage)
    .filter(Boolean);

  const route =
    backendRoute.length > 0
      ? backendRoute
      : buildFallbackApprovalRoute(invoice);

  return [DRAFT_STAGE, ...route, PAID_STAGE];
}

export function buildApInvoiceStatusFlow(
  invoice: ApInvoiceDetail,
  t: TranslationFn,
): AxStatusFlowStep[] {
  const completedStages = new Set(
    (invoice.completed_stages ?? []).map(normalizeStage),
  );

  return buildLifecycleStages(invoice).map((stage) => ({
    id: stage,
    label: getApInvoiceStageLabel(stage, t),
    state: getApInvoiceStepState({
      stage,
      invoice,
      completedStages,
    }),
    colorKey: getApInvoiceStageColorKey(stage),
  }));
}
