"use client";

import { useState } from "react";
import AxModal from "@/components/shared/ui/AxModal";

export type OeeValidationGuideStep = {
  title: string;
  description: string;
};

type Props = {
  buttonLabel: string;
  title: string;
  closeLabel: string;
  steps: OeeValidationGuideStep[];
  footerTitle?: string;
  footerDescription?: string;
};

export function OeeValidationGuideCard({
  buttonLabel,
  title,
  closeLabel,
  steps,
  footerTitle,
  footerDescription,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-blue-100 bg-white px-2.5 py-1.5 text-[11px] font-bold text-blue-700 shadow-sm hover:bg-blue-50 sm:px-3 sm:text-xs"
      >
        ? {buttonLabel}
      </button>

      <AxModal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        closeLabel={closeLabel}
        maxWidthClassName="max-w-xl"
      >
        <div className="space-y-4">
          {steps.map((step) => (
            <GuideStepView
              key={step.title}
              title={step.title}
              description={step.description}
            />
          ))}

          {footerTitle || footerDescription ? (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-3 text-sm text-emerald-800">
              {footerTitle ? (
                <div className="font-bold">{footerTitle}</div>
              ) : null}

              {footerDescription ? (
                <div className="mt-1">{footerDescription}</div>
              ) : null}
            </div>
          ) : null}
        </div>
      </AxModal>
    </>
  );
}

function GuideStepView({ title, description }: OeeValidationGuideStep) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="font-bold text-slate-900">{title}</div>

      <div className="mt-1 text-sm text-slate-600">{description}</div>
    </div>
  );
}
