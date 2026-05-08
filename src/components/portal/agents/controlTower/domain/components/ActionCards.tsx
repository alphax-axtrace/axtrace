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

function formatNumber(value: number | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString()
    : "0";
}

function formatRate(value: number | undefined): string {
  return typeof value === "number" && Number.isFinite(value)
    ? `${value.toFixed(2)}%`
    : "-";
}
function qualityFromNgRate(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? 100 - value
    : undefined;
}

function okQtyFromTotalNg(
  totalQty: number | undefined,
  ngQty: number | undefined
): number | undefined {
  if (
    typeof totalQty !== "number" ||
    typeof ngQty !== "number" ||
    !Number.isFinite(totalQty) ||
    !Number.isFinite(ngQty)
  ) {
    return undefined;
  }

  return Math.max(totalQty - ngQty, 0);
}
export function ActionCards({ actions, t }: Props) {
  return (
    <div className="mt-3 flex gap-3 overflow-x-auto pb-1 xl:grid xl:grid-cols-3 xl:overflow-visible">
      {actions.slice(0, 3).map((action, index) => (
        <div
          key={`${action.plantId}_${action.workCenterCode}_${action.productCode ?? "wc"}`}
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
  const hasProduct = Boolean(action.productCode);
const displayNgRate = hasProduct ? action.productNgRatePct : ngRate;
const displayQualityRate = qualityFromNgRate(displayNgRate);
const displayTotalQty = hasProduct ? action.productOutputQty : undefined;
const displayNgQty = hasProduct ? action.productNgQty : ngQty;
const displayOkQty = okQtyFromTotalNg(displayTotalQty, displayNgQty);
  return (
    <>
      <div className="text-xs font-bold text-blue-700">
        {t("controlTower.actions.priority")} {index + 1}
      </div>

      <div className="mt-1 text-sm font-bold text-slate-950">
        {action.plantId} {action.workCenterCode}
      </div>

      {hasProduct ? (
        <div className="mt-2 rounded-xl border border-blue-100 bg-white px-2 py-2">
          <div className="text-[11px] font-semibold text-blue-700">
            {t("controlTower.table.product")}
          </div>
          <div className="mt-1 font-bold text-slate-950">
            {action.productCode}
          </div>
          <div className="text-[11px] text-slate-500">
            {action.productName ?? "-"}
          </div>
        </div>
      ) : null}

<div className="mt-2 grid grid-cols-2 gap-2 text-xs">
  <div className="rounded-xl bg-white px-2 py-1">
    <div className="text-slate-400">
      {t("controlTower.qualityPct")}
    </div>
    <div className="font-bold text-emerald-700">
      {formatRate(displayQualityRate)}
    </div>
  </div>

  <div className="rounded-xl bg-white px-2 py-1">
    <div className="text-slate-400">
      {t("controlTower.ngPct")}
    </div>
    <div className="font-bold text-amber-600">
      {formatRate(displayNgRate)}
    </div>
  </div>

  <div className="rounded-xl bg-white px-2 py-1">
    <div className="text-slate-400">
      {t("controlTower.trace.okQty")}
    </div>
    <div className="font-bold text-slate-900">
      {formatNumber(displayOkQty)}
    </div>
  </div>

  <div className="rounded-xl bg-white px-2 py-1">
    <div className="text-slate-400">
      {t("controlTower.actions.ngQty")}
    </div>
    <div className="font-bold text-red-600">
      {formatNumber(displayNgQty)}
    </div>
  </div>
</div>

      {hasProduct ? (
        <div className="mt-2 rounded-xl bg-white px-2 py-1">
          <div className="text-slate-400">
            {t("controlTower.totalQty")}
          </div>
          <div className="font-bold text-slate-900">
            {formatNumber(action.productOutputQty)}
          </div>
        </div>
      ) : null}

      <div className="mt-2 text-xs text-slate-600">
        {t("controlTower.actions.owner")}:{" "}
        {t("controlTower.actionOwnerShiftSupervisor")} ({action.plantId})
      </div>

      <div className="text-xs text-slate-600">
        {t("controlTower.actions.nextStep")}:{" "}
        {hasProduct
          ? t("controlTower.actionNextStepProductProcessOperatorTrace")
          : t("controlTower.actionNextStepProcessDeviation")}
      </div>
    </>
  );
}