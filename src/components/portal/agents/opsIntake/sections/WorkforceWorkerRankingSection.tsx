// /* ======================================================================
//    WorkforceWorkerRankingSection.tsx

//    CHANGELOG
//    ----------------------------------------------------------------------
//    2026-04-16
//    - REMOVE: sticky section header causing subtitle overlap
//    - REMOVE: sticky desktop table header causing header collision
//    - KEEP: mobile card layout
//    - KEEP: scoring / selection logic unchanged
//    - KEEP: ranking table structure unchanged
//    ====================================================================== */

// "use client";

// import type { WorkerAggregate } from "@/lib/scheduler_v2/types";
// import { useI18n } from "@/i18n/LanguageProvider";

// /* =========================
//    Helpers (unchanged logic)
// ========================= */

// function getStarCount(score: number): number {
//   return Math.max(1, Math.min(5, Math.round(score / 20)));
// }

// function getStatusTone(score: number): string {
//   if (score >= 75) return "border-emerald-200 bg-emerald-50 text-emerald-700";
//   if (score >= 60) return "border-amber-200 bg-amber-50 text-amber-700";
//   return "border-rose-200 bg-rose-50 text-rose-700";
// }

// function getStatusLabel(score: number, t: (key: string) => string): string {
//   if (score >= 75) return t("workforceInsight.drawer.statusStable");
//   if (score >= 60) return t("workforceInsight.drawer.statusWatch");
//   return t("workforceInsight.drawer.statusAttention");
// }

// function getRankBadgeClass(rank: number): string {
//   if (rank === 1) return "border-yellow-300 bg-yellow-100 text-yellow-800";
//   if (rank === 2) return "border-slate-300 bg-slate-100 text-slate-700";
//   if (rank === 3) return "border-orange-300 bg-orange-100 text-orange-800";
//   return "border-gray-200 bg-white text-gray-700";
// }

// /* =========================
//    Component
// ========================= */

// export default function WorkforceWorkerRankingSection({
//   workers,
//   onSelectWorker,
// }: {
//   workers: WorkerAggregate[];
//   onSelectWorker: (workerId: string) => void;
// }) {
//   const { t } = useI18n();

//   return (
//     <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
//       {/* =========================
//          SECTION HEADER
//       ========================= */}
//       <div className="border-b bg-white">
//         <div className="px-4 py-3">
//           <div className="text-base font-semibold text-gray-900">
//             {t("workforceInsight.rankingTitle")}
//           </div>
//           <div className="mt-0.5 text-xs text-gray-500">
//             {t("workforceInsight.drawer.scoreBreakdownSubtitle")}
//           </div>
//         </div>
//       </div>

//       {/* =========================
//          MOBILE (CARDS)
//       ========================= */}
// {/* =========================
//    MOBILE (COMPACT CARDS)
// ========================= */}
// <div className="divide-y sm:hidden">
//   {workers.map((w, index) => {
//     const rank = index + 1;
//     const starCount = getStarCount(w.operationalScore);
//     const statusTone = getStatusTone(w.operationalScore);
//     const statusLabel = getStatusLabel(w.operationalScore, t);

//     return (
//       <div
//         key={w.workerId}
//         className="cursor-pointer px-3 py-2.5 transition hover:bg-gray-50"
//         onClick={() => onSelectWorker(w.workerId)}
//       >
//         {/* TOP ROW */}
//         <div className="flex items-center gap-2">
//           <div
//             className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-semibold ${getRankBadgeClass(
//               rank
//             )}`}
//           >
//             {rank}
//           </div>

//           <div className="min-w-0 flex-1">
//             <div className="truncate text-sm font-semibold text-gray-900">
//               {w.workerName || w.workerId}
//             </div>
//             <div className="truncate text-[11px] text-gray-500">
//               {w.workerId}
//             </div>
//           </div>

//           <div className="text-right">
//             <div className="text-lg font-semibold text-gray-900">
//               {w.operationalScore}
//             </div>
//             <div className="text-[10px] text-gray-500">
//               {starCount}/5
//             </div>
//           </div>
//         </div>

//         {/* STATUS ROW */}
//         <div className="mt-1 flex items-center justify-between">
//           <div className="text-[12px] text-amber-500">
//             {"★".repeat(starCount)}
//             <span className="text-slate-300">
//               {"★".repeat(5 - starCount)}
//             </span>
//           </div>

//           <div
//             className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase ${statusTone}`}
//           >
//             {statusLabel}
//           </div>
//         </div>

//         {/* STATS ROW */}
//         <div className="mt-1.5 grid grid-cols-3 text-[11px]">
//           <div>
//             <div className="text-gray-400">
//               {t("workforceInsight.table.hours")}
//             </div>
//             <div className="font-semibold text-gray-900">
//               {w.totalHours.toFixed(1)}
//             </div>
//           </div>

//           <div>
//             <div className="text-gray-400">
//               {t("workforceInsight.table.shifts")}
//             </div>
//             <div className="font-semibold text-gray-900">
//               {w.totalShifts}
//             </div>
//           </div>

//           <div>
//             <div className="text-gray-400">
//               {t("workforceInsight.table.discipline")}
//             </div>
//             <div className="font-semibold text-gray-900">
//               {w.disciplineCount}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   })}
// </div>

//       {/* =========================
//          DESKTOP (TABLE)
//       ========================= */}
//       <div className="hidden sm:block">
//         <table className="w-full text-sm">
//           <thead className="border-b bg-slate-50">
//             <tr>
//               <th className="p-3 text-left font-medium text-gray-600">
//                 {t("workforceInsight.table.worker")}
//               </th>
//               <th className="px-2 text-left font-medium text-gray-600">
//                 {t("workforceInsight.table.hours")}
//               </th>
//               <th className="px-2 text-left font-medium text-gray-600">
//                 {t("workforceInsight.table.shifts")}
//               </th>
//               <th className="px-2 text-left font-medium text-gray-600">
//                 {t("workforceInsight.table.discipline")}
//               </th>
//               <th className="px-2 text-left font-medium text-gray-600">
//                 {t("workforceInsight.table.score")}
//               </th>
//             </tr>
//           </thead>

//           <tbody>
//             {workers.map((w, index) => {
//               const rank = index + 1;
//               const starCount = getStarCount(w.operationalScore);
//               const statusTone = getStatusTone(w.operationalScore);
//               const statusLabel = getStatusLabel(w.operationalScore, t);

//               return (
//                 <tr
//                   key={w.workerId}
//                   className="cursor-pointer border-t hover:bg-gray-50"
//                   onClick={() => onSelectWorker(w.workerId)}
//                 >
//                   <td className="p-3">
//                     <div className="flex items-center gap-3">
//                       <div
//                         className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${getRankBadgeClass(
//                           rank
//                         )}`}
//                       >
//                         {rank}
//                       </div>

//                       <div className="min-w-0">
//                         <div className="font-medium text-gray-900">
//                           {w.workerName || w.workerId}
//                         </div>
//                         <div className="truncate text-xs text-gray-500">
//                           {w.workerId}
//                         </div>

//                         <div className="mt-1 flex items-center gap-2">
//                           <div className="text-sm text-amber-500">
//                             {"★".repeat(starCount)}
//                             <span className="text-slate-300">
//                               {"★".repeat(5 - starCount)}
//                             </span>
//                           </div>

//                           <div
//                             className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${statusTone}`}
//                           >
//                             {statusLabel}
//                           </div>
//                         </div>
//                       </div>
//                     </div>
//                   </td>

//                   <td className="px-2 text-gray-700">
//                     {w.totalHours.toFixed(1)}
//                   </td>
//                   <td className="px-2 text-gray-700">{w.totalShifts}</td>
//                   <td className="px-2 text-gray-700">{w.disciplineCount}</td>

//                   <td className="px-2">
//                     <div className="flex flex-col">
//                       <span className="text-base font-semibold text-gray-900">
//                         {w.operationalScore}
//                       </span>
//                       <span className="text-xs text-gray-500">
//                         {starCount}/5
//                       </span>
//                     </div>
//                   </td>
//                 </tr>
//               );
//             })}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }