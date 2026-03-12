"use client";

/* ======================================================================
   src/components/portal/workspace/OperationalWorkspaceRenderer.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Render app-specific operational workspace UIs inside Workspace variant.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-06
   - ✅ New: Operational workspace renderer switch (AppKey → view)
   - ✅ Scheduler: mounts SchedulerWorkspaceView for appKey === "scheduler"
   - ✅ Strict typing: input is unknown, narrowed via guards
   - ✅ No `any`

   2026-03-11
   - ✅ ADD: optional tenantId passthrough for scheduler workspace publish flow
   - ✅ FIX: scheduler workspace can now receive explicit tenant context from parent
   ====================================================================== */

import React from "react";
import type { AppKey } from "@/components/portal/apps";

import SchedulerWorkspaceView from "@/components/scheduler/SchedulerWorkspaceView";
import type { SchedulerDemoOutputJson } from "@/components/scheduler/demo/runSchedulerDemo";

export type OperationalWorkspaceRendererProps = {
  appKey: AppKey;
  outputJson: unknown; // normalized structured output from ChatPanel extraction
  tenantId?: string;
  onRerun?: () => void;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isSchedulerOutputJson(v: unknown): v is SchedulerDemoOutputJson {
  if (!isRecord(v)) return false;

  const state = v["state"];
  const policy = v["policy"];
  const meta = v["meta"];

  if (!isRecord(state)) return false;
  if (!isRecord(policy)) return false;
  if (!isRecord(meta)) return false;

  const week = state["week"];
  if (!isRecord(week)) return false;
  if (typeof week["label"] !== "string") return false;

  return true;
}

export default function OperationalWorkspaceRenderer(
  props: OperationalWorkspaceRendererProps
) {
  const { appKey, outputJson, tenantId, onRerun } = props;

  if (appKey === "scheduler") {
    if (!isSchedulerOutputJson(outputJson)) {
      return (
        <div className="p-4 text-sm text-slate-500">
          Scheduler workspace expects <code>output_json</code> shaped like{" "}
          <code>{"{ state, policy, meta }"}</code>.
        </div>
      );
    }

    return (
      <SchedulerWorkspaceView
        outputJson={outputJson}
        tenantId={tenantId}
        onRerun={onRerun}
      />
    );
  }

  return (
    <div className="p-4 text-sm text-slate-500">
      No operational workspace view registered for <b>{appKey}</b>.
    </div>
  );
}