type Props = {
  t: (key: string) => string;
};

export function ValidationGuideCard({
  t,
}: Props) {
  return (
    <details className="mb-3 rounded-[18px] border border-blue-100 bg-white/95 p-3 shadow-sm">
      <summary className="cursor-pointer text-[12px] font-black text-slate-900">
        {t("controlTower.validationGuide")}
      </summary>

      <div className="mt-3 space-y-3 text-xs text-slate-600">
        <div>
          <div className="font-bold text-slate-900">
            {t("controlTower.validationStep1Title")}
          </div>
          <div className="mt-1">
            {t("controlTower.validationStep1Description")}
          </div>
        </div>

        <div>
          <div className="font-bold text-slate-900">
            {t("controlTower.validationStep2Title")}
          </div>
          <div className="mt-1">
            {t("controlTower.validationStep2Description")}
          </div>
        </div>

        <div>
          <div className="font-bold text-slate-900">
            {t("controlTower.validationStep3Title")}
          </div>
          <div className="mt-1">
            {t("controlTower.validationStep3Description")}
          </div>
        </div>

        <div>
          <div className="font-bold text-slate-900">
            {t("controlTower.validationStep4Title")}
          </div>
          <div className="mt-1">
            {t("controlTower.validationStep4Description")}
          </div>
        </div>

        <div>
          <div className="font-bold text-slate-900">
            {t("controlTower.validationStep5Title")}
          </div>
          <div className="mt-1">
            {t("controlTower.validationStep5Description")}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
          <div className="font-bold">
            {t("controlTower.howComputed")}
          </div>

          <div className="mt-1">
            {t("controlTower.formulaQuality")}
          </div>
        </div>
      </div>
    </details>
  );
}