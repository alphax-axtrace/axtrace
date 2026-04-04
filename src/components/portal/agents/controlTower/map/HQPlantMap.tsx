"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/map/HQPlantMap.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - FIX: reduce map height for single-monitor executive demo
   - KEEP: hover sync and tooltip behavior
   - KEEP: geography-first layout
   - KEEP: no any
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import {
  translateIssueText,
  translatePlantName,
  translateStatus,
} from "../helpers";
import type { PlantVm, ViewMode } from "./types";

type HQPlantMapProps = {
  plants: PlantVm[];
  viewMode: ViewMode;
  activePlantName: string | null;
  onPlantHover: (plantName: string | null) => void;
  onPlantLeave: () => void;
};

type LabelMode = "card" | "mini" | "nameOnly" | "dotOnly";

type PlantPresentation = {
  mode: LabelMode;
  dx: number;
  dy: number;
  width?: number;
  align?: "left" | "center";
};

export default function HQPlantMap({
  plants,
  viewMode,
  activePlantName,
  onPlantHover,
  onPlantLeave,
}: HQPlantMapProps) {
  const { t } = useI18n();
  const [viewportWidth, setViewportWidth] = useState<number>(1280);

  useEffect(() => {
    const updateViewport = () => {
      setViewportWidth(window.innerWidth);
    };

    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const showTooltip = !isMobile;

  const johor = useMemo(
    () => plants.find((plant) => plant.name === "Johor") ?? null,
    [plants]
  );

  const haiPhong = useMemo(
    () => plants.find((plant) => plant.name === "Hai Phong") ?? null,
    [plants]
  );

  return (
    <div className="relative overflow-hidden rounded-[16px] border border-[#dbe5f1]">
      <div className="relative h-[260px] bg-[linear-gradient(180deg,#eef5fb_0%,#edf3f9_100%)] sm:h-[285px] lg:h-[300px] xl:h-[320px] 2xl:h-[340px]">
        <div className="absolute inset-0 z-0">
          <MapBackdrop />
        </div>

        <div className="absolute left-[16px] top-[12px] z-[1] text-[10px] tracking-[0.08em] text-[#526277] sm:text-[11px]">
          {t("controlTower.china")}
        </div>

        <div className="absolute right-[12%] top-[66%] z-[1] hidden text-center text-[9px] leading-[1.15] tracking-[0.05em] text-[#526277] sm:block xl:text-[10px]">
          {t("controlTower.southeastAsia")}
        </div>

        <div className="absolute inset-0 z-[2]">
          {plants.map((plant) => (
            <PlantNode
              key={plant.name}
              plant={plant}
              mode={viewMode}
              isMobile={isMobile}
              isTablet={isTablet}
              isActive={activePlantName === plant.name}
              showTooltip={showTooltip}
              onPlantHover={onPlantHover}
              onPlantLeave={onPlantLeave}
              t={t}
            />
          ))}

          {johor ? (
            <FocusRing
              plant={johor}
              variant="primary"
              isActive={activePlantName === johor.name}
            />
          ) : null}

          {haiPhong ? (
            <FocusRing
              plant={haiPhong}
              variant="secondary"
              isActive={activePlantName === haiPhong.name}
            />
          ) : null}
        </div>

        <div className="absolute inset-x-0 bottom-0 z-[3] border-t border-[#dbe5f1] bg-white/92 px-3 py-1.5 backdrop-blur-sm">
          <div className="flex flex-col gap-1 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3 text-[10px] sm:text-[11px] md:text-[12px]">
              <LegendDot color="#22c55e" label={t("controlTower.stable")} />
              <LegendDot color="#f4b731" label={t("controlTower.watch")} />
              <LegendDot color="#ef4444" label={t("controlTower.attention")} />
            </div>
            <div className="text-[10px] font-medium text-[#334155] sm:text-[11px]">
              {t("controlTower.plantsRequireAttentionSummary")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PlantNode({
  plant,
  mode,
  isMobile,
  isTablet,
  isActive,
  showTooltip,
  onPlantHover,
  onPlantLeave,
  t,
}: {
  plant: PlantVm;
  mode: ViewMode;
  isMobile: boolean;
  isTablet: boolean;
  isActive: boolean;
  showTooltip: boolean;
  onPlantHover: (plantName: string | null) => void;
  onPlantLeave: () => void;
  t: (key: string) => string;
}) {
  const isAttention = plant.status === "attention";
  const isSoftened = mode === "attention" && !isAttention;
  const presentation = getPlantPresentation(plant.name, isMobile, isTablet);

  const dotSize =
    plant.name === "Johor" ? 12 : plant.name === "Hai Phong" ? 10 : 7;

  const dotColor =
    plant.status === "stable"
      ? "#22c55e"
      : plant.status === "watch"
      ? "#f4b731"
      : "#ef4444";

  const labelTone =
    plant.status === "stable"
      ? "text-[#166534]"
      : plant.status === "watch"
      ? "text-[#8a5a00]"
      : "text-[#991b1b]";

  const borderTone =
    plant.status === "stable"
      ? "border-[#d9f2e3]"
      : plant.status === "watch"
      ? "border-[#f3ddb0]"
      : "border-[#f6caca]";

  const alignClass =
    presentation.align === "center" ? "items-center text-center" : "items-start";

  return (
    <div
      className="absolute"
      style={{
        left: `${plant.x}%`,
        top: `${plant.y}%`,
        transform: "translate(-50%, -50%)",
        opacity: isSoftened ? 0.42 : 1,
        zIndex: isActive ? 20 : 10,
      }}
      onMouseEnter={() => onPlantHover(plant.name)}
      onMouseLeave={onPlantLeave}
    >
      <div
        className="absolute rounded-full transition-all animate-[pulse_2s_infinite]"
        style={{
          width: dotSize,
          height: dotSize,
          background: dotColor,
          border: "2px solid rgba(255,255,255,0.96)",
          boxShadow: isActive
            ? "0 0 0 5px rgba(37,99,235,0.14)"
            : plant.name === "Johor"
            ? "0 0 10px rgba(239,68,68,0.16)"
            : plant.name === "Hai Phong"
            ? "0 0 8px rgba(239,68,68,0.10)"
            : "none",
          transform: isActive ? "scale(1.06)" : "scale(1)",
        }}
      />

      {presentation.mode === "dotOnly" ? null : (
        <div
          className="absolute"
          style={{
            left: presentation.dx,
            top: presentation.dy,
            width: presentation.width,
            transform:
              presentation.align === "center" ? "translateX(-50%)" : undefined,
          }}
        >
          {presentation.mode === "card" ? (
            <div
              className={`flex flex-col rounded-[16px] border bg-white/94 px-2.5 py-1.5 shadow-[0_8px_18px_rgba(15,23,42,0.08)] backdrop-blur-sm transition-all ${borderTone} ${alignClass} ${
                isActive ? "ring-2 ring-[#93c5fd]" : ""
              }`}
            >
              <div
                className={`text-[11px] font-semibold leading-none sm:text-[12px] ${labelTone}`}
              >
                {translatePlantName(plant.name, t)}
              </div>
              <div
                className={`mt-1 text-[11px] font-semibold leading-none sm:text-[12px] ${labelTone}`}
              >
                {plant.oee.toFixed(1)}%
              </div>
            </div>
          ) : presentation.mode === "mini" ? (
            <div
              className={`flex flex-col rounded-[12px] border bg-white/92 px-2 py-1 shadow-[0_8px_16px_rgba(15,23,42,0.06)] backdrop-blur-sm transition-all ${borderTone} ${alignClass} ${
                isActive ? "ring-2 ring-[#93c5fd]" : ""
              }`}
            >
              <div
                className={`text-[10px] font-semibold leading-none sm:text-[11px] ${labelTone}`}
              >
                {translatePlantName(plant.name, t)}
              </div>
              <div
                className={`mt-1 text-[10px] font-semibold leading-none sm:text-[11px] ${labelTone}`}
              >
                {plant.oee.toFixed(1)}%
              </div>
            </div>
          ) : (
            <div className="pointer-events-none">
              <div
                className={`text-[9px] font-semibold leading-none sm:text-[10px] md:text-[11px] ${
                  isActive ? "text-[#1d4ed8]" : labelTone
                }`}
              >
                {translatePlantName(plant.name, t)}
              </div>
            </div>
          )}
        </div>
      )}

      {isActive && showTooltip ? (
        <div className="absolute left-[18px] top-[-72px] z-30 w-[160px] rounded-[12px] border border-[#dbe5f1] bg-white/96 px-2.5 py-2 shadow-[0_12px_24px_rgba(15,23,42,0.14)] backdrop-blur-sm">
          <div className="text-[11px] font-semibold text-[#0f172a]">
            {translatePlantName(plant.name, t)}
          </div>
          <div className="mt-1 text-[10px] font-medium text-[#334155]">
            OEE {plant.oee.toFixed(1)}%
          </div>
          <div className="mt-1 text-[10px] text-[#475569]">
            {translateStatus(plant.status, t)}
          </div>
          {plant.issue ? (
            <div className="mt-1 text-[10px] leading-[1.3] text-[#64748b]">
              {translateIssueText(plant.issue, t)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function FocusRing({
  plant,
  variant,
  isActive,
}: {
  plant: PlantVm;
  variant: "primary" | "secondary";
  isActive: boolean;
}) {
  const outerSize = variant === "primary" ? 62 : 46;
  const innerSize = variant === "primary" ? 36 : 26;

  return (
    <>
      <div
        className="absolute rounded-full transition-all"
        style={{
          left: `${plant.x}%`,
          top: `${plant.y}%`,
          width: outerSize,
          height: outerSize,
          transform: "translate(-50%, -50%)",
          border:
            variant === "primary"
              ? "7px solid rgba(239,68,68,0.10)"
              : "5px solid rgba(239,68,68,0.08)",
          boxShadow: isActive ? "0 0 0 6px rgba(37,99,235,0.10)" : "none",
        }}
      />
      <div
        className="absolute rounded-full transition-all"
        style={{
          left: `${plant.x}%`,
          top: `${plant.y}%`,
          width: innerSize,
          height: innerSize,
          transform: "translate(-50%, -50%)",
          border:
            variant === "primary"
              ? "4px solid rgba(239,68,68,0.24)"
              : "3px solid rgba(239,68,68,0.16)",
        }}
      />
    </>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] text-[#334155] sm:text-[11px] md:text-[12px]">
      <span
        className="inline-flex h-3 w-3 rounded-full border border-white/70"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </div>
  );
}

function MapBackdrop() {
  return (
    <svg
      viewBox="0 0 1200 700"
      className="h-full w-full"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ct-ocean-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#edf4fb" />
          <stop offset="100%" stopColor="#e8eff7" />
        </linearGradient>
        <linearGradient id="ct-land-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6f8fb" />
          <stop offset="100%" stopColor="#e5eaf1" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="1200" height="700" fill="url(#ct-ocean-fill)" />

      <path
        d="M0 190
           C120 174 228 182 324 170
           C428 158 532 164 626 180
           C712 194 796 186 874 194
           C950 202 1038 238 1124 278
           C1160 294 1188 302 1200 306
           L1200 700
           L0 700
           Z"
        fill="url(#ct-land-fill)"
      />

      <path
        d="M350 430
           C392 408 438 406 476 420
           C514 434 546 458 566 494
           C582 522 592 552 604 590
           L520 620
           C506 582 492 550 474 522
           C450 486 418 466 378 460
           C360 458 350 446 350 430
           Z"
        fill="rgba(229,234,241,0.88)"
      />

      <path
        d="M0 194
           C120 176 228 184 324 172
           C428 160 532 166 626 182
           C712 196 796 188 874 196
           C950 204 1038 240 1124 280
           C1160 296 1188 304 1200 308"
        fill="none"
        stroke="rgba(148,163,184,0.18)"
        strokeWidth="2"
      />
    </svg>
  );
}

function getPlantPresentation(
  plantName: string,
  isMobile: boolean,
  isTablet: boolean
): PlantPresentation {
  if (isMobile) {
    switch (plantName) {
      case "Johor":
        return { mode: "card", dx: 16, dy: -8, width: 86, align: "left" };
      case "Hai Phong":
        return { mode: "card", dx: 16, dy: -14, width: 90, align: "left" };
      default:
        return { mode: "dotOnly", dx: 0, dy: 0 };
    }
  }

  if (isTablet) {
    switch (plantName) {
      case "Johor":
        return { mode: "card", dx: 16, dy: -6, width: 96, align: "left" };
      case "Hai Phong":
        return { mode: "card", dx: 18, dy: -12, width: 100, align: "left" };
      case "Chonburi":
        return { mode: "nameOnly", dx: -10, dy: 18, width: 72, align: "center" };
      case "Ningbo":
        return { mode: "nameOnly", dx: 12, dy: -22, width: 54, align: "left" };
      case "Wuxi":
        return { mode: "nameOnly", dx: 12, dy: 8, width: 42, align: "left" };
      case "Hefei":
        return { mode: "nameOnly", dx: 14, dy: -6, width: 48, align: "left" };
      case "Chongqing":
        return { mode: "nameOnly", dx: -56, dy: -10, width: 70, align: "left" };
      default:
        return { mode: "dotOnly", dx: 0, dy: 0 };
    }
  }

  switch (plantName) {
    case "Johor":
      return { mode: "card", dx: 16, dy: -2, width: 104, align: "left" };
    case "Hai Phong":
      return { mode: "card", dx: 18, dy: -10, width: 108, align: "left" };
    case "Chonburi":
      return { mode: "nameOnly", dx: -8, dy: 18, width: 78, align: "center" };
    case "Ningbo":
      return { mode: "nameOnly", dx: 12, dy: -26, width: 56, align: "left" };
    case "Wuxi":
      return { mode: "nameOnly", dx: 12, dy: 8, width: 44, align: "left" };
    case "Hefei":
      return { mode: "nameOnly", dx: 14, dy: -8, width: 50, align: "left" };
    case "Chongqing":
      return { mode: "nameOnly", dx: -60, dy: -10, width: 74, align: "left" };
    default:
      return { mode: "dotOnly", dx: 0, dy: 0 };
  }
}