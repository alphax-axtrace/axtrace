"use client";
/* ======================================================================
   src/components/scheduler/shared/captureElementToClipboard.ts

   PURPOSE
   ----------------------------------------------------------------------
   Purpose: reusable DOM → PNG → clipboard engine.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-06-01
    - ADD: reusable client-side element snapshot capture utility
    - ADD: ClipboardItem image/png support guard
    - ADD: html-to-image blob rendering with white background and pixel ratio
    - KEEP: no backend/API/tenant dependency
   ====================================================================== */

import { toBlob } from "html-to-image";

export type CaptureElementToClipboardResult = {
  ok: boolean;
  reason?: string;
};

export async function captureElementToClipboard(
  element: HTMLElement | null,
  options?: {
    backgroundColor?: string;
    pixelRatio?: number;
  }
): Promise<CaptureElementToClipboardResult> {
  if (!element) {
    return {
      ok: false,
      reason: "Snapshot element not found",
    };
  }

  if (typeof window === "undefined") {
    return {
      ok: false,
      reason: "Snapshot capture is only available in browser",
    };
  }

  if (!navigator.clipboard?.write) {
    return {
      ok: false,
      reason: "Clipboard image write is not supported in this browser",
    };
  }

  if (typeof ClipboardItem === "undefined") {
    return {
      ok: false,
      reason: "ClipboardItem is not supported in this browser",
    };
  }

  const blob = await toBlob(element, {
    backgroundColor: options?.backgroundColor ?? "#ffffff",
    pixelRatio: options?.pixelRatio ?? 2,
    cacheBust: true,
  });

  if (!blob) {
    return {
      ok: false,
      reason: "Failed to render snapshot image",
    };
  }

  await navigator.clipboard.write([
    new ClipboardItem({
      "image/png": blob,
    }),
  ]);

  return {
    ok: true,
  };
}