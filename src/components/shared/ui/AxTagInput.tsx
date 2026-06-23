"use client";

import { useMemo, useState } from "react";

export type AxTagInputOption = {
  value: string;
  label: string;
};

type AxTagInputProps = {
  value: string[];
  options: AxTagInputOption[];
  placeholder: string;
  addLabel: string;
  disabled?: boolean;
  allowCustom?: boolean;
  singleSelect?: boolean;
  onChange: (nextValue: string[]) => void;
  dropdownClassName?: string;
  dropdownPlacement?: "top" | "bottom";
  density?: "default" | "inline";
  hideOptionValue?: boolean;
};

function normalizeTagValue(value: string): string {
  return value.trim();
}

function dedupeTagValues(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = normalizeTagValue(value);
    const key = normalized.toLowerCase();

    if (!normalized || seen.has(key)) continue;

    seen.add(key);
    result.push(normalized);
  }

  return result;
}

export function AxTagInput({
  value,
  options,
  placeholder,
  addLabel,
  disabled = false,
  allowCustom = true,
  singleSelect = false,
  onChange,
  dropdownClassName = "max-h-56",
  dropdownPlacement = "bottom",
  density = "default",
  hideOptionValue = false,
}: AxTagInputProps) {
  const [draft, setDraft] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const isInline = density === "inline";

  const selectedValues = useMemo(() => {
    return dedupeTagValues(value);
  }, [value]);

  const optionLabelByValue = useMemo(() => {
    return new Map(
      options.map((option) => [
        option.value.trim().toLowerCase(),
        option.label,
      ]),
    );
  }, [options]);

  function getDisplayLabel(value: string): string {
    return optionLabelByValue.get(value.trim().toLowerCase()) ?? value;
  }
  const filteredOptions = useMemo(() => {
    const normalizedDraft = draft.trim().toLowerCase();

    return options
      .filter((option) => {
        const isSelected = selectedValues.some(
          (selected) => selected.toLowerCase() === option.value.toLowerCase(),
        );

        const matches =
          !normalizedDraft ||
          option.value.toLowerCase().includes(normalizedDraft) ||
          option.label.toLowerCase().includes(normalizedDraft);

        return !isSelected && matches;
      })
      .slice(0, 999);
  }, [draft, options, selectedValues]);

  function commitValue(rawValue: string): void {
    if (disabled) return;

    const normalized = normalizeTagValue(rawValue);
    if (!normalized) return;

    const nextValues = singleSelect
      ? [normalized]
      : dedupeTagValues([...selectedValues, normalized]);

    onChange(nextValues);
    setDraft("");
  }

  function removeValue(target: string): void {
    if (disabled) return;

    onChange(selectedValues.filter((item) => item !== target));
  }

  const showDropdown =
    !disabled &&
    isFocused &&
    (filteredOptions.length > 0 || (allowCustom && draft.trim().length > 0));

  return (
    <div className="relative min-w-0">
      <div
        className={[
          isInline ? "rounded-xl px-2 py-1" : "rounded-2xl px-3.5 py-3",
          "border transition",
          disabled
            ? "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60"
            : "border-slate-200 bg-white focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-950/40",
        ].join(" ")}
      >
        <div
          className={[
            "min-w-0 gap-2",
            isInline ? "flex items-center overflow-hidden" : "flex flex-wrap",
          ].join(" ")}
        >
          {selectedValues.map((item) => (
            <span
              key={item}
              className={[
                "inline-flex max-w-full items-center border border-blue-200 bg-blue-50 text-xs font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300",
                isInline
                  ? "gap-1 rounded-lg px-2 py-0.5"
                  : "gap-2 rounded-2xl px-3 py-1.5",
              ].join(" ")}
            >
              <span
                className={
                  isInline ? "max-w-[92px] truncate" : "max-w-[160px] truncate"
                }
                title={item}
              >
                {getDisplayLabel(item)}
              </span>

              <button
                type="button"
                disabled={disabled}
                onClick={() => removeValue(item)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-blue-600 transition hover:bg-blue-100 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-300 dark:hover:bg-blue-900/40 dark:hover:text-blue-200"
              >
                ×
              </button>
            </span>
          ))}

          <input
            type="text"
            value={draft}
            disabled={disabled}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              window.setTimeout(() => {
                setIsFocused(false);
              }, 120);
            }}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commitValue(draft);
              }

              if (event.key === "," || event.key === "Tab") {
                if (draft.trim()) {
                  event.preventDefault();
                  commitValue(draft);
                }
              }

              if (
                event.key === "Backspace" &&
                !draft.trim() &&
                selectedValues.length > 0
              ) {
                event.preventDefault();
                removeValue(selectedValues[selectedValues.length - 1]);
              }
            }}
            className={[
              isInline
                ? selectedValues.length > 0
                  ? "min-w-[24px] py-0 text-xs"
                  : "min-w-[72px] py-0 text-xs"
                : selectedValues.length > 0
                  ? "min-w-[40px] py-1 text-sm"
                  : "min-w-[160px] py-1 text-sm",
              "flex-1 bg-transparent px-1 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500",
            ].join(" ")}
            placeholder={selectedValues.length === 0 ? placeholder : ""}
          />
        </div>
      </div>

      {showDropdown ? (
        <div
          className={[
            dropdownPlacement === "top"
              ? "absolute left-0 right-0 bottom-full z-[999] mb-2 overflow-auto rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900"
              : "absolute left-0 right-0 top-full z-[999] mt-2 overflow-auto rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900",
            dropdownClassName,
          ].join(" ")}
        >
          {allowCustom && draft.trim() ? (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => commitValue(draft)}
              className="flex w-full items-center justify-between px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
            >
              <span className="min-w-0 truncate">{draft.trim()}</span>
              <span className="text-xs text-slate-400">{addLabel}</span>
            </button>
          ) : null}

          {filteredOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => commitValue(option.value)}
              className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
            >
              <span className="min-w-0 truncate">{option.label}</span>
              {!hideOptionValue && option.value !== option.label ? (
                <span
                  className="max-w-[120px] shrink-0 truncate text-right text-xs text-slate-400"
                  title={option.value}
                >
                  {option.value}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
