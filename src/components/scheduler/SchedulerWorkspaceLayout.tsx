"use client";

/* ======================================================================
   SchedulerWorkspaceLayout

   PURPOSE
   ----------------------------------------------------------------------
   Responsive 3-pane workspace layout with collapsible rails.

   Left  : SchedulerConfigPanel
   Center: Schedule board
   Right : SchedulerInspectorPanel

   FEATURES
   ----------------------------------------------------------------------
   • Collapsible left rail
   • Collapsible right rail
   • Focus mode (center only)
   • Smooth animation
   • Mobile safe
   • Strict types (no any)
   ====================================================================== */

import { useState } from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Maximize2,
  Minimize2,
} from "lucide-react";

type Props = {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
};

export default function SchedulerWorkspaceLayout({
  left,
  center,
  right,
}: Props) {
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const showLeft = !focusMode;
  const showRight = !focusMode;

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden">
      {showLeft && (
        <section
          className={[
            "hidden lg:flex min-h-0 h-full flex-col border-r bg-white transition-all duration-200 ease-out",
            leftCollapsed ? "w-14" : "w-[320px]",
          ].join(" ")}
        >
          <div className="shrink-0 flex items-center justify-end p-2 border-b">
            <button
              type="button"
              onClick={() => setLeftCollapsed((v) => !v)}
              className="p-1 rounded hover:bg-gray-100"
              aria-label={leftCollapsed ? "Expand left panel" : "Collapse left panel"}
              title={leftCollapsed ? "Expand left panel" : "Collapse left panel"}
            >
              {leftCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            </button>
          </div>

          {!leftCollapsed ? (
            <div className="flex-1 min-h-0 overflow-y-auto">{left}</div>
          ) : (
            <div className="flex-1 min-h-0" />
          )}
        </section>
      )}

      <section className="flex flex-1 min-w-0 min-h-0 flex-col">
        <div className="shrink-0 flex items-center justify-end gap-2 p-2 border-b bg-white">
          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            className="p-2 rounded hover:bg-gray-100"
            aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
            title={focusMode ? "Exit focus mode" : "Enter focus mode"}
          >
            {focusMode ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>

          {!focusMode && (
            <button
              type="button"
              onClick={() => setRightCollapsed((v) => !v)}
              className="p-2 rounded hover:bg-gray-100"
              aria-label={rightCollapsed ? "Expand right panel" : "Collapse right panel"}
              title={rightCollapsed ? "Expand right panel" : "Collapse right panel"}
            >
              {rightCollapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">{center}</div>
      </section>

      {showRight && (
        <section
          className={[
            "hidden lg:flex min-h-0 h-full flex-col border-l bg-white transition-all duration-200 ease-out",
            rightCollapsed ? "w-10" : "w-[360px]",
          ].join(" ")}
        >
          <div className="shrink-0 flex items-center justify-start p-2 border-b">
            <button
              type="button"
              onClick={() => setRightCollapsed((v) => !v)}
              className="p-1 rounded hover:bg-gray-100"
              aria-label={rightCollapsed ? "Expand right panel" : "Collapse right panel"}
              title={rightCollapsed ? "Expand right panel" : "Collapse right panel"}
            >
              {rightCollapsed ? <PanelRightOpen size={18} /> : <PanelRightClose size={18} />}
            </button>
          </div>

          {!rightCollapsed ? (
            <div className="flex-1 min-h-0 overflow-y-auto">{right}</div>
          ) : (
            <div className="flex-1 min-h-0" />
          )}
        </section>
      )}
    </div>
  );
}