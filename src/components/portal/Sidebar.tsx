"use client";

import { APPS, type AppKey } from "./apps";
import SettingsButton from "./settings/SettingsButton";

export default function Sidebar({
  selectedKey,
  onSelect,
}: {
  selectedKey: AppKey;
  onSelect: (nextKey: AppKey) => void;
}) {
  return (
    <div className="h-full p-4 flex flex-col">
      {/* Main content */}
      <div className="flex-1 min-h-0">
        <div className="mb-4 text-sm font-semibold">AX Trace Frontend</div>

        <div className="mb-2 text-xs font-semibold text-muted-foreground">
          Apps
        </div>

        <div className="space-y-1">
          {APPS.map((a) => {
            const active = a.key === selectedKey;

            return (
              <button
                key={a.key}
                onClick={() => onSelect(a.key)}
                className={[
                  "group relative w-full rounded-md px-3 py-2 text-left text-sm",
                  "transition-colors duration-150 cursor-pointer",
                  active ? "font-semibold" : "",
                  // Theme-aware hover/active
                  active ? "bg-[var(--ax-panel-2)]" : "hover:bg-[var(--ax-panel-2)]/60",
                ].join(" ")}
                type="button"
              >
                {/* Active left indicator */}
                {active && (
                  <span className="absolute left-0 top-0 h-full w-[3px] rounded-r bg-[var(--ax-accent)]" />
                )}

                <span className="relative z-10">{a.name}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 mb-2 text-xs font-semibold text-muted-foreground">
          Conversations (MVP)
        </div>
        <div className="rounded-md border border-[var(--ax-border-active)] p-3 text-xs text-muted-foreground">
          MVP: 1 thread per app. Add multi-chat list later.
        </div>
      </div>

      {/* Bottom-left settings (Manus-style) */}
      <div className="mt-4 pt-3 border-t border-[var(--ax-border-active)]">
        <SettingsButton />
      </div>
    </div>
  );
}
