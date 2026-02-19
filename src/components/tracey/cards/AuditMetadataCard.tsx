import { TraceyReport } from "../types";

export function AuditMetadataCard({
  audit,
}: {
  audit?: TraceyReport["audit"];
}) {
  if (!audit) return null;

  return (
    <details className="border border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
      <summary className="cursor-pointer text-xs uppercase tracking-wide font-semibold">
        Audit & Governance Metadata
      </summary>

      <div className="mt-4 text-sm space-y-2">
        <div>Engine: {audit.engine}</div>
        <div>Trace Mode: {audit.traceMode}</div>
        <div>Execution Time: {audit.executionTimestamp}</div>
        <div>Decision Hash: {audit.decisionHash}</div>
        <div>Evidence Nodes Queried: {audit.evidenceNodesQueried}</div>
      </div>
    </details>
  );
}
