// // ==============================================================================
// // FILE
// // ------------------------------------------------------------------------------
// // src/components/portal/agents/opsIntake/sections/OpsReplaySection.tsx
// //
// // PURPOSE
// // ------------------------------------------------------------------------------
// // Audit & Replay timeline section for the Ops Intake workspace.
// //
// // Responsibilities:
// // - render raw → AI → rules → human review → projection as a timeline
// // - make operational decisions explainable and traceable
// // - show actor, timestamp, step status, and decision description
// // - support selected operational thread context
// // - keep MVP 1 replay backend-free and demo-data driven
// //
// // Non-responsibilities:
// // - no backend integration
// // - no Dify integration
// // - no Twilio integration
// // - no scheduler business logic
// // - no persistence logic
// //
// // CHANGELOG
// // ------------------------------------------------------------------------------
// // 2026-05-06
// // - REFACTOR: convert replay from audit cards into full-width timeline
// // - ADD: timeline summary and visual causal flow
// // - ADD: clearer raw → AI → rules → review → projection sequencing
// // - KEEP: additive-only; does not touch scheduler_v2 or scheduler logic
// // ==============================================================================

// import type { AuditTrace } from "../types";
// import { OpsStatusBadge } from "./OpsStatusBadge";

// interface OpsReplaySectionProps {
//   traces: AuditTrace[];
//   selectedThreadId?: string;
// }

// function formatTimestamp(value?: string): string {
//   if (!value) {
//     return "Not yet";
//   }

//   const date = new Date(value);

//   if (Number.isNaN(date.getTime())) {
//     return value;
//   }

//   return date.toLocaleString("en-SG", {
//     day: "2-digit",
//     month: "short",
//     hour: "2-digit",
//     minute: "2-digit",
//   });
// }

// function getTraceSummary(traces: AuditTrace[]) {
//   const steps = traces.flatMap((trace) => trace.steps);

//   return {
//     totalSteps: steps.length,
//     done: steps.filter((step) => step.status === "done").length,
//     current: steps.filter((step) => step.status === "current").length,
//     blocked: steps.filter((step) => step.status === "blocked").length,
//     pending: steps.filter((step) => step.status === "pending").length,
//     failed: steps.filter((step) => step.status === "failed").length,
//   };
// }

// function getTimelineDotClassName(status: AuditTrace["steps"][number]["status"]) {
//   switch (status) {
//     case "done":
//       return "border-emerald-300 bg-emerald-100";
//     case "current":
//       return "border-blue-300 bg-blue-100";
//     case "blocked":
//       return "border-amber-300 bg-amber-100";
//     case "failed":
//       return "border-red-300 bg-red-100";
//     case "pending":
//     default:
//       return "border-zinc-300 bg-white";
//   }
// }

// export function OpsReplaySection({
//   traces,
//   selectedThreadId,
// }: OpsReplaySectionProps) {
//   const visibleTraces = selectedThreadId
//     ? traces.filter((trace) => trace.thread_id === selectedThreadId)
//     : traces;

//   const summary = getTraceSummary(visibleTraces);

//   return (
//     <section className="rounded-2xl border border-zinc-200 bg-white shadow-sm">
//       <div className="border-b border-zinc-100 px-4 py-4">
//         <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
//           <div>
//             <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
//               Audit & Replay
//             </p>
//             <h2 className="mt-1 text-lg font-semibold text-zinc-950">
//               Operational causality timeline
//             </h2>
//             <p className="mt-2 text-sm leading-6 text-zinc-500">
//               Trace how a raw message becomes an AI extraction, passes rules,
//               waits for human review, and finally becomes a projection.
//             </p>
//           </div>

//           <div className="flex flex-wrap gap-2">
//             <OpsStatusBadge
//               kind="audit"
//               value={summary.current > 0 ? "current" : "pending"}
//               label={`${visibleTraces.length} trace${
//                 visibleTraces.length === 1 ? "" : "s"
//               }`}
//             />
//             <OpsStatusBadge
//               kind="audit"
//               value={summary.blocked > 0 ? "blocked" : "done"}
//               label={`${summary.blocked} blocked`}
//             />
//             <OpsStatusBadge
//               kind="audit"
//               value="pending"
//               label={`${summary.pending} pending`}
//             />
//           </div>
//         </div>
//       </div>

//       <div className="grid gap-3 border-b border-zinc-100 p-3 sm:grid-cols-5">
//         <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-3">
//           <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
//             Steps
//           </p>
//           <p className="mt-1 text-2xl font-semibold text-zinc-950">
//             {summary.totalSteps}
//           </p>
//         </div>

//         <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3">
//           <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
//             Done
//           </p>
//           <p className="mt-1 text-2xl font-semibold text-emerald-900">
//             {summary.done}
//           </p>
//         </div>

//         <div className="rounded-2xl border border-blue-200 bg-blue-50 px-3 py-3">
//           <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-700">
//             Current
//           </p>
//           <p className="mt-1 text-2xl font-semibold text-blue-900">
//             {summary.current}
//           </p>
//         </div>

//         <div className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-3">
//           <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
//             Blocked
//           </p>
//           <p className="mt-1 text-2xl font-semibold text-amber-900">
//             {summary.blocked}
//           </p>
//         </div>

//         <div className="rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-3">
//           <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
//             Pending
//           </p>
//           <p className="mt-1 text-2xl font-semibold text-zinc-950">
//             {summary.pending}
//           </p>
//         </div>
//       </div>

//       <div className="p-4">
//         {visibleTraces.length === 0 ? (
//           <div className="rounded-2xl border border-dashed border-zinc-200 p-6 text-sm text-zinc-500">
//             No audit replay timeline available for this selected operational
//             case.
//           </div>
//         ) : (
//           <div className="space-y-4">
//             {visibleTraces.map((trace) => (
//               <article
//                 key={trace.id}
//                 className="rounded-2xl border border-zinc-200 bg-white p-4"
//               >
//                 <div className="flex flex-col gap-3 border-b border-zinc-100 pb-4 lg:flex-row lg:items-start lg:justify-between">
//                   <div>
//                     <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
//                       Replay Trace
//                     </p>
//                     <h3 className="mt-1 text-base font-semibold text-zinc-950">
//                       {trace.title}
//                     </h3>
//                     <p className="mt-2 text-xs leading-5 text-zinc-500">
//                       Raw: {trace.raw_message_id}
//                       {trace.extraction_id
//                         ? ` · AI: ${trace.extraction_id}`
//                         : ""}
//                       {trace.projection_id
//                         ? ` · Projection: ${trace.projection_id}`
//                         : ""}
//                     </p>
//                   </div>

//                   <OpsStatusBadge
//                     kind="audit"
//                     value={
//                       trace.steps.some((step) => step.status === "blocked")
//                         ? "blocked"
//                         : trace.steps.some((step) => step.status === "current")
//                           ? "current"
//                           : "pending"
//                     }
//                   />
//                 </div>

//                 <div className="mt-5 overflow-x-auto">
//                   <div className="min-w-[900px]">
//                     <div className="grid grid-cols-5 gap-3">
//                       {trace.steps.map((step, index) => {
//                         const isLast = index === trace.steps.length - 1;

//                         return (
//                           <div key={step.id} className="relative">
//                             {!isLast ? (
//                               <div className="absolute left-[calc(50%+12px)] top-4 h-px w-[calc(100%-24px)] bg-zinc-200" />
//                             ) : null}

//                             <div className="relative flex flex-col items-center text-center">
//                               <div
//                                 className={[
//                                   "z-10 h-8 w-8 rounded-full border-2",
//                                   getTimelineDotClassName(step.status),
//                                 ].join(" ")}
//                               />

//                               <div className="mt-3 w-full rounded-2xl border border-zinc-200 bg-zinc-50 p-3 text-left">
//                                 <div className="flex flex-wrap items-start justify-between gap-2">
//                                   <p className="text-sm font-semibold text-zinc-950">
//                                     {step.label}
//                                   </p>

//                                   <OpsStatusBadge
//                                     kind="audit"
//                                     value={step.status}
//                                     compact
//                                   />
//                                 </div>

//                                 <p className="mt-2 text-sm leading-6 text-zinc-600">
//                                   {step.description}
//                                 </p>

//                                 <div className="mt-3 rounded-xl bg-white px-3 py-2 text-xs leading-5 text-zinc-500">
//                                   <p>{formatTimestamp(step.timestamp)}</p>
//                                   {step.actor ? (
//                                     <p className="mt-1">
//                                       {step.actor.name}
//                                       {step.actor.role
//                                         ? ` · ${step.actor.role}`
//                                         : ""}
//                                     </p>
//                                   ) : (
//                                     <p className="mt-1">No actor assigned</p>
//                                   )}
//                                 </div>
//                               </div>
//                             </div>
//                           </div>
//                         );
//                       })}
//                     </div>
//                   </div>
//                 </div>
//               </article>
//             ))}
//           </div>
//         )}
//       </div>
//     </section>
//   );
// }