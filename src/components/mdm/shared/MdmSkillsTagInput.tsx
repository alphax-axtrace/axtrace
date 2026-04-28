"use client";

import { useMemo, useState } from "react";

export type MdmSkillSuggestion = {
  code: string;
  label: string;
};

type MdmSkillsTagInputProps = {
  value: string;
  suggestions: MdmSkillSuggestion[];
  placeholder: string;
  addAnotherPlaceholder: string;
  addLabel: string;
  helpText?: string;
  removeItemAria: (item: string) => string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
};

function parseCommaSeparatedList(input: string): string[] {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function dedupeSkills(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = value.trim().toUpperCase();
    if (!normalized) continue;

    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

export function MdmSkillsTagInput({
  value,
  suggestions,
  placeholder,
  addAnotherPlaceholder,
  addLabel,
  helpText,
  removeItemAria,
  disabled = false,
  onChange,
}: MdmSkillsTagInputProps) {
  const [draft, setDraft] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const skills = useMemo(() => {
    return dedupeSkills(parseCommaSeparatedList(value));
  }, [value]);

  const filteredSuggestions = useMemo(() => {
    const q = draft.trim().toLowerCase();

    if (!q) {
      return suggestions
        .filter((suggestion) => !skills.includes(suggestion.code))
        .slice(0, 6);
    }

    return suggestions
      .filter((suggestion) => {
        return (
          !skills.includes(suggestion.code) &&
          (suggestion.code.toLowerCase().includes(q) ||
            suggestion.label.toLowerCase().includes(q))
        );
      })
      .slice(0, 6);
  }, [draft, skills, suggestions]);

  function commitSkill(rawValue: string): void {
    const normalized = rawValue.trim().toUpperCase();
    if (!normalized) return;

    const nextSkills = dedupeSkills([...skills, normalized]);
    onChange(nextSkills.join(", "));
    setDraft("");
  }

  function removeSkill(target: string): void {
    onChange(skills.filter((skill) => skill !== target).join(", "));
  }

  const showDropdown =
    !disabled &&
    isFocused &&
    (filteredSuggestions.length > 0 || draft.trim().length > 0);

  return (
    <div className="space-y-3">
      <div className="relative">
        <div
          className={[
            "rounded-2xl border px-3.5 py-3 transition",
            disabled
              ? "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60"
              : "border-slate-200 bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-950/40",
          ].join(" ")}
        >
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => {
              const suggestion = suggestions.find((item) => item.code === skill);
              const label = suggestion?.label ?? skill;

              return (
                <span
                  key={skill}
                  className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300"
                >
                  <span>{label}</span>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => removeSkill(skill)}
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-violet-600 transition hover:bg-violet-100 hover:text-violet-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-violet-300 dark:hover:bg-violet-900/40 dark:hover:text-violet-200"
                    aria-label={removeItemAria(label)}
                  >
                    ×
                  </button>
                </span>
              );
            })}

            <input
              type="text"
              value={draft}
              disabled={disabled}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setIsFocused(false), 120);
              }}
              onChange={(event) => {
                const nextDraft = event.target.value;

                if (!disabled && nextDraft.includes(",")) {
                  const nextSkills = dedupeSkills([
                    ...skills,
                    ...parseCommaSeparatedList(nextDraft),
                  ]);
                  onChange(nextSkills.join(", "));
                  setDraft("");
                  return;
                }

                setDraft(nextDraft);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitSkill(draft);
                }

                if (event.key === "," || event.key === "Tab") {
                  if (draft.trim()) {
                    event.preventDefault();
                    commitSkill(draft);
                  }
                }

                if (
                  event.key === "Backspace" &&
                  !draft.trim() &&
                  skills.length > 0
                ) {
                  event.preventDefault();
                  removeSkill(skills[skills.length - 1]);
                }
              }}
              className="min-w-[180px] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
              placeholder={skills.length === 0 ? placeholder : addAnotherPlaceholder}
            />
          </div>
        </div>

        {showDropdown ? (
          <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {draft.trim() ? (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitSkill(draft)}
                className="flex w-full items-center justify-between px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-violet-50 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-violet-950/30 dark:hover:text-violet-300"
              >
                <span>{draft.trim()}</span>
                <span className="text-xs text-slate-400">{addLabel}</span>
              </button>
            ) : null}

            {filteredSuggestions.map((suggestion) => (
              <button
                key={suggestion.code}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitSkill(suggestion.code)}
                className="flex w-full items-center justify-between px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-violet-50 hover:text-violet-700 dark:text-slate-300 dark:hover:bg-violet-950/30 dark:hover:text-violet-300"
              >
                <span>{suggestion.label}</span>
                <span className="text-xs font-medium text-slate-400">
                  {suggestion.code}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {helpText ? (
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {helpText}
        </div>
      ) : null}
    </div>
  );
}