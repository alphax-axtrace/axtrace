"use client";

/* ======================================================================
   ConfirmModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Reusable confirmation modal for Scheduler UI.

   This component replaces browser-native alert/confirm dialogs with a
   controlled, design-consistent modal aligned with AxTrace UX standards.

   Responsibilities:
   - Provide controlled confirmation flow (open / close / confirm / cancel)
   - Support different visual variants (default / danger)
   - Enable future extension (explainability, reasons, actions)

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI layer only (NO business logic)
   - Fully controlled component (no internal state)
   - Additive replacement for window.confirm
   - Investor-readable UX

   ARCHITECTURE ROLE
   ----------------------------------------------------------------------
   UI Layer (Presentation only)

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-23
   - ADD: initial ConfirmModal component
   - ADD: support for danger variant
   - ADD: flexible title / description / actions
   ====================================================================== */

import React from "react";

type ConfirmModalProps = {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  variant?: "default" | "danger";
};

export default function ConfirmModal({
  open,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  variant = "default",
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-[420px] rounded-2xl bg-white shadow-xl p-6">

        {/* Title */}
        <div className="text-lg font-semibold mb-2">
          {title}
        </div>

        {/* Description */}
        {description && (
          <div className="text-sm text-gray-600 mb-6">
            {description}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm"
          >
            {cancelText}
          </button>

          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm text-white ${
              variant === "danger"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-gray-900 hover:bg-black"
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}