/* ======================================================================
   src/components/portal/agents/salesTraction/sections/SalesTractionSidePanel.tsx
   ====================================================================== */

import {
  getDormantItems,
  getDueItems,
} from "../selectors";

import type {
  MovementAction,
  MovementPulse,
  MovementPulseFilter,
  SalesTractionItem,
} from "../types";

type SalesTractionSidePanelProps = {
  items: SalesTractionItem[];
  pulse: MovementPulse;
  selectedPulseFilter: MovementPulseFilter;
  t: (key: string) => string;
  onPulseFilterChange: (
    filter: MovementPulseFilter,
  ) => void;
  onMove: (
    id: string,
    action: MovementAction,
  ) => void;
};

type PulseCardProps = {
  active: boolean;
  count: number;
  label: string;
  className: string;
  countClassName: string;
  labelClassName: string;
  onClick: () => void;
};

function PulseCard({
  active,
  count,
  label,
  className,
  countClassName,
  labelClassName,
  onClick,
}: PulseCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={[
        "rounded-[14px] p-2 text-center transition",
        "hover:scale-[1.02] hover:shadow-sm",
        active
          ? "ring-2 ring-[#2563eb] ring-offset-2"
          : "ring-1 ring-transparent",
        className,
      ].join(" ")}
    >
      <div
        className={`text-[18px] font-bold ${countClassName}`}
      >
        {count}
      </div>

      <div
        className={`text-[10px] font-medium ${labelClassName}`}
      >
        {label}
      </div>
    </button>
  );
}

function formatDays(
  value: number | null,
  t: (key: string) => string,
): string {
  if (value === null) {
    return "-";
  }

  if (value === 0) {
    return t("salesTraction.today");
  }

  return `${value}d`;
}

export default function SalesTractionSidePanel({
  items,
  pulse,
  selectedPulseFilter,
  t,
  onPulseFilterChange,
  onMove,
}: SalesTractionSidePanelProps) {
  const dueItems = getDueItems(items);
  const dormantItems =
    getDormantItems(items);

  const topConfidenceItems =
    [...items]
      .filter(
        (item) =>
          item.confidenceScore !==
          undefined,
      )
      .sort(
        (a, b) =>
          (b.confidenceScore ?? 0) -
          (a.confidenceScore ?? 0),
      )
      .slice(0, 5);

  function togglePulseFilter(
    filter: MovementPulseFilter,
  ): void {
    onPulseFilterChange(
      selectedPulseFilter === filter
        ? "all"
        : filter,
    );
  }

  return (
    <aside className="space-y-3">
      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[14px] font-semibold text-[#0f172a]">
            {t("salesTraction.movementPulse")}
          </div>

          {selectedPulseFilter !==
          "all" ? (
            <button
              type="button"
              onClick={() =>
                onPulseFilterChange(
                  "all",
                )
              }
              className="rounded-full bg-[#f1f5f9] px-2 py-1 text-[10px] font-semibold text-[#475569] transition hover:bg-[#e2e8f0]"
            >
              {t("salesTraction.clear")}
            </button>
          ) : null}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <PulseCard
            active={
              selectedPulseFilter ===
              "active"
            }
            count={pulse.active}
            label={t(
              "salesTraction.active",
            )}
            className="bg-emerald-50"
            countClassName="text-emerald-600"
            labelClassName="text-emerald-700"
            onClick={() =>
              togglePulseFilter(
                "active",
              )
            }
          />

          <PulseCard
            active={
              selectedPulseFilter ===
              "slowing"
            }
            count={pulse.slowing}
            label={t(
              "salesTraction.slowing",
            )}
            className="bg-amber-50"
            countClassName="text-amber-500"
            labelClassName="text-amber-700"
            onClick={() =>
              togglePulseFilter(
                "slowing",
              )
            }
          />

          <PulseCard
            active={
              selectedPulseFilter ===
              "dormant"
            }
            count={pulse.dormant}
            label={t(
              "salesTraction.dormant",
            )}
            className="bg-red-50"
            countClassName="text-red-600"
            labelClassName="text-red-700"
            onClick={() =>
              togglePulseFilter(
                "dormant",
              )
            }
          />
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t("salesTraction.dueNow")}
        </div>

        <div className="mt-1 text-[12px] text-[#64748b]">
          {t(
            "salesTraction.dueNowSubtitle",
          )}
        </div>

        <div className="mt-3 space-y-2">
          {dueItems.length === 0 ? (
            <div className="rounded-[14px] bg-[#f8fafc] p-3 text-[12px] text-[#64748b]">
              {t(
                "salesTraction.noDueNow",
              )}
            </div>
          ) : (
            dueItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onMove(
                    item.id,
                    "follow_up",
                  )
                }
                className="w-full rounded-[14px] border border-amber-100 bg-amber-50 p-3 text-left transition hover:border-amber-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="truncate text-[13px] font-semibold text-[#0f172a]">
                    {item.company}
                  </div>

                  <div className="shrink-0 text-[11px] font-bold text-[#d97706]">
                    {formatDays(
                      item.daysSinceMovement,
                      t,
                    )}
                  </div>
                </div>

                <div className="mt-1 line-clamp-2 text-[12px] text-amber-700">
                  {item.suggestedNextAction ||
                    item.suggestedNextMove}
                </div>

                {item.attackAngle ? (
                  <div className="mt-2 text-[11px] text-[#92400e]">
                    <span className="font-semibold">
                      {t(
                        "salesTraction.attackAngle",
                      )}
                      :
                    </span>{" "}
                    {item.attackAngle}
                  </div>
                ) : null}
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[14px] font-semibold text-[#0f172a]">
              {t(
                "salesTraction.highConfidence",
              )}
            </div>

            <div className="mt-1 text-[12px] text-[#64748b]">
              {t(
                "salesTraction.highConfidenceSubtitle",
              )}
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {topConfidenceItems.length ===
          0 ? (
            <div className="rounded-[14px] bg-[#f8fafc] p-3 text-[12px] text-[#64748b]">
              {t(
                "salesTraction.noHighConfidence",
              )}
            </div>
          ) : (
            topConfidenceItems.map(
              (item) => (
                <div
                  key={item.id}
                  className="rounded-[14px] border border-[#dbeafe] bg-[#eff6ff] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-semibold text-[#0f172a]">
                        {item.company}
                      </div>

                      <div className="mt-1 text-[11px] text-[#1d4ed8]">
                        {item.aiReadinessHint ||
                          item.icpFit ||
                          "-"}
                      </div>
                    </div>

                    <div className="shrink-0 rounded-full bg-white px-2 py-1 text-[11px] font-bold text-[#1d4ed8] ring-1 ring-[#bfdbfe]">
                      {item.confidenceScore}
                    </div>
                  </div>

                  {item.recommendedAxtracePlan ? (
                    <div className="mt-2 text-[11px] leading-relaxed text-[#334155]">
                      <span className="font-semibold">
                        AxTrace:
                      </span>{" "}
                      {
                        item.recommendedAxtracePlan
                      }
                    </div>
                  ) : null}
                </div>
              ),
            )
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t("salesTraction.revive")}
        </div>

        <div className="mt-1 text-[12px] text-[#64748b]">
          {t(
            "salesTraction.reviveSubtitle",
          )}
        </div>

        <div className="mt-3 space-y-2">
          {dormantItems.length ===
          0 ? (
            <div className="rounded-[14px] bg-[#f8fafc] p-3 text-[12px] text-[#64748b]">
              {t(
                "salesTraction.noDormant",
              )}
            </div>
          ) : (
            dormantItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onMove(
                    item.id,
                    "revive",
                  )
                }
                className="w-full rounded-[14px] border border-purple-100 bg-purple-50 p-3 text-left transition hover:border-purple-300"
              >
                <div className="truncate text-[13px] font-semibold text-[#0f172a]">
                  {item.company}
                </div>

                <div className="mt-1 text-[12px] text-purple-700">
                  {formatDays(
                    item.daysSinceMovement,
                    t,
                  )}{" "}
                  {t(
                    "salesTraction.daysWithoutMovement",
                  )}
                </div>

                {item.weeklyStorytellingSummary ? (
                  <div className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[#6b21a8]">
                    {
                      item.weeklyStorytellingSummary
                    }
                  </div>
                ) : null}
              </button>
            ))
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-[rgba(148,163,184,0.18)] bg-white p-4 shadow-[0_8px_18px_rgba(15,23,42,0.045)]">
        <div className="text-[14px] font-semibold text-[#0f172a]">
          {t(
            "salesTraction.mondayReview",
          )}
        </div>

        <div className="mt-1 text-[12px] text-[#64748b]">
          {t(
            "salesTraction.mondayReviewTime",
          )}
        </div>

        <div className="mt-3 space-y-2 text-[12px] text-[#334155]">
          <div className="rounded-[14px] bg-[#f8fafc] p-3">
            {t(
              "salesTraction.mondayReviewPulse",
            )}
          </div>

          <div className="rounded-[14px] bg-[#f8fafc] p-3">
            {t(
              "salesTraction.mondayReviewMovement",
            )}
          </div>

          <div className="rounded-[14px] bg-[#f8fafc] p-3">
            {t(
              "salesTraction.mondayReviewRnd",
            )}
          </div>
        </div>
      </section>
    </aside>
  );
}