import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { ReactNode } from "react";
import { normalizeOutletRecord } from "./outletMdmAdapter";
import {
  COUNTRY_OPTIONS,
  GENDER_REQUIREMENT_OPTIONS,
  LOCATION_STATUS_OPTIONS,
  OUTLET_SKILL_OPTIONS,
  TIMEZONE_OPTIONS,
} from "./outletMdmOptions";
import type {
  CountryCode,
  GenderRequirementCode,
  LocationRecordStatus,
  OutletFormModalProps,
  OutletLocationRecord,
  TimeZoneCode,
} from "./outletMdmTypes";
import { MdmSkillsTagInput } from "../shared/MdmSkillsTagInput";
import { OutletCoverageRequirementsSection } from "./OutletCoverageRequirementsSection";

const inputClassName =
  "h-12 w-full rounded-2xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950/40";

const textareaClassName =
  "w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950/40";

const sectionCardClassName =
  "rounded-[24px] border border-slate-200/70 bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.05)] dark:border-slate-800 dark:bg-slate-950 sm:rounded-3xl sm:p-5";

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
      {children}
    </span>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      {subtitle ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

function FieldShell({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="flex flex-col gap-2 rounded-2xl bg-slate-50/70 p-3 dark:bg-slate-900/40">
      <div className="flex items-center justify-between gap-3">
        <FieldLabel>{label}</FieldLabel>

        {hint ? (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {hint}
          </span>
        ) : null}
      </div>

      {children}
    </label>
  );
}

function splitTextInput(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseOptionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeTag(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function dedupeTags(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = normalizeTag(value);
    if (!normalized) continue;

    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(normalized);
  }

  return result;
}

function TagInput({
  value,
  suggestions = [],
  placeholder,
  tone = "blue",
  onChange,
}: {
  value: string;
  suggestions?: string[];
  placeholder: string;
  tone?: "blue" | "violet" | "slate";
  onChange: (nextValue: string) => void;
}) {
  const [draft, setDraft] = useState("");

  const tags = useMemo(() => dedupeTags(splitTextInput(value)), [value]);

  const filteredSuggestions = useMemo(() => {
    const q = draft.trim().toLowerCase();

    return suggestions
      .filter((suggestion) => {
        const exists = tags.some(
          (tag) => tag.toLowerCase() === suggestion.toLowerCase()
        );

        if (exists) return false;
        if (!q) return true;

        return suggestion.toLowerCase().includes(q);
      })
      .slice(0, 6);
  }, [draft, suggestions, tags]);

  const chipClass =
    tone === "violet"
      ? "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300"
      : tone === "slate"
        ? "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
        : "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300";

  function commit(rawValue: string): void {
    const normalized = normalizeTag(rawValue);
    if (!normalized) return;

    const nextTags = dedupeTags([...tags, normalized]);
    onChange(nextTags.join(", "));
    setDraft("");
  }

  function remove(target: string): void {
    const nextTags = tags.filter((tag) => tag !== target);
    onChange(nextTags.join(", "));
  }

  return (
    <div className="space-y-2">
      <div className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-950/40">
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-1.5 text-xs font-medium ${chipClass}`}
            >
              <span>{tag}</span>
              <button
                type="button"
                onClick={() => remove(tag)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full opacity-70 transition hover:bg-white/70 hover:opacity-100"
              >
                ×
              </button>
            </span>
          ))}

          <input
            type="text"
            value={draft}
            onChange={(event) => {
              const nextDraft = event.target.value;

              if (nextDraft.includes(",")) {
                const nextTags = dedupeTags([
                  ...tags,
                  ...splitTextInput(nextDraft),
                ]);
                onChange(nextTags.join(", "));
                setDraft("");
                return;
              }

              setDraft(nextDraft);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                commit(draft);
              }

              if (event.key === "," || event.key === "Tab") {
                if (draft.trim()) {
                  event.preventDefault();
                  commit(draft);
                }
              }

              if (event.key === "Backspace" && !draft.trim() && tags.length > 0) {
                event.preventDefault();
                remove(tags[tags.length - 1]);
              }
            }}
            className="min-w-[180px] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
            placeholder={tags.length === 0 ? placeholder : ""}
          />
        </div>
      </div>

      {filteredSuggestions.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {filteredSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => commit(suggestion)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              + {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function OutletFormModal({
  open,
  mode,
  outlet,
  onClose,
  onSave,
}: OutletFormModalProps) {
  const { t } = useI18n();

  const initialRecord = useMemo(() => normalizeOutletRecord(outlet), [outlet]);

  const [form, setForm] = useState<OutletLocationRecord>(() => initialRecord);
  const [aliasText, setAliasText] = useState(() =>
    initialRecord.search_aliases.join(", ")
  );
  const [requiredSkillsText, setRequiredSkillsText] = useState(() =>
    (initialRecord.required_skills ?? []).join(", ")
  );
  const [operatingSlotsText, setOperatingSlotsText] = useState(() =>
    (initialRecord.operating_slots ?? []).join(", ")
  );
  const [rawRequirementText, setRawRequirementText] = useState(() =>
    (initialRecord.raw_requirement_notes ?? []).join(", ")
  );
  if (!open) return null;

  const title =
    mode === "create"
      ? t("scheduler.mdm.outlets.modal.createTitle")
      : t("scheduler.mdm.outlets.modal.editTitle");

  const updateField = <K extends keyof OutletLocationRecord>(
    key: K,
    value: OutletLocationRecord[K]
  ) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleSave = () => {
const requiredSkills = splitTextInput(requiredSkillsText);

const normalizedOperatingDays = (
  form.operating_days ?? []
).map((day) => day.trim().toUpperCase());

const nextPayload: OutletLocationRecord = {
  ...form,

  entity_type: "LOCATION",

  location_name_raw:
    form.location_name_raw || form.location_label,

  search_aliases: splitTextInput(aliasText),

  required_skills: requiredSkills,

  required_skill:
    requiredSkills[0] ?? form.required_skill ?? "",

  operating_slots:
    splitTextInput(operatingSlotsText),

  raw_requirement_notes:
    splitTextInput(rawRequirementText),

  /* =====================================================
     NEW ADDITIVE COVERAGE MODEL
     ===================================================== */

  coverage_requirements:
    form.coverage_requirements &&
    form.coverage_requirements.length > 0
      ? form.coverage_requirements
      : form.operating_start_time &&
          form.operating_end_time
        ? [
            {
              coverage_id: [
                requiredSkills[0] ?? "GEN",
                normalizedOperatingDays.join("_") || "ALL",
                form.operating_start_time.replace(":", ""),
                form.operating_end_time.replace(":", ""),
              ].join("_"),

              operating_start_time:
                form.operating_start_time,

              operating_end_time:
                form.operating_end_time,

              operating_days:
                normalizedOperatingDays as (
                  | "MON"
                  | "TUE"
                  | "WED"
                  | "THU"
                  | "FRI"
                  | "SAT"
                  | "SUN"
                )[],

              required_skill:
                (requiredSkills[0] ??
                  form.required_skill ??
                  "GEN") as string,

              required_workers:
                String(form.required_workers ?? ""),

              gender_requirement:
                form.gender_requirement ?? "ANY",

              record_status:
                form.record_status,
            },
          ]
        : undefined,

  coverage_updated_at:
    new Date().toISOString(),

  coverage_updated_by: "mdm_ui",

  updated_at:
    new Date().toISOString(),
};
if (!form.location_id.trim() || !form.location_label.trim()) {
  console.error("[OutletFormModal/save] Missing outlet id/name", form);
  return;
}
console.log(
  "[OutletFormModal/save]",
  JSON.stringify(nextPayload, null, 2)
);
    onSave(nextPayload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 px-0 py-0 backdrop-blur-[2px] sm:items-center sm:px-4 sm:py-6">
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden rounded-none bg-white shadow-none dark:bg-slate-950 sm:h-[min(90vh,860px)] sm:max-w-5xl sm:rounded-[28px] sm:border sm:border-slate-200 sm:shadow-[0_24px_80px_rgba(15,23,42,0.28)] dark:sm:border-slate-800">
        <div className="relative border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:py-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500" />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
                  {t("scheduler.mdm.outlets.modal.eyebrow")}
                </span>

                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                  {form.record_status}
                </span>
              </div>

              <h2 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:mt-3 sm:text-2xl">
                {mode === "create" ? title : form.location_label || title}
              </h2>

              <p className="mt-1 pr-8 text-sm leading-5 text-slate-500 dark:text-slate-400 sm:pr-0">
                {t("scheduler.mdm.outlets.modal.subtitle")}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label={t("scheduler.mdm.outlets.modal.close")}
              title={t("scheduler.mdm.outlets.modal.close")}
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
          <div className="grid gap-4 sm:gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-4 sm:space-y-6">
  <OutletCoverageRequirementsSection
    rows={form.coverage_requirements}
    t={t}
    sectionCardClassName={sectionCardClassName}
  />
              <section className={sectionCardClassName}>
                <SectionHeader title={t("scheduler.mdm.outlets.sections.basic")} />

                <div className="grid gap-4 md:grid-cols-2">
                  <FieldShell label={t("scheduler.mdm.outlets.fields.outletName")}>
                    <input
                      className={inputClassName}
                      value={form.location_label}
                      onChange={(event) =>
                        updateField("location_label", event.target.value)
                      }
                    />
                  </FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.outletId")}>
                    <input
                      className={inputClassName}
                      value={form.location_id}
                      onChange={(event) =>
                        updateField("location_id", event.target.value)
                      }
                      disabled={mode === "edit"}
                    />
                  </FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.status")}>
                    <select
                      className={inputClassName}
                      value={form.record_status}
                      onChange={(event) =>
                        updateField(
                          "record_status",
                          event.target.value as LocationRecordStatus
                        )
                      }
                    >
                      {LOCATION_STATUS_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {t(option.labelKey)}
                        </option>
                      ))}
                    </select>
                  </FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.rawName")}>
                    <input
                      className={inputClassName}
                      value={form.location_name_raw ?? ""}
                      onChange={(event) =>
                        updateField("location_name_raw", event.target.value)
                      }
                    />
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName}>
                <SectionHeader title={t("scheduler.mdm.outlets.sections.location")} />

                <div className="grid gap-4 md:grid-cols-2">
                  <FieldShell label={t("scheduler.mdm.outlets.fields.country")}>
                    <select
                      className={inputClassName}
                      value={form.country_code}
                      onChange={(event) =>
                        updateField("country_code", event.target.value as CountryCode)
                      }
                    >
                      {COUNTRY_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {t(option.labelKey)}
                        </option>
                      ))}
                    </select>
                  </FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.timeZone")}>
                    <select
                      className={inputClassName}
                      value={form.time_zone}
                      onChange={(event) =>
                        updateField("time_zone", event.target.value as TimeZoneCode)
                      }
                    >
                      {TIMEZONE_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {t(option.labelKey)}
                        </option>
                      ))}
                    </select>
                  </FieldShell>
<div className="md:col-span-2">
  <FieldShell label={t("scheduler.mdm.outlets.fields.address")}>
    <textarea
      className={`${textareaClassName} min-h-24`}
      value={form.address ?? ""}
      onChange={(event) => updateField("address", event.target.value)}
      placeholder={t("scheduler.mdm.outlets.placeholders.address")}
    />
  </FieldShell>
</div>
                  <FieldShell label={t("scheduler.mdm.outlets.fields.postalCode")}>
                    <input
                      className={inputClassName}
                      value={form.postal_district_code ?? ""}
                      onChange={(event) =>
                        updateField("postal_district_code", event.target.value)
                      }
                    />
                  </FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.postalLabel")}>
                    <input
                      className={inputClassName}
                      value={form.postal_district_label ?? ""}
                      onChange={(event) =>
                        updateField("postal_district_label", event.target.value)
                      }
                    />
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName}>
                <SectionHeader title={t("scheduler.mdm.outlets.sections.operating")} />

                <div className="grid gap-4 md:grid-cols-2">
<FieldShell label={t("scheduler.mdm.outlets.fields.operatingDays")}>
  <input
    className={inputClassName}
    value={(form.operating_days ?? []).join(", ")}
    onChange={(event) =>
      updateField("operating_days", splitTextInput(event.target.value))
    }
    placeholder={t("scheduler.mdm.outlets.placeholders.operatingDays")}
  />
</FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.startTime")}>
                    <input
                      className={inputClassName}
                      value={form.operating_start_time ?? ""}
                      onChange={(event) =>
                        updateField("operating_start_time", event.target.value)
                      }
                      placeholder={t("scheduler.mdm.outlets.placeholders.startTime")}
                    />
                  </FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.endTime")}>
                    <input
                      className={inputClassName}
                      value={form.operating_end_time ?? ""}
                      onChange={(event) =>
                        updateField("operating_end_time", event.target.value)
                      }
                      placeholder={t("scheduler.mdm.outlets.placeholders.endTime")}
                    />
                  </FieldShell>
                </div>

                <div className="mt-4">
                  <FieldShell label={t("scheduler.mdm.outlets.fields.operatingSlots")}>
                    <TagInput
                      value={operatingSlotsText}
                      onChange={setOperatingSlotsText}
                      placeholder={t("scheduler.mdm.outlets.placeholders.operatingSlots")}
                      suggestions={["Lunch", "Dinner", "Late shift", "Breakfast"]}
                      tone="slate"
                    />
                  </FieldShell>
                </div>
              </section>
            </div>

            <div className="space-y-4 sm:space-y-6">
              <section className={sectionCardClassName}>
<SectionHeader
  title={t("scheduler.mdm.outlets.sections.requirement")}
  subtitle={t("scheduler.mdm.outlets.sections.requirementSubtitleMatching")}
/>

                <div className="grid gap-4">
                  <FieldShell label={t("scheduler.mdm.outlets.fields.requiredWorkers")}>
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      className={inputClassName}
                      value={form.required_workers ?? ""}
                      onChange={(event) =>
                        updateField(
                          "required_workers",
                          parseOptionalNumber(event.target.value)
                        )
                      }
                    />
                  </FieldShell>

<FieldShell
  label={t("scheduler.mdm.outlets.fields.requiredSkills")}
  hint={t("scheduler.mdm.outlets.hints.skillsImproveMatching")}
>
  <MdmSkillsTagInput
    value={requiredSkillsText}
    onChange={setRequiredSkillsText}
    suggestions={OUTLET_SKILL_OPTIONS.map((option) => ({
      code: option.code,
      label: t(option.labelKey),
    }))}
    placeholder={t("scheduler.mdm.outlets.placeholders.typeSkill")}
    addAnotherPlaceholder={t(
      "scheduler.mdm.outlets.placeholders.addAnotherSkill"
    )}
    addLabel={t("scheduler.mdm.outlets.add")}
    helpText={t("scheduler.mdm.outlets.help.skills")}
    removeItemAria={(item) =>
      t("scheduler.mdm.outlets.removeItemAria", { item })
    }
  />
</FieldShell>

                  <FieldShell label={t("scheduler.mdm.outlets.fields.genderRequirement")}>
                    <select
                      className={inputClassName}
                      value={form.gender_requirement ?? "ANY"}
                      onChange={(event) =>
                        updateField(
                          "gender_requirement",
                          event.target.value as GenderRequirementCode
                        )
                      }
                    >
                      {GENDER_REQUIREMENT_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {t(option.labelKey)}
                        </option>
                      ))}
                    </select>
                  </FieldShell>

                  <FieldShell
                    label={t("scheduler.mdm.outlets.fields.rawRequirementNotes")}
                  >
                    <textarea
                      className={`${textareaClassName} min-h-24`}
                      value={rawRequirementText}
                      onChange={(event) => setRawRequirementText(event.target.value)}
                      placeholder={t(
                        "scheduler.mdm.outlets.placeholders.rawRequirementNotes"
                      )}
                    />
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName}>
                <SectionHeader title={t("scheduler.mdm.outlets.sections.alias")} />

                <FieldShell label={t("scheduler.mdm.outlets.fields.searchAliases")}>
<TagInput
  value={aliasText}
  onChange={setAliasText}
  placeholder={t("scheduler.mdm.outlets.placeholders.searchAliases")}
  suggestions={Array.from(
    new Set([form.location_label, form.location_id].filter(Boolean))
  )}
  tone="blue"
/>
                </FieldShell>
              </section>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {mode === "create"
                ? t("scheduler.mdm.outlets.modal.createTitle")
                : t("scheduler.mdm.outlets.modal.editTitle")}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
              <button
                type="button"
                onClick={onClose}
                className="h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t("scheduler.mdm.outlets.modal.cancel")}
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="h-12 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-md transition hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg"
              >
                {t("scheduler.mdm.outlets.modal.save")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}