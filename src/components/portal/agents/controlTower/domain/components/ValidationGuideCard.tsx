"use client";

import { useState } from "react";

type Props = {
  t: (key: string) => string;
};

export function ValidationGuideCard({ t }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
<button
  type="button"
  onClick={() => setOpen(true)}
  className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 shadow-sm hover:bg-blue-50"
>
  ? {t("controlTower.validationGuide")}
</button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4">
          <div className="w-full max-w-[560px] rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-base font-black text-slate-950">
                {t("controlTower.validationGuide")}
              </h2>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100"
              >
                {t("common.close")}
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <GuideStep
                title={t("controlTower.validationStep1Title")}
                description={t("controlTower.validationStep1Description")}
              />
              <GuideStep
                title={t("controlTower.validationStep2Title")}
                description={t("controlTower.validationStep2Description")}
              />
              <GuideStep
                title={t("controlTower.validationStep3Title")}
                description={t("controlTower.validationStep3Description")}
              />
              <GuideStep
                title={t("controlTower.validationStep4Title")}
                description={t("controlTower.validationStep4Description")}
              />
              <GuideStep
                title={t("controlTower.validationStep5Title")}
                description={t("controlTower.validationStep5Description")}
              />

              <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <div className="font-bold">
                  {t("controlTower.howComputed")}
                </div>
                <div className="mt-1">
                  {t("controlTower.formulaQuality")}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function GuideStep({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <div className="font-bold text-slate-900">{title}</div>
      <div className="mt-1">{description}</div>
    </div>
  );
}