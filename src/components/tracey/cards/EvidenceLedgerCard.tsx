import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import type { TraceyReport } from "../types";

export function EvidenceLedgerCard({
  evidence,
}: {
  evidence: TraceyReport["evidence"];
}) {
  return (
    <Card title="Evidence Ledger">
      {/* =========================
         MOBILE VIEW (Card Layout)
         ========================= */}
      <div className="md:hidden space-y-3">
        {evidence.items.map((item) => (
          <div
            key={item.id}
            onClick={() => window.open(item.url, "_blank")}
            className="rounded-xl border p-4 cursor-pointer transition-all active:scale-[0.99] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
            style={{
              borderColor: "var(--ax-border-active)",
              background: "var(--ax-panel-2)",
            }}
          >
            <div className="flex justify-between items-start gap-3">
              <div className="min-w-0 font-semibold text-sm leading-snug line-clamp-2">
                {item.title}
              </div>

              <Badge
                tone={item.status === "Verified" ? "success" : "neutral"}
              >
                {item.status}
              </Badge>
            </div>

            <div
              className="text-xs mt-2"
              style={{ color: "var(--ax-muted)" }}
            >
              {item.id} • {item.domain}
            </div>

            <div
              className="text-xs mt-1 truncate"
              style={{ color: "var(--ax-muted)" }}
            >
              {item.url}
            </div>
          </div>
        ))}
      </div>

      {/* =========================
         DESKTOP VIEW (Table)
         ========================= */}
      <div
        className="hidden md:block rounded-2xl border overflow-hidden mt-1"
        style={{
          borderColor: "var(--ax-border-active)",
          background: "var(--ax-panel-2)",
        }}
      >
        <div className="overflow-x-auto">
          <table className="min-w-[720px] w-full text-sm">
            <thead
              className="text-xs uppercase tracking-wide"
              style={{
                color: "var(--ax-muted)",
                background: "var(--ax-panel)",
                borderBottom: "1px solid var(--ax-border-active)",
              }}
            >
              <tr>
                <th className="text-left py-3 px-4 w-[92px]">ID</th>
                <th className="text-left py-3 px-4">Document</th>
                <th className="text-left py-3 px-4 w-[160px]">Domain</th>
                <th className="text-left py-3 px-4 w-[120px]">Status</th>
              </tr>
            </thead>

            <tbody style={{ color: "var(--ax-text)" }}>
              {evidence.items.map((item) => (
                <tr
                  key={item.id}
                  className="cursor-pointer transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                  style={{
                    borderTop: "1px solid var(--ax-border-active)",
                  }}
                  onClick={() => window.open(item.url, "_blank")}
                >
                  <td className="py-3 px-4 font-semibold whitespace-nowrap">
                    {item.id}
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium">{item.title}</div>
                    <div
                      className="text-xs mt-0.5 truncate"
                      style={{ color: "var(--ax-muted)" }}
                    >
                      {item.url}
                    </div>
                  </td>

                  <td className="py-3 px-4 whitespace-nowrap">
                    {item.domain}
                  </td>

                  <td className="py-3 px-4">
                    <Badge
                      tone={item.status === "Verified" ? "success" : "neutral"}
                    >
                      {item.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-2 text-xs" style={{ color: "var(--ax-muted)" }}>
        Tap an item to open the evidence source.
      </div>
    </Card>
  );
}
