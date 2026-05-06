// "use client";

// import { useMemo } from "react";
// import { X } from "lucide-react";
// import { useI18n } from "@/i18n/LanguageProvider";
// import type { WorkerDetail } from "@/lib/scheduler_v2/types";

// type TFunction = (key: string, vars?: Record<string, string | number>) => string;

// type WorkforceScoreDrawerProps = {
//   detail: WorkerDetail;
//   onClose: () => void;
// };

// type DrawerContentProps = {
//   detail: WorkerDetail;
//   totalHours: number;
//   totalShifts: number;
//   statusTone: string;
//   statusLabel: string;
//   starCount: number;
//   t: TFunction;
// };

// function getStatusTone(score: number): string {
//   if (score >= 75) return "border-emerald-200 bg-emerald-50 text-emerald-700";
//   if (score >= 60) return "border-amber-200 bg-amber-50 text-amber-700";
//   return "border-rose-200 bg-rose-50 text-rose-700";
// }

// function getStatusLabel(score: number, t: TFunction): string {
//   if (score >= 75) return t("workforceInsight.drawer.statusStable");
//   if (score >= 60) return t("workforceInsight.drawer.statusWatch");
//   return t("workforceInsight.drawer.statusAttention");
// }

// function getShiftStatusTone(status: string): string {
//   const normalized = status.toLowerCase();

//   if (normalized === "assigned") {
//     return "border-emerald-200 bg-emerald-50 text-emerald-700";
//   }

//   if (normalized === "discipline_issue") {
//     return "border-rose-200 bg-rose-50 text-rose-700";
//   }

//   if (normalized === "off") {
//     return "border-slate-200 bg-slate-50 text-slate-700";
//   }

//   return "border-gray-200 bg-gray-50 text-gray-700";
// }

// function getStarCount(score: number): number {
//   return Math.max(1, Math.min(5, Math.round(score / 20)));
// }

// function formatHours(value: number): number {
//   return Number(value.toFixed(1));
// }

// export default function WorkforceScoreDrawer({
//   detail,
//   onClose,
// }: WorkforceScoreDrawerProps) {
//   const { t } = useI18n();

//   const totalHours = useMemo(
//     () => detail.shifts.reduce((sum, shift) => sum + shift.durationHours, 0),
//     [detail.shifts]
//   );

//   const totalShifts = detail.shifts.length;
//   const statusTone = getStatusTone(detail.operationalScore);
//   const statusLabel = getStatusLabel(detail.operationalScore, t);
//   const starCount = getStarCount(detail.operationalScore);

//   const contentProps: DrawerContentProps = {
//     detail,
//     totalHours,
//     totalShifts,
//     statusTone,
//     statusLabel,
//     starCount,
//     t,
//   };

//   return (
//     <>
//       <DesktopDrawer onClose={onClose}>
//         <DrawerContent {...contentProps} />
//       </DesktopDrawer>

//       <MobileSheet onClose={onClose} title={t("workforceInsight.drawer.workerDetail")}>
//         <DrawerContent {...contentProps} compact />
//       </MobileSheet>
//     </>
//   );
// }

// function DesktopDrawer({
//   children,
//   onClose,
// }: {
//   children: React.ReactNode;
//   onClose: () => void;
// }) {
//   return (
//     <div
//       className="fixed inset-0 z-50 hidden justify-end overflow-hidden bg-black/20 backdrop-blur-[1px] sm:flex"
//       onClick={onClose}
//     >
//       <aside
//         className="relative h-full w-[460px] overflow-y-auto border-l bg-gradient-to-b from-white to-slate-50 p-6 shadow-2xl"
//         onClick={(event) => event.stopPropagation()}
//         role="dialog"
//         aria-modal="true"
//       >
// <button
//   type="button"
//   onClick={onClose}
//   className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-400 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700"
//   aria-label="Close worker detail"
// >
//   <X size={15} />
// </button>

// <div className="pr-7">{children}</div>
//       </aside>
//     </div>
//   );
// }

// function MobileSheet({
//   children,
//   onClose,
//   title,
// }: {
//   children: React.ReactNode;
//   onClose: () => void;
//   title: string;
// }) {
//   return (
//     <div
//       className="fixed inset-0 z-50 flex items-end overflow-hidden bg-black/30 backdrop-blur-[1px] sm:hidden"
//       onClick={onClose}
//     >
//       <section
//         className="max-h-[88dvh] w-full overflow-hidden rounded-t-[28px] bg-gradient-to-b from-white to-slate-50 shadow-2xl"
//         onClick={(event) => event.stopPropagation()}
//         role="dialog"
//         aria-modal="true"
//       >
//         <div className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 px-4 pb-3 pt-2 backdrop-blur">
//           <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-300" />

//           <div className="flex items-center justify-between gap-3">
//             <div className="min-w-0">
//               <div className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">
//                 {title}
//               </div>
//             </div>

//             <button
//               type="button"
//               onClick={onClose}
//               className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm"
//               aria-label="Close worker detail"
//             >
//               <X size={16} />
//             </button>
//           </div>
//         </div>

//         <div className="max-h-[calc(88dvh-58px)] overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+18px)] pt-4">
//           {children}
//         </div>
//       </section>
//     </div>
//   );
// }

// function DrawerContent({
//   detail,
//   totalHours,
//   totalShifts,
//   statusTone,
//   statusLabel,
//   starCount,
//   t,
//   compact = false,
// }: DrawerContentProps & {
//   compact?: boolean;
// }) {
//   return (
//     <div className={compact ? "space-y-4" : "space-y-6"}>
//       <WorkerHeader
//         detail={detail}
//         totalHours={totalHours}
//         totalShifts={totalShifts}
//         statusTone={statusTone}
//         statusLabel={statusLabel}
//         starCount={starCount}
//         t={t}
//         compact={compact}
//       />

//       {detail.disciplinePenalty > 0 ? (
//         <DisciplineAlert detail={detail} t={t} compact={compact} />
//       ) : null}

//       <ScoreBreakdown detail={detail} t={t} compact={compact} />

//       <ScoringFormula t={t} compact={compact} />

//       <ShiftTrace detail={detail} t={t} compact={compact} />
//     </div>
//   );
// }

// function WorkerHeader({
//   detail,
//   totalHours,
//   totalShifts,
//   statusTone,
//   statusLabel,
//   starCount,
//   t,
//   compact,
// }: DrawerContentProps & {
//   compact: boolean;
// }) {
//   return (
//     <section>
//       <div className="mb-3 flex items-start justify-between gap-3">
//         <div className="min-w-0">
//           <div className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">
//             {t("workforceInsight.drawer.workerDetail")}
//           </div>

//           <h2
//             className={`mt-2 truncate font-semibold tracking-tight text-gray-950 ${
//               compact ? "text-xl" : "text-2xl"
//             }`}
//           >
//             {detail.workerName || detail.workerId}
//           </h2>

//           <div className="mt-1 line-clamp-2 text-sm leading-5 text-gray-500">
//             {detail.workerLabel}
//           </div>

//           <div className="mt-3 flex items-center gap-2">
//             <div className="text-base leading-none text-amber-500">
//               {"★".repeat(starCount)}
//               <span className="text-slate-300">
//                 {"★".repeat(5 - starCount)}
//               </span>
//             </div>

//             <div className="text-sm font-medium text-gray-900">
//               {detail.operationalScore}
//             </div>
//           </div>
//         </div>

//         <div
//           className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${statusTone}`}
//         >
//           {statusLabel}
//         </div>
//       </div>

//       <div className="grid grid-cols-3 gap-2 sm:gap-3">
//         <ScoreChip
//           label={t("workforceInsight.drawer.totalHours")}
//           value={formatHours(totalHours)}
//         />
//         <ScoreChip
//           label={t("workforceInsight.drawer.totalShifts")}
//           value={totalShifts}
//         />
//         <ScoreChip
//           label={t("workforceInsight.drawer.finalScore")}
//           value={detail.operationalScore}
//           tone={statusTone}
//         />
//       </div>
//     </section>
//   );
// }

// function ScoreChip({
//   label,
//   value,
//   tone = "border-slate-200 bg-slate-50 text-slate-700",
// }: {
//   label: string;
//   value: number;
//   tone?: string;
// }) {
//   return (
//     <div className={`rounded-2xl border px-3 py-2 ${tone}`}>
//       <div className="text-[10px] font-medium uppercase tracking-wide opacity-80 sm:text-[11px]">
//         {label}
//       </div>
//       <div className="mt-1 text-lg font-semibold leading-none">{value}</div>
//     </div>
//   );
// }

// function DisciplineAlert({
//   detail,
//   t,
//   compact,
// }: {
//   detail: WorkerDetail;
//   t: TFunction;
//   compact: boolean;
// }) {
//   return (
//     <section
//       className={`rounded-3xl border border-rose-200 bg-rose-50 shadow-sm ${
//         compact ? "p-4" : "p-5"
//       }`}
//     >
//       <div className="flex items-start justify-between gap-4">
//         <div>
//           <div className="flex items-center gap-2 text-sm font-semibold text-rose-700">
//             ⚠ {t("workforceInsight.drawer.disciplineAlertTitle")}
//           </div>

//           <div className="mt-1 text-xs leading-5 text-rose-600">
//             {t("workforceInsight.drawer.disciplineAlertSubtitle")}
//           </div>
//         </div>

//         <div className="text-right">
//           <div className="text-[11px] uppercase tracking-wide text-rose-500">
//             {t("workforceInsight.drawer.impact")}
//           </div>
//           <div className="text-xl font-semibold text-rose-700">
//             -{detail.disciplinePenalty}
//           </div>
//         </div>
//       </div>

//       <div className="mt-4 text-sm leading-5 text-rose-800">
//         {t("workforceInsight.drawer.disciplineAlertHint")}
//       </div>
//     </section>
//   );
// }

// function ScoreBreakdown({
//   detail,
//   t,
//   compact,
// }: {
//   detail: WorkerDetail;
//   t: TFunction;
//   compact: boolean;
// }) {
//   return (
//     <section
//       className={`rounded-3xl border bg-white shadow-sm ${
//         compact ? "p-4" : "p-5"
//       }`}
//     >
//       <div className="flex items-center justify-between gap-3">
//         <div>
//           <div className="text-sm font-semibold text-gray-900">
//             {t("workforceInsight.drawer.scoreBreakdownTitle")}
//           </div>
//           <div className="mt-1 text-xs leading-5 text-gray-500">
//             {t("workforceInsight.drawer.scoreBreakdownSubtitle")}
//           </div>
//         </div>

//         <div className="text-right">
//           <div className="text-[11px] uppercase tracking-wide text-gray-400">
//             {t("workforceInsight.drawer.finalScore")}
//           </div>
//           <div className="text-2xl font-semibold tracking-tight text-gray-950">
//             {detail.operationalScore}
//           </div>
//         </div>
//       </div>

//       <div className="mt-4 space-y-3">
//         <ScoreRow
//           label={t("workforceInsight.drawer.productivity")}
//           value={detail.productivityScore}
//           description={t("workforceInsight.drawer.productivityHint")}
//         />
//         <ScoreRow
//           label={t("workforceInsight.drawer.utilization")}
//           value={detail.utilizationScore}
//           description={t("workforceInsight.drawer.utilizationHint")}
//         />
//         <ScoreRow
//           label={t("workforceInsight.drawer.stability")}
//           value={detail.stabilityScore}
//           description={t("workforceInsight.drawer.stabilityHint")}
//         />
//         <ScoreRow
//           label={t("workforceInsight.drawer.disciplinePenalty")}
//           value={-detail.disciplinePenalty}
//           description={t("workforceInsight.drawer.disciplinePenaltyHint")}
//         />
//       </div>
//     </section>
//   );
// }

// function ScoreRow({
//   label,
//   value,
//   description,
// }: {
//   label: string;
//   value: number;
//   description: string;
// }) {
//   return (
//     <div className="rounded-2xl border bg-white p-4 shadow-sm">
//       <div className="flex items-start justify-between gap-4">
//         <div className="min-w-0">
//           <div className="text-sm font-medium text-gray-900">{label}</div>
//           <div className="mt-1 text-xs leading-5 text-gray-500">
//             {description}
//           </div>
//         </div>

//         <div className="shrink-0 text-right">
//           <div className="text-xl font-semibold tracking-tight text-gray-900">
//             {value}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// function ScoringFormula({
//   t,
//   compact,
// }: {
//   t: TFunction;
//   compact: boolean;
// }) {
//   return (
//     <section
//       className={`rounded-3xl border bg-white shadow-sm ${
//         compact ? "p-4" : "p-5"
//       }`}
//     >
//       <div className="text-sm font-semibold text-gray-900">
//         {t("workforceInsight.drawer.howScoringWorksTitle")}
//       </div>

//       <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
//         <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
//           {t("workforceInsight.drawer.formulaTitle")}
//         </div>
//         <div className="mt-2 text-sm font-medium leading-5 text-slate-900">
//           {t("workforceInsight.drawer.productivity")} +{" "}
//           {t("workforceInsight.drawer.utilization")} +{" "}
//           {t("workforceInsight.drawer.stability")} -{" "}
//           {t("workforceInsight.drawer.disciplinePenalty")}
//         </div>
//       </div>

//       <div className="mt-4 space-y-2 text-sm leading-6 text-gray-600">
//         <FormulaLine
//           label={t("workforceInsight.drawer.productivity")}
//           value={t("workforceInsight.drawer.howScoringWorksProductivity")}
//         />
//         <FormulaLine
//           label={t("workforceInsight.drawer.utilization")}
//           value={t("workforceInsight.drawer.howScoringWorksUtilization")}
//         />
//         <FormulaLine
//           label={t("workforceInsight.drawer.stability")}
//           value={t("workforceInsight.drawer.howScoringWorksStability")}
//         />
//         <FormulaLine
//           label={t("workforceInsight.drawer.disciplinePenalty")}
//           value={t("workforceInsight.drawer.howScoringWorksDiscipline")}
//         />
//       </div>
//     </section>
//   );
// }

// function FormulaLine({
//   label,
//   value,
// }: {
//   label: string;
//   value: string;
// }) {
//   return (
//     <div>
//       <span className="font-medium text-gray-900">{label}:</span> {value}
//     </div>
//   );
// }

// function ShiftTrace({
//   detail,
//   t,
//   compact,
// }: {
//   detail: WorkerDetail;
//   t: TFunction;
//   compact: boolean;
// }) {
//   return (
//     <section>
//       <div className="mb-3 flex items-center justify-between">
//         <div className="text-base font-semibold text-gray-950">
//           {t("workforceInsight.drawer.traceTitle")}
//         </div>

//         <div className="text-xs text-gray-500">
//           {detail.shifts.length} {t("workforceInsight.drawer.traceCountSuffix")}
//         </div>
//       </div>

//       <div className={compact ? "space-y-2.5" : "space-y-3"}>
//         {detail.shifts.map((shift, index) => (
//           <ShiftCard
//             key={`${shift.workerId}-${shift.date}-${shift.start}-${index}`}
//             shift={shift}
//           />
//         ))}
//       </div>
//     </section>
//   );
// }

// function ShiftCard({
//   shift,
// }: {
//   shift: WorkerDetail["shifts"][number];
// }) {
//   return (
//     <div className="rounded-2xl border bg-white p-4 shadow-sm">
//       <div className="flex items-start justify-between gap-4">
//         <div className="min-w-0">
//           <div className="text-sm font-semibold text-gray-900">
//             {shift.date}
//           </div>

//           <div className="mt-1 text-sm text-gray-700">
//             {shift.start} → {shift.end} ({shift.durationHours.toFixed(1)}h)
//           </div>

//           <div className="mt-2 line-clamp-2 text-sm text-gray-600">
//             {shift.outletName || shift.outletId}
//           </div>
//         </div>

//         <div
//           className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${getShiftStatusTone(
//             shift.status
//           )}`}
//         >
//           {shift.status}
//         </div>
//       </div>

//       {shift.remarks ? (
//         <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-700">
//           {shift.remarks}
//         </div>
//       ) : null}
//     </div>
//   );
// }