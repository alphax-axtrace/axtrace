import type { MesActionItem } from "@/lib/controlTower/types";

type Props = {
  actions: MesActionItem[];
  t: (key: string) => string;
};

function parseEvidence(evidence: string): {
  ngQty: number;
  ngRate: number;
} {
  const [ngQtyRaw, ngRateRaw] = evidence.split("|");

  return {
    ngQty: Number(ngQtyRaw || 0),
    ngRate: Number(ngRateRaw || 0),
  };
}

export function ActionCards({ actions, t }: Props) {
  return (
    <div className="mt-3 flex gap-3 overflow-x-auto pb-1 xl:grid xl:grid-cols-3 xl:overflow-visible">
      {actions.slice(0, 3).map((action, index) => (
        <div
          key={`${action.plantId}_${action.workCenterCode}`}
          className="min-w-[260px] rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs xl:min-w-0"
        >
          <ActionCardContent action={action} index={index} t={t} />
        </div>
      ))}
    </div>
  );
}

function ActionCardContent({
  action,
  index,
  t,
}: {
  action: MesActionItem;
  index: number;
  t: (key: string) => string;
}) {
  const { ngQty, ngRate } = parseEvidence(action.evidence);

  return (
    <>
      <div className="text-xs font-bold text-blue-700">
        {t("controlTower.actions.priority")} {index + 1}
      </div>

      <div className="mt-1 text-sm font-bold text-slate-950">
        {action.plantId} {action.workCenterCode}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-white px-2 py-1">
          <div className="text-slate-400">
            {t("controlTower.actions.ngQty")}
          </div>
          <div className="font-bold text-red-600">
            {ngQty.toLocaleString()}
          </div>
        </div>

        <div className="rounded-xl bg-white px-2 py-1">
          <div className="text-slate-400">
            {t("controlTower.actions.ngRate")}
          </div>
          <div className="font-bold text-amber-600">
            {ngRate.toFixed(2)}%
          </div>
        </div>
      </div>

      <div className="mt-2 text-xs text-slate-600">
        {t("controlTower.actions.owner")}:{" "}
        {t("controlTower.actionOwnerShiftSupervisor")} ({action.plantId})
      </div>

      <div className="text-xs text-slate-600">
        {t("controlTower.actions.nextStep")}:{" "}
        {t("controlTower.actionNextStepProcessDeviation")}
      </div>
    </>
  );
}