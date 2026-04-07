"use client";

/* ======================================================================
   SchedulerSingleNotifyConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Confirmation modal for single assignment WhatsApp notification.

   This modal is triggered from SchedulerWeeklyBoard (green send button).

   It ensures:
   - single assignment notify (NOT weekly batch)
   - safe confirmation before sending
   - consistent AxTrace UI styling

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-07
   - NEW: single assignment notify confirmation modal
   ====================================================================== */

import { X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;

  workerName: string;
  phone?: string;
  date: string;
  shift: string;
  outletName: string;

  dispatchStatus?: string;
};

export default function SchedulerSingleNotifyConfirmModal({
  open,
  onClose,
  onConfirm,
  workerName,
  phone,
  date,
  shift,
  outletName,
  dispatchStatus,
}: Props) {
  if (!open) return null;

  const isDisabled =
    dispatchStatus === "pending" || dispatchStatus === "accepted";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl">

        {/* Header */}
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              Notify Worker
            </h2>
            <p className="text-sm text-gray-500">
              You are about to notify this worker for the selected assignment.
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-md p-2 text-gray-400 hover:bg-gray-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-4">

          {/* Assignment Card */}
          <div className="rounded-xl border p-4">
            <div className="text-sm font-medium text-gray-900">
              {workerName}
            </div>

            <div className="mt-2 text-sm text-gray-600">
              {outletName}
            </div>

            <div className="mt-1 text-sm text-gray-500">
              {date} · {shift}
            </div>

            <div className="mt-2 text-xs text-gray-500">
              {phone ? `📱 ${phone}` : "⚠️ No phone number"}
            </div>
          </div>

          {/* Info Banner */}
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-700">
            This worker will receive 1 WhatsApp message for this assignment only.
          </div>

          {/* Status */}
          {dispatchStatus && (
            <div className="text-xs text-gray-500">
              Current status: <span className="font-medium">{dispatchStatus}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t px-5 py-4">

          <button
            onClick={onClose}
            className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={isDisabled || !phone}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-white ${
              isDisabled || !phone
                ? "bg-gray-300 cursor-not-allowed"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            Send Notification
          </button>

        </div>
      </div>
    </div>
  );
}