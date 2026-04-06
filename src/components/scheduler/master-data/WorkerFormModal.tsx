"use client";

/* ======================================================================
   src/components/scheduler/master-data/WorkerFormModal.tsx

   PURPOSE
   ----------------------------------------------------------------------
   Reusable worker form modal for Add / Edit flows.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-04
   - ✅ ADD: extracted worker modal component
   - ✅ ADD: saving state support for real API integration
   - ✅ ADD: full worker profile fields for real master data alignment
   - ✅ ADD: permit type / phone / employer / payment type / school / worker code
   - ✅ ADD: preferred locations / planning label / worker display label support

   2026-04-04
   - ✅ WOW: upgrade Preferred Locations into tag input with suggestions
   - ✅ WOW: upgrade Skills into tag input
   - ✅ UX: derive preferredLocation automatically from first preferred location
   - ✅ WOW UI: enterprise worker profile editor
   - ✅ WOW UI: Notes moved to left column for better visual balance
   - ✅ KEEP: existing state contract and backend compatibility

   2026-04-05
   - ✅ REFACTOR: final simplified WOW modal
   - ✅ REFACTOR: remove redundant summary blocks
   - ✅ REFACTOR: remove worker summary and editor tips cards
   - ✅ UPGRADE: lighter visual density and cleaner hierarchy
   - ✅ UPGRADE: header metadata strip for fast scanning
   - ✅ KEEP: Worker Code hidden from UI while preserving state contract
   ====================================================================== */

import { useEffect, useMemo, useState } from "react";

export type SchedulerWorkerReliability = "good" | "warning" | "risk";

export type SchedulerWorkerRow = {
  workerId: string;
  workerCode?: string;
  workerName: string;
  employmentType: string;
  status: string;
  reliability?: SchedulerWorkerReliability;
  preferredLocation?: string;
  preferredLocations?: string[];
  preferredLanguage?: string;
  skills?: string[];
  phone?: string;
  employer?: string;
  permitType?: string;
  paymentType?: string;
  school?: string;
  planningLabel?: string;
  workerDisplayLabel?: string;
  joinDate?: string;
  endDate?: string;
  gender?: string;
  remarks?: string;
};

export type WorkerFormMode = "add" | "edit";

export type WorkerFormState = {
  workerId: string;
  workerCode: string;
  workerName: string;
  employmentType: string;
  preferredLocation: string;
  preferredLanguage: string;
  preferredLocationsInput: string;
  skillsInput: string;
  phone: string;
  employer: string;
  permitType: string;
  paymentType: string;
  school: string;
  joinDate: string;
  endDate: string;
  gender: string;
  remarks: string;
  status: string;
};

export const EMPTY_WORKER_FORM: WorkerFormState = {
  workerId: "",
  workerCode: "",
  workerName: "",
  employmentType: "Part-time",
  preferredLocation: "",
  preferredLanguage: "",
  preferredLocationsInput: "",
  skillsInput: "",
  phone: "",
  employer: "",
  permitType: "",
  paymentType: "",
  school: "",
  joinDate: "",
  endDate: "",
  gender: "",
  remarks: "",
  status: "active",
};

function parseCommaSeparatedList(input: string): string[] {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeLocationLabel(value: string): string {
  return value.trim().replace(/\s+/g, " ").toUpperCase();
}

function normalizeSkillLabel(value: string): string {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (!normalized) return "";
  return normalized
    .split(" ")
    .map((part) =>
      part.length > 0
        ? `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`
        : part
    )
    .join(" ");
}

function dedupeLocations(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = normalizeLocationLabel(value);
    if (!normalized) continue;
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
  }

  return result;
}

function dedupeSkills(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const value of values) {
    const normalized = normalizeSkillLabel(value);
    if (!normalized) continue;

    const key = normalized.toLowerCase();
    if (seen.has(key)) continue;

    seen.add(key);
    result.push(normalized);
  }

  return result;
}

function formatFieldValue(value: string): string {
  const normalized = value.trim();
  return normalized || "—";
}

const PREFERRED_LOCATION_SUGGESTIONS: string[] = [
  "BUGIS",
  "TAMPINES",
  "HOUGANG",
  "BOON KENG",
  "YISHUN",
  "BEDOK",
  "BISHAN",
  "CHAI CHEE",
  "WOODLANDS",
  "SERANGOON",
  "KAKI BUKIT",
  "MATTAR ROAD",
  "OUTRAM",
  "PAYA LEBAR",
  "PASIR RIS",
  "TOA PAYOH",
  "ANG MO KIO",
  "BUKIT MERAH",
  "BUONA VISTA",
  "SOMERSET",
];

const SKILL_SUGGESTIONS: string[] = [
  "Cashier",
  "Kitchen",
  "Service",
  "Cleaning",
  "Dishwashing",
  "Runner",
  "Barista",
  "Prep",
  "Packing",
  "Stock Replenishment",
];

export function toFormState(worker: SchedulerWorkerRow): WorkerFormState {
  const preferredLocations = dedupeLocations(worker.preferredLocations ?? []);
  const derivedPreferredLocation =
    preferredLocations.length > 0
      ? preferredLocations[0]
      : normalizeLocationLabel(worker.preferredLocation ?? "");

  const skills = dedupeSkills(worker.skills ?? []);

  return {
    workerId: worker.workerId ?? "",
    workerCode: worker.workerCode ?? "",
    workerName: worker.workerName ?? "",
    employmentType: worker.employmentType ?? "Part-time",
    preferredLocation: derivedPreferredLocation,
    preferredLanguage: worker.preferredLanguage ?? "",
    preferredLocationsInput: preferredLocations.join(", "),
    skillsInput: skills.join(", "),
    phone: worker.phone ?? "",
    employer: worker.employer ?? "",
    permitType: worker.permitType ?? "",
    paymentType: worker.paymentType ?? "",
    school: worker.school ?? "",
    joinDate: worker.joinDate ?? "",
    endDate: worker.endDate ?? "",
    gender: worker.gender ?? "",
    remarks: worker.remarks ?? "",
    status: worker.status ?? "active",
  };
}

export function buildReliabilityFromStatus(
  status: string
): SchedulerWorkerReliability {
  return status === "active" ? "good" : "risk";
}

type WorkerFormModalProps = {
  isOpen: boolean;
  mode: WorkerFormMode;
  form: WorkerFormState;
  isSaving?: boolean;
  onClose: () => void;
  onSave: () => void;
  onChange: <K extends keyof WorkerFormState>(
    key: K,
    value: WorkerFormState[K]
  ) => void;
};

type PreferredLocationsTagInputProps = {
  value: string;
  disabled?: boolean;
  onChange: (nextValue: string, primaryLocation: string) => void;
};

type SkillsTagInputProps = {
  value: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
};

function getStatusPillClass(status: string): string {
  return status === "active"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
    : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
}

function inputClassName(disabled = false): string {
  return [
    "w-full rounded-2xl border px-3.5 py-2.5 text-sm outline-none transition-all duration-150",
    "focus:border-blue-500 focus:ring-4 focus:ring-blue-100",
    "hover:border-slate-300",
    "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950/40",
    disabled
      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
      : "border-slate-200 bg-white",
  ].join(" ");
}

function sectionCardClassName(): string {
  return [
    "rounded-3xl p-5",
    "border border-slate-200/70 bg-white",
    "shadow-[0_8px_24px_rgba(15,23,42,0.05)]",
    "dark:border-slate-800 dark:bg-slate-950",
  ].join(" ");
}

function FieldLabel({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {children}
      </span>
      {hint ? (
        <span className="text-xs text-slate-400 dark:text-slate-500">{hint}</span>
      ) : null}
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="mb-4">
      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h4>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {subtitle}
      </p>
    </div>
  );
}

function FieldShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-slate-50/70 p-3 dark:bg-slate-900/40">
      {children}
    </div>
  );
}

function PreferredLocationsTagInput({
  value,
  disabled = false,
  onChange,
}: PreferredLocationsTagInputProps) {
  const [draft, setDraft] = useState("");

  const locations = useMemo(() => {
    return dedupeLocations(parseCommaSeparatedList(value));
  }, [value]);

  const filteredSuggestions = useMemo(() => {
    const normalizedDraft = normalizeLocationLabel(draft);

    if (!normalizedDraft) {
      return PREFERRED_LOCATION_SUGGESTIONS.filter(
        (suggestion) => !locations.includes(suggestion)
      ).slice(0, 8);
    }

    return PREFERRED_LOCATION_SUGGESTIONS.filter((suggestion) => {
      return (
        suggestion.includes(normalizedDraft) &&
        !locations.includes(suggestion)
      );
    }).slice(0, 8);
  }, [draft, locations]);

  useEffect(() => {
    if (!disabled && draft && draft.includes(",")) {
      const nextValues = dedupeLocations([
        ...locations,
        ...parseCommaSeparatedList(draft),
      ]);
      onChange(nextValues.join(", "), nextValues[0] ?? "");

      setTimeout(() => {
        setDraft("");
      }, 0);
    }
  }, [draft, disabled, locations, onChange]);

  function commitLocation(rawValue: string): void {
    const normalized = normalizeLocationLabel(rawValue);
    if (!normalized) return;

    const nextValues = dedupeLocations([...locations, normalized]);
    onChange(nextValues.join(", "), nextValues[0] ?? "");
    setDraft("");
  }

  function removeLocation(target: string): void {
    const nextValues = locations.filter((location) => location !== target);
    onChange(nextValues.join(", "), nextValues[0] ?? "");
  }

  return (
    <div className="space-y-3">
      <div
        className={`rounded-2xl border px-3.5 py-3 transition ${disabled
          ? "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60"
          : "border-slate-200 bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-950/40"
          }`}
      >
        <div className="flex flex-wrap gap-2">
          {locations.map((location, index) => (
            <span
              key={location}
              className="inline-flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <span>{location}</span>
              {index === 0 ? (
                <span className="rounded-lg bg-white/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:bg-slate-900/70 dark:text-blue-300">
                  Primary
                </span>
              ) : null}
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeLocation(location)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-blue-600 transition hover:bg-blue-100 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-300 dark:hover:bg-blue-900/40 dark:hover:text-blue-200"
                aria-label={`Remove ${location}`}
              >
                ×
              </button>
            </span>
          ))}

          <input
            type="text"
            value={draft}
            disabled={disabled}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitLocation(draft);
              }

              if (e.key === "," || e.key === "Tab") {
                if (draft.trim()) {
                  e.preventDefault();
                  commitLocation(draft);
                }
              }

              if (
                e.key === "Backspace" &&
                !draft.trim() &&
                locations.length > 0
              ) {
                e.preventDefault();
                removeLocation(locations[locations.length - 1]);
              }
            }}
            className="min-w-[180px] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
            placeholder={
              locations.length === 0
                ? "Type a location and press Enter"
                : "Add another location"
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {filteredSuggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => commitLocation(suggestion)}
            className="inline-flex items-center rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-900/50 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
          >
            + {suggestion}
          </button>
        ))}
      </div>

      <div className="text-xs text-slate-500 dark:text-slate-400">
        The first tag will be used as the primary preferred location for backend compatibility.
      </div>
    </div>
  );
}

function SkillsTagInput({
  value,
  disabled = false,
  onChange,
}: SkillsTagInputProps) {
  const [draft, setDraft] = useState("");

  const skills = useMemo(() => {
    return dedupeSkills(parseCommaSeparatedList(value));
  }, [value]);

  const filteredSuggestions = useMemo(() => {
    const normalizedDraft = normalizeSkillLabel(draft).toLowerCase();

    if (!normalizedDraft) {
      return SKILL_SUGGESTIONS.filter(
        (suggestion) =>
          !skills.some((skill) => skill.toLowerCase() === suggestion.toLowerCase())
      ).slice(0, 8);
    }

    return SKILL_SUGGESTIONS.filter((suggestion) => {
      return (
        suggestion.toLowerCase().includes(normalizedDraft) &&
        !skills.some((skill) => skill.toLowerCase() === suggestion.toLowerCase())
      );
    }).slice(0, 8);
  }, [draft, skills]);

  useEffect(() => {
    if (!disabled && draft && draft.includes(",")) {
      const nextValues = dedupeSkills([
        ...skills,
        ...parseCommaSeparatedList(draft),
      ]);
      onChange(nextValues.join(", "));

      setTimeout(() => {
        setDraft("");
      }, 0);
    }
  }, [draft, disabled, skills, onChange]);

  function commitSkill(rawValue: string): void {
    const normalized = normalizeSkillLabel(rawValue);
    if (!normalized) return;

    const nextValues = dedupeSkills([...skills, normalized]);
    onChange(nextValues.join(", "));
    setDraft("");
  }

  function removeSkill(target: string): void {
    const nextValues = skills.filter((skill) => skill !== target);
    onChange(nextValues.join(", "));
  }

  return (
    <div className="space-y-3">
      <div
        className={`rounded-2xl border px-3.5 py-3 transition ${disabled
          ? "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60"
          : "border-slate-200 bg-white focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:focus-within:ring-blue-950/40"
          }`}
      >
        <div className="flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300"
            >
              <span>{skill}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => removeSkill(skill)}
                className="inline-flex h-4 w-4 items-center justify-center rounded-full text-violet-600 transition hover:bg-violet-100 hover:text-violet-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-violet-300 dark:hover:bg-violet-900/40 dark:hover:text-violet-200"
                aria-label={`Remove ${skill}`}
              >
                ×
              </button>
            </span>
          ))}

          <input
            type="text"
            value={draft}
            disabled={disabled}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitSkill(draft);
              }

              if (e.key === "," || e.key === "Tab") {
                if (draft.trim()) {
                  e.preventDefault();
                  commitSkill(draft);
                }
              }

              if (
                e.key === "Backspace" &&
                !draft.trim() &&
                skills.length > 0
              ) {
                e.preventDefault();
                removeSkill(skills[skills.length - 1]);
              }
            }}
            className="min-w-[180px] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
            placeholder={
              skills.length === 0
                ? "Type a skill and press Enter"
                : "Add another skill"
            }
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {filteredSuggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={disabled}
            onClick={() => commitSkill(suggestion)}
            className="inline-flex items-center rounded-2xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-violet-900/50 dark:hover:bg-violet-950/30 dark:hover:text-violet-300"
          >
            + {suggestion}
          </button>
        ))}
      </div>

      <div className="text-xs text-slate-500 dark:text-slate-400">
        Skills improve worker-to-shift matching quality and future recommendation accuracy.
      </div>
    </div>
  );
}

export function WorkerFormModal({
  isOpen,
  mode,
  form,
  isSaving = false,
  onClose,
  onSave,
  onChange,
}: WorkerFormModalProps) {
  if (!isOpen) return null;

  const primaryLocation =
    form.preferredLocation ||
    parseCommaSeparatedList(form.preferredLocationsInput)[0] ||
    "—";

  const skillCount = dedupeSkills(parseCommaSeparatedList(form.skillsInput)).length;

  const headerMeta = [
    formatFieldValue(form.employmentType),
    form.status === "active" ? "Active" : "Inactive",
    formatFieldValue(primaryLocation),
  ].join(" • ");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-6 backdrop-blur-[2px]">
      <div className="flex h-[min(92vh,980px)] w-full max-w-5xl flex-col overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_24px_80px_rgba(15,23,42,0.28)] dark:border-slate-800 dark:bg-slate-950">
        <div className="relative border-b border-slate-200 bg-white px-6 py-5 dark:border-slate-800 dark:bg-slate-950">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500" />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
                  {mode === "add" ? "New Worker" : "Worker Profile"}
                </span>

                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusPillClass(
                    form.status
                  )}`}
                >
                  {form.status === "active" ? "Active" : "Inactive"}
                </span>
              </div>

              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {mode === "add"
                  ? "Create Worker Profile"
                  : form.workerName || "Edit Worker Profile"}
              </h3>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Structured worker master data editor for employment, matching, and communication readiness.
              </p>

              {/* <div className="mt-3 text-sm font-medium text-slate-600 dark:text-slate-400">
                {headerMeta}
              </div> */}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <section className={sectionCardClassName()}>
                <SectionHeader
                  title="Basic Info"
                  subtitle="Core worker identity and admin control."
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Worker Name</FieldLabel>
                      <input
                        type="text"
                        value={form.workerName}
                        onChange={(e) => onChange("workerName", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="Enter worker name"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel
                        hint={mode === "edit" ? "Locked in edit mode" : undefined}
                      >
                        Worker ID
                      </FieldLabel>
                      <input
                        type="text"
                        value={form.workerId}
                        onChange={(e) => onChange("workerId", e.target.value)}
                        disabled={mode === "edit" || isSaving}
                        className={inputClassName(mode === "edit" || isSaving)}
                        placeholder="Enter worker ID"
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Status</FieldLabel>
                      <select
                        value={form.status}
                        onChange={(e) => onChange("status", e.target.value)}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </label>
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName()}>
                <SectionHeader
                  title="Employment Info"
                  subtitle="Employment identity, permit, employer, and communication fields."
                />

                <div className="grid gap-4 md:grid-cols-2">
                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Employment Type</FieldLabel>
                      <select
                        value={form.employmentType}
                        onChange={(e) => onChange("employmentType", e.target.value)}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      >
                        <option value="Part-time">Part-time</option>
                        <option value="Full-time">Full-time</option>
                      </select>
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Permit Type</FieldLabel>
                      <input
                        type="text"
                        value={form.permitType}
                        onChange={(e) => onChange("permitType", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="WP / SP / EP / TWP"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Employer</FieldLabel>
                      <input
                        type="text"
                        value={form.employer}
                        onChange={(e) => onChange("employer", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="DA / IFM / IHM"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Payment Type</FieldLabel>
                      <input
                        type="text"
                        value={form.paymentType}
                        onChange={(e) => onChange("paymentType", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="Cash / Bank / Payroll"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>School</FieldLabel>
                      <input
                        type="text"
                        value={form.school}
                        onChange={(e) => onChange("school", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="AAC / LSBF / SSTC"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Phone</FieldLabel>
                      <input
                        type="text"
                        value={form.phone}
                        onChange={(e) => onChange("phone", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="+65 91234567"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Join Date</FieldLabel>
                      <input
                        type="date"
                        value={form.joinDate}
                        onChange={(e) => onChange("joinDate", e.target.value)}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>End Date</FieldLabel>
                      <input
                        type="date"
                        value={form.endDate}
                        onChange={(e) => onChange("endDate", e.target.value)}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName()}>
                <SectionHeader
                  title="Notes"
                  subtitle="Manager-only context, operational notes, or special remarks."
                />

                <label className="flex flex-col gap-2">
                  <FieldLabel hint="Visible in admin workflow only">Remarks</FieldLabel>
                  <textarea
                    value={form.remarks}
                    onChange={(e) => onChange("remarks", e.target.value)}
                    rows={8}
                    className={`${inputClassName(isSaving)} resize-none`}
                    placeholder="Add manager notes or worker remarks"
                    disabled={isSaving}
                  />
                </label>
              </section>
            </div>

            <div className="space-y-6">
              <section className={sectionCardClassName()}>
                <SectionHeader
                  title="Matching Info"
                  subtitle="Outlet preference, skills, and worker matching attributes."
                />

                <div className="space-y-4">
                  <FieldShell>
                    <div className="flex flex-col gap-2">
                      <FieldLabel hint="Used for scheduling match quality">
                        Skills
                      </FieldLabel>
                      <SkillsTagInput
                        value={form.skillsInput}
                        disabled={isSaving}
                        onChange={(nextValue) => {
                          onChange("skillsInput", nextValue);
                        }}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell>
                    <div className="flex flex-col gap-2">
                      <FieldLabel hint="First tag becomes primary">
                        Preferred Locations
                      </FieldLabel>

                      <PreferredLocationsTagInput
                        value={form.preferredLocationsInput}
                        disabled={isSaving}
                        onChange={(nextValue, primaryLocationValue) => {
                          onChange("preferredLocationsInput", nextValue);
                          onChange("preferredLocation", primaryLocationValue);
                        }}
                      />
                    </div>
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName()}>
                <SectionHeader
                  title="Additional Preferences"
                  subtitle="Optional worker attributes for better planning context."
                />

                <div className="grid gap-4">
                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Preferred Language</FieldLabel>
                      <input
                        type="text"
                        value={form.preferredLanguage}
                        onChange={(e) =>
                          onChange("preferredLanguage", e.target.value)
                        }
                        className={inputClassName(isSaving)}
                        placeholder="English"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className="flex flex-col gap-2">
                      <FieldLabel>Gender</FieldLabel>
                      <input
                        type="text"
                        value={form.gender}
                        onChange={(e) => onChange("gender", e.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder="Male / Female"
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>
                </div>
              </section>

              {/* <section className={sectionCardClassName()}>
                <SectionHeader
                  title="Context"
                  subtitle="Useful worker snapshot while editing."
                />

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      Primary Location
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {formatFieldValue(primaryLocation)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      Skills Recorded
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {skillCount}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      Phone
                    </span>
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {formatFieldValue(form.phone)}
                    </span>
                  </div>
                </div>
              </section> */}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-center justify-between gap-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {mode === "add"
                ? "Create a clean worker profile before assigning shifts."
                : "Changes will update the worker master profile."}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-150 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving..." : mode === "add" ? "Create Worker" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}