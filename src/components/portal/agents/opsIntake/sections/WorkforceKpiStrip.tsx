// /* ======================================================================
//    WorkforceKpiStrip.tsx

//    CHANGELOG
//    ----------------------------------------------------------------------
//    2026-04-18
//    - REFINE: compress KPI strip into tighter desktop control bar
//    - REFINE: reduce card height, padding, icon size, and value size
//    - REMOVE: desktop hint text to save vertical space
//    - REFINE: separate active filter highlight from warning tint
//    - KEEP: clickable KPI filter behavior for discipline / attention / watch
//    - KEEP: existing overview contract unchanged

//    2026-04-17
//    - REFINE: compress mobile KPI cards for faster above-the-fold scanning
//    - REFINE: reduce card height, icon size, and hint spacing on small screens
//    - REFINE: keep desktop single-row KPI strip with better density
//    - KEEP: existing i18n keys, danger tone behavior, and data contract unchanged

//    2026-04-17
//    - REFINE: improve KPI hierarchy for mobile and desktop readability
//    - REFINE: tighten card height, spacing, and icon treatment
//    - REFINE: improve value prominence without increasing visual noise
//    - KEEP: existing i18n keys, danger tone behavior, and data contract unchanged

//    2026-04-16
//    - REFINE: make KPI strip responsive for mobile / tablet / desktop
//    - REFINE: reduce card height and vertical spacing while keeping detail hints
//    - REFINE: improve number readability and card density for above-the-fold fit
//    - KEEP: existing i18n keys, danger tone behavior, and data contract unchanged
//    ====================================================================== */

// "use client";

// import type { ReactNode } from "react";
// import type { WorkforceOverview } from "@/lib/scheduler_v2/types";
// import { useI18n } from "@/i18n/LanguageProvider";
// import {
//   Users,
//   Clock,
//   CalendarDays,
//   BarChart3,
//   AlertTriangle,
// } from "lucide-react";

// type KpiFilter = "all" | "discipline" | "attention" | "watch";

// export default function WorkforceKpiStrip({
//   overview,
//   activeFilter = "all",
//   onDisciplineClick,
//   onAttentionClick,
//   onWatchClick,
// }: {
//   overview: WorkforceOverview;
//   activeFilter?: KpiFilter;
//   onDisciplineClick?: () => void;
//   onAttentionClick?: () => void;
//   onWatchClick?: () => void;
// }) {
//   const { t } = useI18n();

//   const attentionCount = overview.workers.filter(
//     (worker) => worker.operationalScore < 60
//   ).length;

//   const watchCount = overview.workers.filter(
//     (worker) =>
//       worker.operationalScore >= 60 && worker.operationalScore < 75
//   ).length;

//   return (
//     <>
//       {/* MOBILE */}
//       <div className="space-y-2 lg:hidden">
//         <div className="grid grid-cols-2 gap-2">
//           <KpiCard
//             icon={<Users size={10} />}
//             label={t("workforceInsight.kpi.workers")}
//             value={overview.totalWorkers}
//           />

//           <KpiCard
//             icon={<Clock size={10} />}
//             label={t("workforceInsight.kpi.hours")}
//             value={overview.totalHours.toFixed(1)}
//             suffix="h"
//           />
//         </div>

//         <div className="grid grid-cols-5 gap-1.5">
//           <InlineStat
//             label={t("workforceInsight.kpi.shifts")}
//             value={overview.totalShifts}
//           />

//           <InlineStat
//             label={t("workforceInsight.kpi.avgHours")}
//             value={`${overview.avgHoursPerShift.toFixed(2)}h`}
//           />

//           <InlineStat
//             label={t("workforceInsight.kpi.discipline")}
//             value={overview.disciplineEvents}
//             danger={overview.disciplineEvents > 0}
//             onClick={onDisciplineClick}
//             isActive={activeFilter === "discipline"}
//           />

//           <InlineStat
//             label={t("workforceInsight.kpi.attention")}
//             value={attentionCount}
//             danger={attentionCount > 0}
//             onClick={onAttentionClick}
//             isActive={activeFilter === "attention"}
//           />

//           <InlineStat
//             label={t("workforceInsight.kpi.watch")}
//             value={watchCount}
//             danger={watchCount > 0}
//             onClick={onWatchClick}
//             isActive={activeFilter === "watch"}
//           />
//         </div>
//       </div>

//       {/* DESKTOP */}
//       <div className="hidden lg:grid lg:grid-cols-7 lg:gap-2">
//         <KpiCard
//           icon={<Users size={10} />}
//           label={t("workforceInsight.kpi.workers")}
//           value={overview.totalWorkers}
//         />

//         <KpiCard
//           icon={<Clock size={10} />}
//           label={t("workforceInsight.kpi.hours")}
//           value={overview.totalHours.toFixed(1)}
//           suffix="h"
//         />

//         <KpiCard
//           icon={<CalendarDays size={10} />}
//           label={t("workforceInsight.kpi.shifts")}
//           value={overview.totalShifts}
//         />

//         <KpiCard
//           icon={<BarChart3 size={10} />}
//           label={t("workforceInsight.kpi.avgHours")}
//           value={overview.avgHoursPerShift.toFixed(2)}
//           suffix="h"
//         />

//         <KpiCard
//           icon={<AlertTriangle size={10} />}
//           label={t("workforceInsight.kpi.discipline")}
//           value={overview.disciplineEvents}
//           tone={overview.disciplineEvents > 0 ? "danger" : "neutral"}
//           onClick={onDisciplineClick}
//           isInteractive={overview.disciplineEvents > 0}
//           isActive={activeFilter === "discipline"}
//         />

//         <KpiCard
//           icon={<AlertTriangle size={10} />}
//           label={t("workforceInsight.kpi.attention")}
//           value={attentionCount}
//           tone={attentionCount > 0 ? "danger" : "neutral"}
//           onClick={onAttentionClick}
//           isInteractive={attentionCount > 0}
//           isActive={activeFilter === "attention"}
//         />

//         <KpiCard
//           icon={<AlertTriangle size={10} />}
//           label={t("workforceInsight.kpi.watch")}
//           value={watchCount}
//           tone={watchCount > 0 ? "danger" : "neutral"}
//           onClick={onWatchClick}
//           isInteractive={watchCount > 0}
//           isActive={activeFilter === "watch"}
//         />
//       </div>
//     </>
//   );
// }

// type KpiCardProps = {
//   icon: ReactNode;
//   label: string;
//   value: number | string;
//   suffix?: string;
//   tone?: "neutral" | "danger";
//   onClick?: () => void;
//   isInteractive?: boolean;
//   isActive?: boolean;
// };

// function InlineStat({
//   label,
//   value,
//   danger = false,
//   onClick,
//   isActive = false,
// }: {
//   label: string;
//   value: number | string;
//   danger?: boolean;
//   onClick?: () => void;
//   isActive?: boolean;
// }) {
//   const clickable = typeof onClick === "function";

//   return (
//     <button
//       type="button"
//       onClick={onClick}
//       disabled={!clickable}
//       className={[
//         "flex min-w-0 flex-col items-center justify-center rounded-lg border px-1.5 py-2 text-center transition",
//         isActive
//           ? "border-slate-300 bg-slate-100 ring-1 ring-slate-300"
//           : danger
//           ? "border-rose-200 bg-rose-50/70"
//           : "border-slate-200 bg-white",
//         clickable ? "cursor-pointer hover:shadow-sm" : "cursor-default",
//       ].join(" ")}
//     >
//       <div
//         className={[
//           "text-[13px] font-semibold leading-none",
//           isActive
//             ? "text-slate-900"
//             : danger
//             ? "text-rose-600"
//             : "text-slate-900",
//         ].join(" ")}
//       >
//         {value}
//       </div>

//       <div
//         className={[
//           "mt-1 line-clamp-2 text-[9px] leading-3",
//           isActive
//             ? "text-slate-700"
//             : danger
//             ? "text-rose-600"
//             : "text-slate-500",
//         ].join(" ")}
//       >
//         {label}
//       </div>
//     </button>
//   );
// }

// function KpiCard({
//   icon,
//   label,
//   value,
//   suffix,
//   tone = "neutral",
//   onClick,
//   isInteractive = false,
//   isActive = false,
// }: KpiCardProps) {
//   const isDanger = tone === "danger";

//   const cardClass = isActive
//     ? "border-slate-300 bg-slate-100 ring-1 ring-slate-300"
//     : isDanger
//     ? "border-rose-200 bg-rose-50/70"
//     : "border-slate-200 bg-white";

//   const iconWrapClass = isActive
//     ? "bg-slate-200 text-slate-700"
//     : isDanger
//     ? "bg-rose-100 text-rose-600"
//     : "bg-slate-100 text-slate-600";

//   const valueClass = isActive
//     ? "text-slate-900"
//     : isDanger
//     ? "text-rose-600"
//     : "text-slate-900";

//   const labelClass = isActive
//     ? "text-slate-700"
//     : isDanger
//     ? "text-rose-600"
//     : "text-slate-600";

//   return (
//     <button
//       type="button"
//       onClick={onClick}
//       disabled={!isInteractive}
//       className={[
//         "w-full rounded-xl border px-2 py-2 shadow-sm transition",
//         "min-h-[60px]",
//         isInteractive
//           ? "cursor-pointer hover:-translate-y-[1px] hover:shadow-md"
//           : "cursor-default",
//         cardClass,
//       ].join(" ")}
//     >
//       <div className="flex items-start justify-between gap-2">
//         <div
//           className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md ${iconWrapClass}`}
//         >
//           {icon}
//         </div>

//         {isActive ? (
//           <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-700" />
//         ) : isDanger ? (
//           <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
//         ) : null}
//       </div>

//       <div className="mt-1.5 flex items-end gap-1">
//         <div className={`text-[18px] font-semibold leading-none ${valueClass}`}>
//           {value}
//         </div>

//         {suffix ? (
//           <div className="pb-0.5 text-[10px] font-medium leading-none text-slate-400">
//             {suffix}
//           </div>
//         ) : null}
//       </div>

//       <div
//         className={`mt-1 text-left text-[11px] font-medium leading-4 ${labelClass}`}
//       >
//         {label}
//       </div>
//     </button>
//   );
// }