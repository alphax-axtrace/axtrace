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
    <div className="h-full p-4">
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
    active
      ? "bg-gray-200 font-semibold"
      : "hover:bg-gray-100",
  ].join(" ")}
>
  {/* Active left indicator */}
  {active && (
    <span className="absolute left-0 top-0 h-full w-[3px] rounded-r bg-black" />
  )}

  <span className="relative z-10">{a.name}</span>
</button>

          );
        })}
      </div>

      <div className="mt-6 mb-2 text-xs font-semibold text-muted-foreground">
        Conversations (MVP)
      </div>
      <div className="rounded-md border p-3 text-xs text-muted-foreground">
        MVP: 1 thread per app. Add multi-chat list later.
      </div>
    </div>
  );
}
