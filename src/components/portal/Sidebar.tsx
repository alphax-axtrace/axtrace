"use client";

import Image from "next/image";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { APPS, type AppKey } from "./apps";
import SettingsButton from "./settings/SettingsButton";

export default function Sidebar({
  selectedKey,
  onSelect,
  collapsed = false,
  onToggleCollapsed,
  onAfterSelect, // ✅ NEW (optional)
}: {
  selectedKey: AppKey;
  onSelect: (nextKey: AppKey) => void;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
  onAfterSelect?: () => void; // ✅ NEW
}) {
  const handleSelect = (nextKey: AppKey) => {
    onSelect(nextKey);
    onAfterSelect?.(); // ✅ close drawer if provided
  };

  return (
    <div className="h-full p-3 flex flex-col" style={{ color: "var(--ax-text)" }}>
      {/* Top: brand + collapse */}
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => handleSelect(selectedKey)}
          className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-[var(--ax-panel-2)]"
          title="AxTrace"
          aria-label="AxTrace"
        >
          <Image
            src="/axtrace-logo-white.svg"
            alt="AxTrace Logo"
            width={22}
            height={22}
            className="ax-logo-light"
            priority
          />
          <Image
            src="/axtrace-logo-black.svg"
            alt="AxTrace Logo"
            width={22}
            height={22}
            className="ax-logo-dark"
            priority
          />

          {!collapsed ? <span className="text-sm font-semibold">AxTrace</span> : null}
        </button>

        {onToggleCollapsed ? (
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-[var(--ax-panel-2)] transition"
            style={{ borderColor: "var(--ax-border-active)" }}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand" : "Collapse"}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} style={{ color: "var(--ax-muted)" }} />
            ) : (
              <PanelLeftClose size={18} style={{ color: "var(--ax-muted)" }} />
            )}
          </button>
        ) : null}
      </div>

      {/* Main content */}
      {/* ✅ CHANGE: overflow-hidden -> overflow-y-auto */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {!collapsed ? (
          <>
            <div className="mb-2 text-xs font-semibold text-muted-foreground">Apps</div>

            <div className="space-y-1">
              {APPS.map((a) => {
                const active = a.key === selectedKey;

                return (
                  <button
                    key={a.key}
                    onClick={() => handleSelect(a.key)} // ✅ use handleSelect
                    className={[
                      "group relative w-full rounded-md px-3 py-2 text-left text-sm",
                      "transition-colors duration-150 cursor-pointer",
                      active ? "font-semibold" : "",
                      active ? "bg-[var(--ax-panel-2)]" : "hover:bg-[var(--ax-panel-2)]/60",
                    ].join(" ")}
                    type="button"
                  >
                    {active ? (
                      <span className="absolute left-0 top-0 h-full w-[3px] rounded-r bg-[var(--ax-accent)]" />
                    ) : null}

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
          </>
        ) : (
          <div className="mt-1 flex flex-col items-center gap-2">
            {APPS.map((a) => {
              const active = a.key === selectedKey;
              const letter = (a.name?.[0] ?? "A").toUpperCase();

              return (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => handleSelect(a.key)} // ✅ use handleSelect
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border hover:bg-[var(--ax-panel-2)]"
                  style={{
                    borderColor: "var(--ax-border-active)",
                    background: active ? "var(--ax-panel-2)" : "transparent",
                  }}
                  aria-label={a.name}
                  title={a.name}
                >
                  {active ? (
                    <span
                      className="absolute left-0 top-0 h-full w-[3px] rounded-r"
                      style={{ background: "var(--ax-accent)" }}
                    />
                  ) : null}
                  <span className="text-sm font-semibold" style={{ color: "var(--ax-text)" }}>
                    {letter}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom settings */}
      <div className="mt-4 pt-3 border-t border-[var(--ax-border-active)]">
        <div className={collapsed ? "flex justify-center" : ""}>
          <SettingsButton />
        </div>
      </div>
    </div>
  );
}
