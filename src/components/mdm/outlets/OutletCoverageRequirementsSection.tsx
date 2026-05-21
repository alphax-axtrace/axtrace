import type { OutletCoverageRequirement } from "./outletMdmTypes";

type Props = {
  rows?: OutletCoverageRequirement[];
  t: (key: string) => string;
  sectionCardClassName: string;
};

export function OutletCoverageRequirementsSection({
  rows = [],
  t,
  sectionCardClassName,
}: Props) {
  return (
    <section className={sectionCardClassName}>
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {t("scheduler.mdm.outlets.sections.coverage")}
        </h3>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {t("scheduler.mdm.outlets.sections.coverageSubtitle")}
        </p>
      </div>

      {rows.length > 0 ? (
        <div className="space-y-3">
          {rows.map((row) => (
            <details
              key={row.coverage_id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900"
            >
              <summary className="cursor-pointer list-none px-4 py-3">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {row.operating_start_time} → {row.operating_end_time}
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {row.operating_days.join(", ")}
                  </div>

                  <div className="text-xs text-slate-700 dark:text-slate-300">
                    {row.required_skill} · {row.required_workers} ·{" "}
                    {row.gender_requirement}
                  </div>
                </div>
              </summary>
            </details>
          ))}
        </div>
      ) : (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          {t("scheduler.mdm.outlets.coverage.notConfigured")}
        </p>
      )}
    </section>
  );
}