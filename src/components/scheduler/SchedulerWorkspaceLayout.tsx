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
import { PanelLeftClose, PanelRightClose, Maximize2, Minimize2 } from "lucide-react";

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
    <div className="flex h-full w-full overflow-hidden">

      {/* LEFT PANEL */}
      {showLeft && (
        <div
          className={`border-r bg-white transition-all duration-200 ease-out
          ${leftCollapsed ? "w-14" : "w-[320px]"}
          hidden lg:block`}
        >
          <div className="flex items-center justify-end p-2 border-b">
            <button
              onClick={() => setLeftCollapsed(!leftCollapsed)}
              className="p-1 rounded hover:bg-gray-100"
            >
              <PanelLeftClose size={18} />
            </button>
          </div>

          {!leftCollapsed && (
            <div className="h-full overflow-y-auto">{left}</div>
          )}
        </div>
      )}

      {/* CENTER */}
      <div className="flex-1 min-w-0 flex flex-col">

        {/* TOP BAR */}
        <div className="flex items-center justify-end gap-2 p-2 border-b bg-white">

          {/* focus mode */}
          <button
            onClick={() => setFocusMode(!focusMode)}
            className="p-2 rounded hover:bg-gray-100"
          >
            {focusMode ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>

          {/* toggle insights */}
          {!focusMode && (
            <button
              onClick={() => setRightCollapsed(!rightCollapsed)}
              className="p-2 rounded hover:bg-gray-100"
            >
              <PanelRightClose size={18} />
            </button>
          )}

        </div>

        {/* CENTER CONTENT */}
        <div className="flex-1 overflow-hidden">{center}</div>
      </div>

      {/* RIGHT PANEL */}
      {showRight && (
        <div
          className={`border-l bg-white transition-all duration-200 ease-out
          ${rightCollapsed ? "w-10" : "w-[360px]"}
          hidden lg:block`}
        >
          {!rightCollapsed && (
            <div className="h-full overflow-y-auto">{right}</div>
          )}
        </div>
      )}
    </div>
  );
}