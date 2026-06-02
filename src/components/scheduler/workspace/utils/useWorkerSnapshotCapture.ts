"use client";

/* ======================================================================
   FILE
   ----------------------------------------------------------------------
   src/components/scheduler/workspace/utils/useWorkerSnapshotCapture.ts

   PURPOSE
   ----------------------------------------------------------------------
   Shared worker weekly schedule snapshot capture hook for Scheduler.

   This hook centralizes:
   - snapshot DOM refs
   - capturing worker state
   - captured success tick state
   - DOM-to-PNG clipboard capture flow

   Used by:
   - QuickLoad worker weekly runtime board
   - Plan weekly board grid

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - UI-only
   - no backend calls
   - no scheduler state mutation
   - additive-only
   - reusable across Scheduler workspace views
   - tenant-safe: captures only already-rendered visible schedule data

   CHANGELOG
   ----------------------------------------------------------------------
   2026-06-03
   - ADD: shared worker snapshot capture hook
   - ADD: captured/capturing worker state management
   - ADD: reusable snapshot ref registry
   - ADD: DOM-to-PNG clipboard copy handler
   - KEEP: captureElementToClipboard as the rendering/clipboard engine
   ====================================================================== */

import { useRef, useState } from "react";
import { captureElementToClipboard } from "@/components/scheduler/shared/captureElementToClipboard";

export type WorkerSnapshotCaptureResult = {
  capturedWorkerId: string | null;
  capturingWorkerId: string | null;
  snapshotRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  registerSnapshotRef: (
    workerKey: string
  ) => (element: HTMLDivElement | null) => void;
  handleCaptureWorkerSchedule: (workerKey: string) => Promise<void>;
  isWorkerCaptured: (workerKey: string) => boolean;
  isWorkerCapturing: (workerKey: string) => boolean;
};

export function useWorkerSnapshotCapture(): WorkerSnapshotCaptureResult {
  const snapshotRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [capturedWorkerId, setCapturedWorkerId] = useState<string | null>(null);
  const [capturingWorkerId, setCapturingWorkerId] = useState<string | null>(
    null
  );

  function registerSnapshotRef(workerKey: string) {
    return (element: HTMLDivElement | null) => {
      snapshotRefs.current[workerKey] = element;
    };
  }

  async function handleCaptureWorkerSchedule(workerKey: string): Promise<void> {
    setCapturingWorkerId(workerKey);

    try {
      const result = await captureElementToClipboard(
        snapshotRefs.current[workerKey],
        {
          backgroundColor: "#ffffff",
          pixelRatio: 2,
        }
      );

      if (!result.ok) {
        console.error(
          "[useWorkerSnapshotCapture] failed to capture worker schedule",
          {
            workerKey,
            reason: result.reason,
          }
        );
        return;
      }

      setCapturedWorkerId(workerKey);

      window.setTimeout(() => {
        setCapturedWorkerId((current) =>
          current === workerKey ? null : current
        );
      }, 2000);
    } catch (error) {
      console.error(
        "[useWorkerSnapshotCapture] failed to capture worker schedule",
        {
          workerKey,
          error,
        }
      );
    } finally {
      setCapturingWorkerId((current) =>
        current === workerKey ? null : current
      );
    }
  }

  function isWorkerCaptured(workerKey: string): boolean {
    return capturedWorkerId === workerKey;
  }

  function isWorkerCapturing(workerKey: string): boolean {
    return capturingWorkerId === workerKey;
  }

  return {
    capturedWorkerId,
    capturingWorkerId,
    snapshotRefs,
    registerSnapshotRef,
    handleCaptureWorkerSchedule,
    isWorkerCaptured,
    isWorkerCapturing,
  };
}