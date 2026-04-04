"use client";

/* ======================================================================
   src/components/portal/agents/controlTower/helpers.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ADD: shared Control Tower UI helpers for translation and display
   - ADD: reusable trend renderer (aligned with status color)
   - ADD: centralized status color system
   - ADD: reusable insight text renderer
   - FIX: remove neutral grey trend → always aligned to business signal
   - IMPROVE: stronger visual hierarchy for CEO readability
   - KEEP: strict typing
   - KEEP: no any
   ====================================================================== */

import type { ReactNode } from "react";
import type { TrendDirection } from "./map/types";

/* ================= STATUS COLORS ================= */

export function getStatusColor(status: string): string {
  const normalized = status.trim().toLowerCase();

  if (normalized === "stable") return "text-[#16a34a]";
  if (normalized === "watch") return "text-[#ca8a04]";
  if (normalized === "attention") return "text-[#dc2626]";

  return "text-[#475569]";
}

/* ================= TREND ================= */

export function renderTrend(
  trend: TrendDirection,
  status: string
): ReactNode {
  const color = getStatusColor(status);

  const symbol =
    trend === "up"
      ? "↗"
      : trend === "down"
      ? "↘"
      : "→";

  return (
    <span className={`text-[14px] font-semibold ${color}`}>
      {symbol}
    </span>
  );
}

/* ================= STATUS ================= */

export function statusTextClass(status: string): string {
  const color = getStatusColor(status);
  return `font-medium ${color}`;
}

export function translateStatus(
  status: string,
  t: (key: string) => string
): string {
  const normalized = status.trim().toLowerCase();

  if (normalized === "stable") return t("controlTower.stable");
  if (normalized === "watch") return t("controlTower.watch");
  if (normalized === "attention") return t("controlTower.attention");

  return status;
}

/* ================= ISSUE ================= */

export function translateIssueText(
  text: string,
  t: (key: string) => string
): string {
  if (
    text === "Testing bottleneck" ||
    text === "Testing bottleneck limiting output"
  ) {
    return t("controlTower.issueTestingBottleneck");
  }

  if (text === "High downtime") {
    return t("controlTower.issueHighDowntime");
  }

  return text;
}

/* ================= INSIGHT ================= */

export function translateInsightText(
  text: string,
  t: (key: string) => string
): string {
  if (text.includes("Johor: Primary constraint")) {
    return t("controlTower.insightJohor");
  }

  if (text.includes("Hefei: Operational stability")) {
    return t("controlTower.insightHefei");
  }

  if (text.includes("Ningbo: Sustained high performance")) {
    return t("controlTower.insightNingbo");
  }

  return text;
}

export function renderInsightText(text: string): ReactNode {
  const firstColon = text.indexOf(":");

  if (firstColon <= 0) {
    return <span>{text}</span>;
  }

  const lead = text.slice(0, firstColon + 1);
  const rest = text.slice(firstColon + 1).trim();

  return (
    <>
      <span className="font-semibold">{lead}</span>{" "}
      <span className="text-[#334155]">{rest}</span>
    </>
  );
}

/* ================= PLANT ================= */

export function translatePlantName(
  name: string,
  t: (key: string) => string
): string {
  switch (name) {
    case "Ningbo":
      return t("controlTower.plantNingbo");
    case "Wuxi":
      return t("controlTower.plantWuxi");
    case "Hefei":
      return t("controlTower.plantHefei");
    case "Chongqing":
      return t("controlTower.plantChongqing");
    case "Chonburi":
      return t("controlTower.plantChonburi");
    case "Johor":
      return t("controlTower.plantJohor");
    case "Hai Phong":
      return t("controlTower.plantHaiPhong");
    default:
      return name;
  }
}