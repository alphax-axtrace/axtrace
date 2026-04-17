/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/hooks/useSchedulerWorkflow.ts

   PURPOSE
   ----------------------------------------------------------------------
   Encapsulate workflow actions (auto assign, publish, notify, preview).
   Keeps async logic out of workspace UI layer.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 5 (Workflow Extraction)
   - ADD: extracted workflow actions from SchedulerWorkspaceView
   - KEEP: no change to scheduler logic or behavior
   - IMPROVE: reduce file size and isolate side effects

   2026-04-09 — Phase 2
   - REMOVE: direct preview/send API calls from workflow hook
   - ADD: intent-based preview/send dispatch calls through dispatchClient
   - REMOVE: unnecessary preview response cast after dispatch client type convergence
   - CHANGE: keep workflow focused on orchestration while delegating dispatch transport to dispatch layer
   - KEEP: existing publish, preview, and send behavior unchanged
   - KEEP: existing backend preview/send contracts unchanged

   2026-04-09 — Phase 3 (Production Hardening)
   - REMOVE: legacy notificationCandidates dependency from workflow state
   - ADD: post-send dispatch refresh hook for server-driven UI consistency
   - CHANGE: harden send flow against partial failure and clearer user feedback
   - KEEP: existing backend contracts unchanged

   2026-04-10 — Phase 4 (Contract-Driven Dispatch Primary)
   - CHANGE: consume unified frontend dispatch preview/send contract from dispatchClient
   - KEEP: workflow orchestration-only responsibility

   2026-04-11 — Publish payload alignment
   - FIX: map workspace slot shape into publish-compatible backend slot contract
   - FIX: avoid passing raw workspace runtime slot shape directly to publish route
   - KEEP: preserve outputJson base structure while overriding slots only

   2026-04-12
   - CHANGE: allow partial publish even when pre-publish check returns blocking issues
   - KEEP: surface pre-publish issues as warnings/audit instead of hard-blocking publish
   - FIX: accept notify confirm modal payload and keep temporary phone override path alive

   2026-04-13
   - FIX: replace missing previewDispatchFromIntent/sendDispatchFromIntent imports
   - ALIGN: call previewDispatchAssignments/sendDispatchAssignments directly from dispatchClient
   - KEEP: workflow intent builder for local orchestration only
   - FIX: preserve phone override payload by forwarding runtime extra fields through typed request wrapper
   - FIX: stop reading unsupported `overrides` from DispatchIntent.options type
   ====================================================================== */

import type { Dispatch, SetStateAction } from "react";
import { runPrePublishCheck } from "@/lib/scheduler/prePublishCheck";
import type {
  JobSlot,
  SchedulerPolicy,
  SchedulerState,
} from "@/components/scheduler/types";
import type { SchedulerDemoOutputJson } from "@/components/scheduler/demo/runSchedulerDemo";
import {
  buildAutoAssignSummary,
  buildInitialWorkspaceState,
} from "../utils/workspaceBuilders";
import {
  publishSchedulerApi,
  runSchedulerApi,
  type PublishResponse,
  type SchedulerRunResponse,
} from "../api/schedulerWorkspaceApi";
import type {
  DispatchIntent,
  DispatchPreviewRequest,
  DispatchSendRequest,
  FrontendDispatchPreview,
} from "../dispatch/dispatchTypes";
import {
  previewDispatchAssignments,
  sendDispatchAssignments,
} from "../dispatch/dispatchClient";

type WorkflowStep = "generate" | "fix" | "publish" | "confirm";

type TranslateFn = (key: string) => string;

type ToastPayload = {
  title: string;
  description?: string;
};

type ToastApi = {
  success: (payload: ToastPayload) => void;
  error: (payload: ToastPayload) => void;
  info: (payload: ToastPayload) => void;
};

type AuditAppendItem = {
  title: string;
  detail?: string;
};

type SendNotifyConfirmPayload = {
  overrides?: Record<string, string>;
};

type UseSchedulerWorkflowDeps = {
  tenantId: string;
  scheduleStartDate: string;
  scheduleEndDate: string;
  weekLabel: string;
  confidence: number | null;
  unassigned: number;
  ENABLE_PRE_PUBLISH_BLOCK: boolean;
  outputJson: SchedulerDemoOutputJson;
  state: SchedulerState;
  policy: SchedulerPolicy;
  t: TranslateFn;
  toast: ToastApi;
  appendAuditItem: (item: AuditAppendItem) => void;
  refreshDispatchStatuses: (
    reason?: "init" | "notify" | "publish" | "rerun" | "manual"
  ) => Promise<void>;

  setState: Dispatch<SetStateAction<SchedulerState>>;
  setLastAutoSummary: Dispatch<SetStateAction<string>>;
  setWorkflowStep: Dispatch<SetStateAction<WorkflowStep>>;
  setWorkflowDirty: Dispatch<SetStateAction<boolean>>;
  setAutoAssignLoading: Dispatch<SetStateAction<boolean>>;
  setPublishLoading: Dispatch<SetStateAction<boolean>>;
  setSendLoading: Dispatch<SetStateAction<boolean>>;
  setNotifyPreviewLoading: Dispatch<SetStateAction<boolean>>;
  setNotifyPreviewResult: Dispatch<
    SetStateAction<FrontendDispatchPreview | null>
  >;
  setShowNotifyConfirmModal: Dispatch<SetStateAction<boolean>>;
  setShowConfirmStage: Dispatch<SetStateAction<boolean>>;
  setSendMessage: Dispatch<SetStateAction<string>>;
  setSendError: Dispatch<SetStateAction<string>>;
  setPublishMessage: Dispatch<SetStateAction<string>>;
  setPublishError: Dispatch<SetStateAction<string>>;
};

type PublishSlot = {
  id: string;
  date: string;
  outlet_id: string;
  outlet_name: string;
  shift: string;
  required_skill?: string;
  start: string;
  end: string;
  status: string;
  assigned_worker_id: string;
  assigned_worker_label: string;
  remarks?: string;
};

type DispatchRuntimeExtras = {
  overrides?: Record<string, string>;
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function countAssignedSlotsInList(slots: JobSlot[]): number {
  return slots.reduce((acc, slot) => {
    return acc + (slot.status === "ASSIGNED" ? 1 : 0);
  }, 0);
}

function mapSlotsForPublish(slots: JobSlot[]): PublishSlot[] {
  return slots.map((slot) => {
    const record = slot as unknown as Record<string, unknown>;

    const assignedWorkerId =
      asString(record["assigned_worker_id"]) ||
      asString(record["worker_id"]);

    const assignedWorkerLabel =
      asString(record["assigned_worker_label"]) ||
      asString(record["worker_label"]) ||
      asString(record["worker_name"]);

    const status = asString(record["status"]).toUpperCase();
    const normalizedStatus =
      status === "ASSIGNED" || assignedWorkerId ? "ASSIGNED" : "OPEN";

    return {
      id: asString(record["id"]),
      date: asString(record["date"]),
      outlet_id: asString(record["outlet_id"]),
      outlet_name:
        asString(record["outlet_name"]) || asString(record["outlet"]),
      shift: asString(record["shift"]),
      required_skill: asString(record["required_skill"]) || undefined,
      start: asString(record["start"]),
      end: asString(record["end"]),
      status: normalizedStatus,
      assigned_worker_id: assignedWorkerId,
      assigned_worker_label:
        assignedWorkerLabel || (assignedWorkerId ? assignedWorkerId : ""),
      remarks:
        asString(record["remarks"]) ||
        asString(record["remark"]) ||
        asString(record["notes"]) ||
        asString(record["note"]) ||
        undefined,
    };
  });
}

function normalizeOverrides(
  value: unknown
): Record<string, string> | undefined {
  if (!value || typeof value !== "object") {
    return undefined;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .map(([key, raw]) => [key.trim(), asString(raw)] as const)
    .filter(([key, phone]) => key.length > 0 && phone.length > 0);

  if (!entries.length) {
    return undefined;
  }

  return Object.fromEntries(entries);
}

export function useSchedulerWorkflow({
  tenantId,
  scheduleStartDate,
  scheduleEndDate,
  weekLabel,
  confidence,
  unassigned,
  ENABLE_PRE_PUBLISH_BLOCK,
  outputJson,
  state,
  policy,
  t,
  toast,
  appendAuditItem,
  refreshDispatchStatuses,
  setState,
  setLastAutoSummary,
  setWorkflowStep,
  setWorkflowDirty,
  setAutoAssignLoading,
  setPublishLoading,
  setSendLoading,
  setNotifyPreviewLoading,
  setNotifyPreviewResult,
  setShowNotifyConfirmModal,
  setShowConfirmStage,
  setSendMessage,
  setSendError,
  setPublishMessage,
  setPublishError,
}: UseSchedulerWorkflowDeps) {
  function buildWorkflowDispatchIntent(
    mode: "preview" | "send"
  ): DispatchIntent {
    return {
      tenant_id: tenantId,
      slot_ids: [],
      dispatch_scope: "worker_batch",
      mode,
      options: {
        start_date: scheduleStartDate,
        end_date: scheduleEndDate,
      } as DispatchIntent["options"],
    };
  }

  function buildPreviewRequest(
    intent: DispatchIntent
  ): DispatchPreviewRequest & DispatchRuntimeExtras {
    return {
      tenant_id: intent.tenant_id,
      start_date: scheduleStartDate,
      end_date: scheduleEndDate,
      mode: "preview",
    };
  }

  function buildSendRequest(
    intent: DispatchIntent,
    payload?: SendNotifyConfirmPayload
  ): DispatchSendRequest & DispatchRuntimeExtras {
    const overrides = normalizeOverrides(payload?.overrides);

    return {
      tenant_id: intent.tenant_id,
      start_date: scheduleStartDate,
      end_date: scheduleEndDate,
      mode: "send",
      ...(overrides ? { overrides } : {}),
    };
  }

  async function handleOpenNotifyPreview(): Promise<void> {
    if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
      toast.error({
        title: t("scheduler.workspace.notify.missingTenantOrDate"),
      });
      return;
    }

    try {
      setNotifyPreviewLoading(true);
      setNotifyPreviewResult(null);

      const intent = buildWorkflowDispatchIntent("preview");
      const request = buildPreviewRequest(intent);
      const json = await previewDispatchAssignments(request);

      // 🔥 DEBUG LOG START
      const raw = json as Record<string, unknown>;

      console.log("[notify-preview][raw-response]", raw);

      console.log(
        "[notify-preview][preview_items]",
        Array.isArray(raw["preview_items"]) ? raw["preview_items"] : []
      );

      console.log(
        "[notify-preview][skipped_items]",
        Array.isArray(raw["skipped_items"]) ? raw["skipped_items"] : []
      );

      console.log(
        "[notify-preview][items]",
        Array.isArray(raw["items"]) ? raw["items"] : []
      );

      // 👇 只看名字（最关键）
      console.log(
        "[notify-preview][names][preview_items]",
        (Array.isArray(raw["preview_items"]) ? raw["preview_items"] : []).map(
          (i: any) => i?.worker_name
        )
      );

      console.log(
        "[notify-preview][names][skipped_items]",
        (Array.isArray(raw["skipped_items"]) ? raw["skipped_items"] : []).map(
          (i: any) => i?.worker_name
        )
      );
      // 🔥 DEBUG LOG END

      setNotifyPreviewResult(json);

      if (!json.ok) {
        throw new Error(
          json.reason || t("scheduler.workspace.notify.previewFailed")
        );
      }

      setNotifyPreviewResult(json);
      setShowNotifyConfirmModal(true);
    } catch (error: unknown) {
      toast.error({
        title: t("scheduler.workspace.notify.previewFailed"),
        description: getErrorMessage(
          error,
          t("scheduler.workspace.notify.previewFailed")
        ),
      });
    } finally {
      setNotifyPreviewLoading(false);
    }
  }

  async function onAutoAssign(): Promise<void> {
    if (!tenantId) {
      toast.error({
        title: t("scheduler.errors.tenantRequiredForAutoAssign"),
      });
      return;
    }

    try {
      setAutoAssignLoading(true);

      const assignedBefore = countAssignedSlotsInList(state.slots);

      const json: SchedulerRunResponse = await runSchedulerApi({
        tenant_id: tenantId,
        tenant: tenantId,
        schedule_date: scheduleStartDate,
        date: scheduleStartDate,
        start_date: scheduleStartDate,
        end_date: scheduleEndDate,
        week_label: weekLabel,
        mode: "auto_assign",
      });

      if (!json.ok || !json.output_json) {
        throw new Error(json.reason || t("scheduler.errors.autoAssignFailed"));
      }

      const nextWorkspaceState = buildInitialWorkspaceState(json.output_json);
      const nextSlots = nextWorkspaceState.slots;
      const nextInsights = nextWorkspaceState.insights ?? state.insights ?? null;
      const nextAssignedHoursByWorker =
        nextWorkspaceState.assignedHoursByWorker ??
        state.assignedHoursByWorker ??
        {};

      const assignedAfter = countAssignedSlotsInList(nextSlots);
      const nextTotalSlots = nextSlots.length;
      const remainingUnassigned = nextTotalSlots - assignedAfter;

      const resolvedWeekLabel =
        nextWorkspaceState.week?.label ??
        json.output_json.state.week?.label ??
        json.output_json.meta?.weekLabel ??
        weekLabel;

      setState({
        ...nextWorkspaceState,
        slots: nextSlots,
        insights: nextInsights,
        assignedHoursByWorker: nextAssignedHoursByWorker,
      });

      setWorkflowStep("fix");
      setWorkflowDirty(true);

      setLastAutoSummary(
        buildAutoAssignSummary({
          assignedBefore,
          assignedAfter,
          remainingUnassigned,
        })
      );

      toast.success({
        title: `${t("scheduler.toast.autoAssignCompleted")} • ${t(
          "scheduler.workspace.week"
        )}: ${resolvedWeekLabel} • ${t("scheduler.boardUI.assigned")}: ${assignedAfter}/${nextTotalSlots} • ${t("scheduler.workspace.remaining")}: ${remainingUnassigned}`,
      });

      appendAuditItem({
        title: t("scheduler.audit.autoAssign"),
        detail: `${t("scheduler.workspace.week")}: ${resolvedWeekLabel} • ${t(
          "scheduler.boardUI.assigned"
        )}: ${assignedAfter}/${nextTotalSlots} • ${t(
          "scheduler.workspace.remaining"
        )}: ${remainingUnassigned}`,
      });
    } catch (error: unknown) {
      toast.error({
        title: t("scheduler.errors.autoAssignFailed"),
        description: getErrorMessage(
          error,
          t("scheduler.errors.autoAssignFailed")
        ),
      });
    } finally {
      setAutoAssignLoading(false);
    }
  }

  async function onPublish(): Promise<void> {
    try {
      setPublishLoading(true);
      setPublishError("");
      setPublishMessage("");

      const issues = runPrePublishCheck({
        slots: state.slots,
        workers: state.workers,
      });

      const currentBlockingIssues = issues.filter(
        (issue) => issue.severity === "blocking"
      );

      if (issues.length > 0) {
        toast.info({
          title: t("scheduler.toast.prePublishCheck"),
          description: issues.map((issue) => issue.message).join(" • "),
        });

        appendAuditItem({
          title: t("scheduler.audit.prePublishCheck"),
          detail: issues.map((issue) => issue.message).join(" • "),
        });
      }

      if (ENABLE_PRE_PUBLISH_BLOCK && currentBlockingIssues.length > 0) {
        toast.info({
          title: t("scheduler.toast.prePublishCheck"),
          description: currentBlockingIssues
            .map((issue) => issue.message)
            .join(" • "),
        });

        appendAuditItem({
          title: t("scheduler.audit.publishBlocked"),
          detail: `Proceeding with partial publish • ${currentBlockingIssues
            .map((issue) => issue.message)
            .join(" • ")}`,
        });
      }

      if (!tenantId) {
        throw new Error(t("scheduler.errors.tenantRequiredForPublish"));
      }

      type SchedulerPublishOutputJson = Omit<SchedulerDemoOutputJson, "state"> & {
        state: Omit<SchedulerDemoOutputJson["state"], "slots"> & {
          slots: PublishSlot[];
        };
      };

      const payload: SchedulerPublishOutputJson = {
        ...outputJson,
        state: {
          ...outputJson.state,
          slots: mapSlotsForPublish(state.slots),
        },
        policy,
        insights: state.insights ?? null,
        meta: {
          ...(outputJson.meta ?? {}),
          weekLabel,
          confidencePct:
            typeof confidence === "number"
              ? confidence
              : outputJson.meta?.confidencePct ?? 0,
          unassignedSlots: unassigned,
        },
      };

      const json: PublishResponse = await publishSchedulerApi({
        appKey: "scheduler",
        tenant_id: tenantId,
        tenant: tenantId,
        schedule_date: scheduleStartDate,
        date: scheduleStartDate,
        week_label: weekLabel,
        outputJson: payload as unknown as SchedulerDemoOutputJson,
      });

      if (!json.ok) {
        throw new Error(json.reason || t("scheduler.errors.publishFailed"));
      }

      const assigned = json.summary?.assignedSlots ?? 0;
      const unassignedSlots = json.summary?.unassignedSlots ?? 0;
      const nextTotal = json.summary?.totalSlots ?? 0;

      setSendMessage("");
      setSendError("");
      setNotifyPreviewResult(null);
      setShowConfirmStage(true);
      setWorkflowStep("publish");
      setWorkflowDirty(false);

      const successMessage = `${t(
        "scheduler.toast.publishedSuccessfully"
      )} • ${t("scheduler.workspace.week")}: ${json.weekLabel || weekLabel
        } • ${t("scheduler.boardUI.assigned")}: ${assigned}/${nextTotal} • ${t(
          "scheduler.workspace.unassigned"
        )}: ${unassignedSlots}`;

      setPublishMessage(successMessage);

      toast.success({
        title: successMessage,
      });

      appendAuditItem({
        title: t("scheduler.audit.publishSchedule"),
        detail: `${t("scheduler.workspace.week")}: ${json.weekLabel || weekLabel
          } • ${t("scheduler.boardUI.assigned")}: ${assigned}/${nextTotal} • ${t(
            "scheduler.workspace.unassigned"
          )}: ${unassignedSlots}`,
      });
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        t("scheduler.errors.publishFailed")
      );

      setPublishError(message);
      setShowConfirmStage(false);

      toast.error({
        title: t("scheduler.errors.publishFailed"),
        description: message,
      });
    } finally {
      setPublishLoading(false);
    }
  }

  async function onSendNotifications(
    payload?: SendNotifyConfirmPayload
  ): Promise<void> {
    try {
      setSendLoading(true);
      setSendError("");

      if (!tenantId || !scheduleStartDate || !scheduleEndDate) {
        throw new Error(t("scheduler.errors.tenantDateRequiredForWhatsApp"));
      }

      const intent = buildWorkflowDispatchIntent("send");
      const request = buildSendRequest(intent, payload);
      const json = await sendDispatchAssignments(request);

      if (!json.ok) {
        throw new Error(json.reason || t("scheduler.errors.whatsAppSendFailed"));
      }

      const sentCount = Number(json.sent ?? 0);
      const failedCount = Number(json.failed ?? 0);
      const skippedCount = Number(json.skipped ?? 0);

      const successMessage = `${t(
        "scheduler.toast.whatsAppDispatchCompleted"
      )} • ${t("scheduler.workspace.notify.sent")}: ${sentCount} • ${t(
        "scheduler.workspace.notify.failed"
      )}: ${failedCount} • ${t(
        "scheduler.workspace.notify.skipped"
      )}: ${skippedCount}`;

      setSendMessage(successMessage);

      if (failedCount > 0) {
        toast.error({
          title: t("scheduler.errors.whatsAppDispatchFailed"),
          description: `${successMessage} • ${t(
            "scheduler.workspace.notify.partialFailure"
          )}`,
        });
      } else if (skippedCount > 0) {
        toast.info({
          title: successMessage,
        });
      } else {
        toast.success({
          title: successMessage,
        });
      }

      appendAuditItem({
        title: t("scheduler.audit.whatsAppDispatch"),
        detail: `${t("scheduler.workspace.notify.sent")}: ${sentCount} • ${t(
          "scheduler.workspace.notify.failed"
        )}: ${failedCount} • ${t(
          "scheduler.workspace.notify.skipped"
        )}: ${skippedCount}`,
      });

      await refreshDispatchStatuses("manual");

      setWorkflowStep("confirm");
      setWorkflowDirty(false);
      setShowConfirmStage(false);
      setShowNotifyConfirmModal(false);
      setNotifyPreviewResult(null);
      setNotifyPreviewLoading(false);
    } catch (error: unknown) {
      const message = getErrorMessage(
        error,
        t("scheduler.errors.whatsAppSendFailed")
      );

      setSendError(message);

      toast.error({
        title: t("scheduler.errors.whatsAppDispatchFailed"),
        description: message,
      });

      await refreshDispatchStatuses("manual");
    } finally {
      setSendLoading(false);
    }
  }

  return {
    onAutoAssign,
    onPublish,
    onSendNotifications,
    handleOpenNotifyPreview,
  };
}
