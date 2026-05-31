/* ======================================================================
   src/components/shared/ui/AxComposer.tsx
   ====================================================================== */

"use client";

import { useState } from "react";

import {
  axPrimaryButtonClass,
  axSuccessButtonClass,
  axTextareaClass,
} from "./axResponsive";

type Props = {
  title: string;
  placeholder: string;
  submitLabel: string;

  onSubmit: (value: string) => void;

  disabled?: boolean;

  variant?: "default" | "success";

  minHeightClass?: string;
};

export default function AxComposer({
  title,
  placeholder,
  submitLabel,
  onSubmit,
  disabled = false,
  variant = "default",
  minHeightClass = "min-h-[120px]",
}: Props) {
  const [value, setValue] = useState("");

  const canSubmit =
    !disabled &&
    value.trim().length > 0;

  function handleSubmit() {
    const trimmed = value.trim();

    if (!trimmed) {
      return;
    }

    onSubmit(trimmed);

    setValue("");
  }

  const buttonClass =
    variant === "success"
      ? axSuccessButtonClass
      : axPrimaryButtonClass;

  const panelClass =
    variant === "success"
      ? "rounded-[20px] border border-emerald-100 bg-emerald-50/40 p-3"
      : "rounded-[20px] border border-slate-200 bg-white p-3";

  const textareaClass =
    variant === "success"
      ? [
          axTextareaClass,
          minHeightClass,
          "border-emerald-200 focus:border-emerald-500",
        ].join(" ")
      : [
          axTextareaClass,
          minHeightClass,
        ].join(" ");

  return (
    <section>
      <div className="mb-2 text-sm font-bold">
        {title}
      </div>

      <div className={panelClass}>
        <textarea
          value={value}
          disabled={disabled}
          onChange={(event) =>
            setValue(event.target.value)
          }
          placeholder={placeholder}
          className={textareaClass}
        />

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className={buttonClass}
          >
            {submitLabel}
          </button>
        </div>
      </div>
    </section>
  );
}