/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/sections/SchedulerNotifyConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Presentational notification confirmation modal for Scheduler workspace.
   Keeps preview and confirm-send rendering separate from workspace logic.

   CHANGELOG
   ----------------------------------------------------------------------

   2026-03-30 — Phase 4 (Workspace Refactor: Modal Extraction)
   - ADD: extracted notification confirm modal UI from SchedulerWorkspaceView
   - KEEP: no change to notification workflow or API behavior
   - IMPROVE: reduce workspace file size and isolate modal rendering

   ====================================================================== */

import { Send } from "lucide-react";
import { formatSkipReason } from "@/components/scheduler/workspace/utils/workspaceFormatters";
import type { WhatsAppDispatchPreviewResponse } from "@/components/scheduler/workspace/api/schedulerWorkspaceApi";

type TranslateFn = (key: string) => string;

export default function SchedulerNotifyConfirmModal(props: {
  open: boolean;
  previewResult: WhatsAppDispatchPreviewResponse | null;
  sendLoading: boolean;
  noSendableItems: boolean;
  secondaryButtonClass: string;
  successButtonClass: string;
  disabledButtonClass: string;
  t: TranslateFn;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const {
    open,
    previewResult,
    sendLoading,
    noSendableItems,
    secondaryButtonClass,
    successButtonClass,
    disabledButtonClass,
    t,
    onClose,
    onConfirm,
  } = props;

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/40 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-950">
        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t("scheduler.confirmNotify")}
        </div>

        <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {t("scheduler.workspace.notify.description")}
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex justify-between text-sm">
            <span>{t("scheduler.workspace.notify.ready")}</span>
            <span>{previewResult?.ready_to_send ?? 0}</span>
          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span>{t("scheduler.workspace.notify.skipped")}</span>
            <span>{previewResult?.skipped ?? 0}</span>
          </div>
        </div>

        <div className="mt-4 max-h-60 overflow-y-auto space-y-2">
          {previewResult?.preview_items?.map((item) => (
            <div key={item.slot_id} className="border p-2 text-xs rounded-lg">
              <div className="font-medium">
                {item.worker_name} ({item.worker_phone})
              </div>
              <div className="text-slate-500">
                {item.restaurant_name} • {item.date} • {item.shift}
              </div>
            </div>
          ))}
        </div>

        {(previewResult?.skipped_items?.length ?? 0) > 0 && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-500 mb-1">
              {t("scheduler.workspace.notify.skipped")}
            </div>

            <div className="space-y-2">
              {previewResult?.skipped_items?.map((item) => (
                <div
                  key={item.slot_id}
                  className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs"
                >
                  <div className="font-medium">
                    {item.worker_name} (
                    {item.worker_phone || t("scheduler.workspace.notify.noPhone")}
                    )
                  </div>
                  <div className="text-amber-700">
                    {t("scheduler.workspace.notify.reason")}:{" "}
                    {formatSkipReason(item.skip_reason)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
          {t("scheduler.workspace.notify.warning")}
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={onClose}
            disabled={sendLoading}
          >
            {t("scheduler.admin.cancel")}
          </button>

          <button
            type="button"
            className={
              sendLoading || noSendableItems
                ? disabledButtonClass
                : successButtonClass
            }
            onClick={onConfirm}
            disabled={sendLoading || noSendableItems}
          >
            <Send className="h-4 w-4" />
            {sendLoading
              ? t("scheduler.status.sending")
              : noSendableItems
                ? t("scheduler.workspace.notify.none")
                : t("scheduler.confirmNotify")}
          </button>
        </div>
      </div>
    </div>
  );
}