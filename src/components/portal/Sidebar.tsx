"use client";

import Image from "next/image";
import { useMemo } from "react";
import {
  Bot,
  BriefcaseBusiness,
  BadgeDollarSign,
  Sparkles,
  Search,
  PlusSquare,
} from "lucide-react";

import { APPS, type AppKey } from "./apps";
import SettingsButton from "./settings/SettingsButton";

type Props = {
  selectedKey: AppKey;
  onSelect: (nextKey: AppKey) => void;
  collapsed?: boolean;
};

function cx(...xs: Array<string | false | undefined | null>) {
  return xs.filter(Boolean).join(" ");
}

function iconFor(key: AppKey) {
  switch (key) {
    case "tracey":
      return Bot;
    case "hr":
      return BriefcaseBusiness;
    case "finance_flow":
      return BadgeDollarSign;
    case "seo_flow":
      return Sparkles;
    default:
      return Bot;
  }
}

export default function Sidebar({ selectedKey, onSelect, collapsed }: Props) {
  const apps = useMemo(() => APPS, []);
  const isCollapsed = Boolean(collapsed);

  return (
    <aside className="h-full w-full flex flex-col bg-[var(--ax-panel)] text-[var(--ax-text)]">
      {/* ===== Top brand ===== */}
      <div
        className={cx(
          "shrink-0 border-b",
          isCollapsed ? "px-2 py-3" : "px-4 py-3"
        )}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div className={cx("flex items-center gap-2", isCollapsed && "justify-center")}>
          <div className="relative h-8 w-8 shrink-0">
            <Image
              src="/axtrace-logo-white.svg"
              alt="AxTrace"
              fill
              className="object-contain ax-logo-light"
              priority
            />
            <Image
              src="/axtrace-logo-black.svg"
              alt="AxTrace"
              fill
              className="object-contain ax-logo-dark"
              priority
            />
          </div>

          {!isCollapsed && (
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-tight truncate">
                AxTrace
              </div>
              <div className="text-[11px] ax-muted truncate">Apps</div>
            </div>
          )}
        </div>
      </div>

      {/* ===== Optional GPT-like actions (icon rail only) ===== */}
      {isCollapsed ? (
        <div className="shrink-0 px-2 pt-2">
          <button
            type="button"
            className="w-full h-10 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
            aria-label="New chat"
            title="New chat"
          >
            <PlusSquare size={18} className="opacity-80" />
          </button>

          <button
            type="button"
            className="w-full h-10 rounded-xl flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/5"
            aria-label="Search"
            title="Search"
          >
            <Search size={18} className="opacity-80" />
          </button>
        </div>
      ) : null}

      {/* ===== Apps list ===== */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className={cx("py-2", isCollapsed ? "px-2" : "px-3")}>
          {apps.map((app) => {
            const Icon = iconFor(app.key);
            const active = app.key === selectedKey;

            return (
              <button
                key={app.key}
                type="button"
                onClick={() => onSelect(app.key)}
                className={cx(
                  "w-full rounded-xl transition-colors",
                  isCollapsed
                    ? "h-10 flex items-center justify-center"
                    : "px-3 py-2 flex items-center gap-3",
                  active
                    ? "bg-black/5 dark:bg-white/10"
                    : "hover:bg-black/5 dark:hover:bg-white/5"
                )}
                title={isCollapsed ? app.name : undefined}
              >
                <Icon size={18} className={cx(active ? "opacity-100" : "opacity-80")} />
                {!isCollapsed && (
                  <div className="min-w-0 text-left">
                    <div className="text-sm font-medium truncate">{app.name}</div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* ===== Bottom pinned settings ===== */}
      <div
        className={cx("shrink-0 border-t", isCollapsed ? "p-2" : "p-3")}
        style={{ borderColor: "var(--ax-border-active)" }}
      >
        <div className={cx("flex items-center", isCollapsed ? "justify-center" : "justify-between")}>
          <SettingsButton collapsed={isCollapsed} />
          {!isCollapsed && <div className="text-[11px] ax-muted">MVP</div>}
        </div>
      </div>
    </aside>
  );
}
