import { useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type { ReactNode } from "react";
import { normalizeOutletRecord } from "./outletMdmAdapter";
import {
  COUNTRY_OPTIONS,
  LOCATION_STATUS_OPTIONS,
  TIMEZONE_OPTIONS,
} from "./outletMdmOptions";
import type {
  CountryCode,
  LocationRecordStatus,
  OutletFormModalProps,
  OutletLocationRecord,
  TimeZoneCode,
} from "./outletMdmTypes";

const inputClassName =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100 disabled:bg-slate-50 disabled:text-slate-500";

const labelClassName =
  "text-xs font-semibold uppercase tracking-wide text-slate-500";

const sectionCardClassName =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm";

function FieldLabel({ children }: { children: ReactNode }) {
  return <label className={labelClassName}>{children}</label>;
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
    </div>
  );
}

function FieldShell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <FieldLabel>{label}</FieldLabel>
      {children}
    </div>
  );
}

function splitTextInput(value: string): string[] {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function parseOptionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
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

    const nextPayload: OutletLocationRecord = {
      ...form,
      entity_type: "LOCATION",
      location_name_raw: form.location_name_raw || form.location_label,
      search_aliases: splitTextInput(aliasText),
      required_skills: requiredSkills,
      required_skill: requiredSkills[0] ?? form.required_skill ?? "",
      updated_at: new Date().toISOString(),
    };

    onSave(nextPayload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 sm:items-center sm:p-6">
      <div className="flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-slate-50 shadow-2xl sm:h-[86vh] sm:rounded-3xl">
        <div className="flex shrink-0 items-start justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t("scheduler.mdm.outlets.modal.eyebrow")}
            </p>
            <h2 className="mt-1 text-lg font-bold text-slate-950">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("scheduler.mdm.outlets.modal.subtitle")}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            {t("scheduler.mdm.outlets.modal.close")}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="grid gap-4">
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
                <FieldShell label={t("scheduler.mdm.outlets.fields.address")}>
                  <input
                    className={inputClassName}
                    value={form.address ?? ""}
                    onChange={(event) => updateField("address", event.target.value)}
                  />
                </FieldShell>

                <FieldShell label={t("scheduler.mdm.outlets.fields.operatingDays")}>
                  <input
                    className={inputClassName}
                    value={form.operating_days ?? ""}
                    onChange={(event) =>
                      updateField("operating_days", event.target.value)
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
            </section>

            <section className={sectionCardClassName}>
              <SectionHeader title={t("scheduler.mdm.outlets.sections.requirement")} />

              <div className="grid gap-4 md:grid-cols-2">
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

                <FieldShell label={t("scheduler.mdm.outlets.fields.requiredSkills")}>
                  <input
                    className={inputClassName}
                    value={requiredSkillsText}
                    onChange={(event) =>
                      setRequiredSkillsText(event.target.value)
                    }
                    placeholder={t("scheduler.mdm.outlets.placeholders.requiredSkills")}
                  />
                </FieldShell>

                <FieldShell label={t("scheduler.mdm.outlets.fields.genderRequirement")}>
                  <input
                    className={inputClassName}
                    value={form.gender_requirement ?? ""}
                    onChange={(event) =>
                      updateField("gender_requirement", event.target.value)
                    }
                    placeholder={t(
                      "scheduler.mdm.outlets.placeholders.genderRequirement"
                    )}
                  />
                </FieldShell>
              </div>
            </section>

            <section className={sectionCardClassName}>
              <SectionHeader title={t("scheduler.mdm.outlets.sections.alias")} />

              <FieldShell label={t("scheduler.mdm.outlets.fields.searchAliases")}>
                <textarea
                  className={`${inputClassName} min-h-24`}
                  value={aliasText}
                  onChange={(event) => setAliasText(event.target.value)}
                />
              </FieldShell>
            </section>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm"
          >
            {t("scheduler.mdm.outlets.modal.cancel")}
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="rounded-xl bg-slate-950 px-4 py-2 text-sm text-white"
          >
            {t("scheduler.mdm.outlets.modal.save")}
          </button>
        </div>
      </div>
    </div>
  );
}