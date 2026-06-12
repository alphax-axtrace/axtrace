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

   2026-04-23
   - ✅ UPGRADE: mobile-first full-screen / sheet-style modal behavior
   - ✅ UPGRADE: compact mobile spacing and sticky-feel footer
   - ✅ UPGRADE: improved suggestion dropdown UX
   - ✅ ADD: select-with-add-more pattern for permit / employer / payment / school
   - ✅ ADD: i18n support via scheduler dictionary keys
   ====================================================================== */

import { Check, ChevronDown, Lock, Sparkles } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/LanguageProvider";
import type {
  FixedAssignmentSlot,
} from "./workerFixedAssignmentTypes";
import { WorkerFixedAssignmentSection } from "./WorkerFixedAssignmentSection";
export type SchedulerWorkerReliability = "good" | "warning" | "risk";

type SkillCode =
  | "DW"
  | "KH"
  | "CC"
  | "GW";

type SkillSuggestion = {
  code: SkillCode;
  label: string;
};

export type SchedulerWorkerRow = {
  workerId: string;
  workerCode?: string;
  workerName: string;
  employmentType: string;
  assignmentMode?: "FIXED" | "FLOATER";
  workingPackage?: "4_DAY" | "5_DAY" | "6_DAY";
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
  address?: string;
  referral?: string;

  payType?: string;
  hourlyRate?: number;
  dailyRate?: number;
  monthlySalary?: number;
  annualLeaveEntitlementDays?: number;
  medicalLeaveEntitlementDays?: number;
  salaryEffectiveDate?: string;
  school?: string;
  planningLabel?: string;
  workerDisplayLabel?: string;
  joinDate?: string;
  endDate?: string;
  gender?: string;
  remarks?: string;
  fixedAssignmentSlots?: FixedAssignmentSlot[];
};

export type WorkerFormMode = "add" | "edit";

export type WorkerFormState = {
  workerId: string;
  workerCode: string;
  workerName: string;
  employmentType: string;
  assignmentMode: "FIXED" | "FLOATER";
  workingPackage: "4_DAY" | "5_DAY" | "6_DAY";
  preferredLocation: string;
  preferredLanguage: string;
  preferredLocationsInput: string;
  skillsInput: string;
  phone: string;
  employer: string;
  permitType: string;
  paymentType: string;
  address: string;
  referral: string;
  payType: string;
  hourlyRate: string;
  dailyRate: string;
  monthlySalary: string;
  annualLeaveEntitlementDays: string;
  medicalLeaveEntitlementDays: string;
  salaryEffectiveDate: string;
  school: string;
  joinDate: string;
  endDate: string;
  gender: string;
  remarks: string;
  status: string;
  fixedAssignmentSlots: FixedAssignmentSlot[];
};

export const EMPTY_WORKER_FORM: WorkerFormState = {
  workerId: "",
  workerCode: "",
  workerName: "",
  employmentType: "Part-time",
  assignmentMode: "FIXED",
  workingPackage: "5_DAY",
  preferredLocation: "",
  preferredLanguage: "",
  preferredLocationsInput: "",
  skillsInput: "",
  phone: "",
  employer: "",
  permitType: "",
  paymentType: "",
  address: "",
  referral: "",
  payType: "",
  hourlyRate: "",
  dailyRate: "",
  monthlySalary: "",
  salaryEffectiveDate: "",
  annualLeaveEntitlementDays: "0",
  medicalLeaveEntitlementDays: "0",
  school: "",
  joinDate: "",
  endDate: "",
  gender: "",
  remarks: "",
  status: "active",
  fixedAssignmentSlots: [],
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

  const directCode = normalized.toUpperCase();
  if (directCode in SKILL_MAP) {
    return directCode;
  }

  const lowerNormalized = normalized.toLowerCase();
  const mappedEntry = Object.entries(SKILL_MAP).find(
    ([, label]) => label.toLowerCase() === lowerNormalized
  );

  if (mappedEntry) {
    return mappedEntry[0];
  }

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

function normalizeWorkerIdSegment(value: string): string {
  return value
    .trim()
    .replace(/[()]/g, " ")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
}

function getEmploymentShort(value: string): string {
  const normalized = value.trim().toLowerCase();

  if (normalized.includes("full")) return "FT";
  if (normalized.includes("part")) return "PT";

  return normalizeWorkerIdSegment(value);
}

function buildSuggestedWorkerId(form: WorkerFormState): string {
  const assignmentSegment =
    form.assignmentMode === "FLOATER"
      ? form.assignmentMode
      : "";

  return [
    form.employer,
    getEmploymentShort(form.employmentType),
    assignmentSegment,
    form.permitType,
    form.paymentType,
    form.workerName,
    form.address,
    form.school,
    form.referral,
  ]
    .map(normalizeWorkerIdSegment)
    .filter(Boolean)
    .join("_");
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

export const PERMIT_TYPE_SUGGESTIONS = [
  "WP",
  "SP",
  "EP",
  "TWP",
  "PR",
  "LOC",
  "LTVP",
  "HSS",
] as const;

export const PERMIT_TYPE_TITLES: Record<string, string> = {
  WP: "Work Permit",
  SP: "S Pass",
  EP: "Employment Pass",
  TWP: "Training Work Permit",
  PR: "Permanent Resident",
  LOC: "Letter of Consent",
  LTVP: "Long-Term Visit Pass",
  HSS: "Household Services Scheme",
};
const EMPLOYER_SUGGESTIONS = ["DA", "IFM", "IHM"];
const PAYMENT_TYPE_SUGGESTIONS = [
  "Cash",
  "Bank",
  "Payroll",
  "GIRO",
];
const SCHOOL_SUGGESTIONS = ["AAC", "LSBF", "SSTC", "Kaplan", "MDIS", "NA"];

const SKILL_MAP: Record<SkillCode, string> = {
  DW: "Dishwashing",
  KH: "Kitchen Helper",
  CC: "Coffeeshop Cleaning",
  GW: "Glass Washing",
};

const SKILL_SUGGESTIONS: SkillSuggestion[] = [
  { code: "DW", label: "Dishwashing" },
  { code: "KH", label: "Kitchen Helper" },
  { code: "CC", label: "Coffeeshop Cleaning" },
  { code: "GW", label: "Glass Washing" },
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
    assignmentMode: worker.assignmentMode || "FIXED",
    workingPackage: worker.workingPackage || "5_DAY",
    preferredLocation: derivedPreferredLocation,
    preferredLanguage: worker.preferredLanguage ?? "",
    preferredLocationsInput: preferredLocations.join(", "),
    skillsInput: skills.join(", "),
    phone: worker.phone ?? "",
    employer: worker.employer ?? "",
    permitType: worker.permitType ?? "",
    paymentType: worker.paymentType || "",
    address: worker.address ?? "",
    referral: worker.referral ?? "",

    // PAY-001 Worker Salary Profile MVP
    payType: worker.payType || "",
    hourlyRate:
      typeof worker.hourlyRate === "number"
        ? String(worker.hourlyRate)
        : "",
    dailyRate:
      typeof worker.dailyRate === "number"
        ? String(worker.dailyRate)
        : "",
    monthlySalary:
      typeof worker.monthlySalary === "number"
        ? String(worker.monthlySalary)
        : "",
    annualLeaveEntitlementDays:
      typeof worker.annualLeaveEntitlementDays === "number"
        ? String(worker.annualLeaveEntitlementDays)
        : "",
    medicalLeaveEntitlementDays:
      typeof worker.medicalLeaveEntitlementDays === "number"
        ? String(worker.medicalLeaveEntitlementDays)
        : "",
    salaryEffectiveDate: worker.salaryEffectiveDate ?? "",
    school: worker.school || "",
    joinDate: worker.joinDate ?? "",
    endDate: worker.endDate ?? "",
    gender: worker.gender ?? "",
    remarks: worker.remarks ?? "",
    status: worker.status ?? "active",
    fixedAssignmentSlots: worker.fixedAssignmentSlots ?? [],
  };
}

export function buildReliabilityFromStatus(
  status: string
): SchedulerWorkerReliability {
  return status === "active" ? "good" : "risk";
}
type WorkerOutletShiftOption = {
  startTime: string;
  endTime: string;
  skill?: string;
  label?: string;
};

type WorkerOutletOption = {
  id: string;
  label: string;
  shifts?: WorkerOutletShiftOption[];
};
type WorkerFormModalProps = {
  isOpen: boolean;
  mode: WorkerFormMode;
  form: WorkerFormState;
  isSaving?: boolean;
  outletOptions?: WorkerOutletOption[];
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
  outletOptions?: WorkerOutletOption[];
  onChange: (nextValue: string, primaryLocation: string) => void;
};

type SkillsTagInputProps = {
  value: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
};

type SelectWithAddProps = {
  value: string;
  disabled?: boolean;
  placeholder: string;
  suggestions: readonly string[];
  suggestionTitles?: Record<string, string>;
  addLabel: string;
  onChange: (nextValue: string) => void;
};

function getStatusPillClass(status: string): string {
  return status === "active"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
    : "border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
}

function inputClassName(disabled = false): string {
  return [
    "h-9 w-full rounded-xl border px-3 text-[13px] outline-none transition-all duration-150",
    "focus:border-blue-500 focus:ring-2 focus:ring-blue-100",
    "hover:border-slate-300",
    "dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-950/40",
    disabled
      ? "cursor-not-allowed border-slate-200 bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
      : "border-slate-200 bg-white text-slate-900",
  ].join(" ");
}

const fieldStackClassName =
  "flex flex-col gap-1.5";

function textareaClassName(disabled = false): string {
  return [
    "w-full rounded-2xl border px-3.5 py-3 text-sm outline-none transition-all duration-150 resize-none",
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
    "rounded-2xl p-3",
    "border border-slate-200/70 bg-white",
    "shadow-[0_6px_18px_rgba(15,23,42,0.04)]",
    "dark:border-slate-800 dark:bg-slate-950",
  ].join(" ");
}

function FieldLabel({
  children,
  hint,
  required = false,
}: {
  children: React.ReactNode;
  hint?: string;
  required?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-600">
        {children}
        {required && (
          <span className="ml-1 text-red-500">*</span>
        )}
      </span>
      {hint ? (
        <span className="text-[10px] text-slate-400 dark:text-slate-500">
          {hint}
        </span>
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
    <div className="mb-2.5">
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
    <div className="rounded-xl bg-slate-50/70 p-2 dark:bg-slate-900/40">
      {children}
    </div>
  );
}

function SelectWithAdd({
  value,
  disabled = false,
  placeholder,
  suggestions,
  suggestionTitles = {},
  addLabel,
  onChange,
}: SelectWithAddProps) {
  const [isAddingCustom, setIsAddingCustom] = useState(false);
  const [draft, setDraft] = useState("");

  const normalizedSuggestions = useMemo(() => {
    return Array.from(
      new Set(suggestions.map((item) => item.trim()).filter(Boolean))
    );
  }, [suggestions]);

  const customSelectedValue =
    value.trim().length > 0 && !normalizedSuggestions.includes(value)
      ? value.trim()
      : "";

  const selectValue = normalizedSuggestions.includes(value)
    ? value
    : customSelectedValue;

  const showCustomInput = isAddingCustom;

  const canAddCustomValue =
    showCustomInput && !disabled && draft.trim().length > 0;

  return (
    <div className="space-y-2.5">
      <div className="relative">
        <select
          value={selectValue}
          title={suggestionTitles[selectValue] ?? (selectValue || placeholder)}
          disabled={disabled}
          onChange={(event) => {
            const nextValue = event.target.value;

            if (nextValue === "__add_more__") {
              setIsAddingCustom(true);
              return;
            }

            setIsAddingCustom(false);
            onChange(nextValue);
          }}
          className={[
            inputClassName(disabled),
            "appearance-none pr-11 text-[10px]",
          ].join(" ")}
        >
          <option value="">{placeholder}</option>
          {normalizedSuggestions.map((suggestion) => (
            <option
              key={suggestion}
              value={suggestion}
              title={suggestionTitles[suggestion] ?? suggestion}
            >
              {suggestion}
            </option>
          ))}
          {customSelectedValue ? (
            <option
              value={customSelectedValue}
              title={customSelectedValue}
            >
              {customSelectedValue}
            </option>
          ) : null}
          <option value="__add_more__">{addLabel}</option>
        </select>

        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>

      {showCustomInput ? (
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={draft}
              title={draft}
              disabled={disabled}
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              className={inputClassName(disabled)}
              placeholder={placeholder}
            />
          </div>

          {canAddCustomValue ? (
            <button
              type="button"
              onClick={() => {
                const nextValue = draft.trim();

                if (!nextValue) return;

                onChange(nextValue);
                setDraft("");
                setIsAddingCustom(false);
              }}
              className={[
                "inline-flex h-9 shrink-0 items-center justify-center rounded-xl px-3 text-sm font-semibold",
                "border border-blue-600 bg-blue-600 text-white shadow-sm",
                "transition-all duration-200 ease-out",
                "animate-in fade-in slide-in-from-right-2 zoom-in-95",
                "hover:bg-blue-500 hover:shadow-md active:bg-blue-700",
                "dark:border-blue-500 dark:bg-blue-500 dark:hover:bg-blue-400",
              ].join(" ")}
              aria-label="Confirm custom value"
              title="Confirm custom value"
            >
              <Check className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function PreferredLocationsTagInput({
  value,
  disabled = false,
  outletOptions = [],
  onChange,
}: PreferredLocationsTagInputProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const locations = useMemo(() => {
    return dedupeLocations(parseCommaSeparatedList(value));
  }, [value]);

  const filteredSuggestions = useMemo(() => {
    const normalizedDraft = draft.trim().toLowerCase();

    const options = outletOptions.length > 0
      ? outletOptions
      : PREFERRED_LOCATION_SUGGESTIONS.map((location) => ({
        id: location,
        label: location,
      }));

    return options
      .filter((option) => {
        const isSelected = locations.includes(option.id);
        const matches =
          !normalizedDraft ||
          option.id.toLowerCase().includes(normalizedDraft) ||
          option.label.toLowerCase().includes(normalizedDraft);

        return !isSelected && matches;
      })
      .slice(0, 12);
  }, [draft, locations, outletOptions]);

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

  const showDropdown =
    !disabled && isFocused && (filteredSuggestions.length > 0 || draft.trim().length > 0);

  return (
    <div className="space-y-3">
      <div className="relative">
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
                <span
                  className="truncate"
                  title={location}
                >
                  {location}
                </span>

                {index === 0 ? (
                  <span className="rounded-lg bg-white/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700 dark:bg-slate-900/70 dark:text-blue-300">
                    {t("scheduler.masterData.workers.form.primary")}
                  </span>
                ) : null}

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeLocation(location)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-blue-600 transition hover:bg-blue-100 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-blue-300 dark:hover:bg-blue-900/40 dark:hover:text-blue-200"
                  aria-label={t("scheduler.masterData.workers.form.removeItemAria", {
                    item: location,
                  })}
                >
                  ×
                </button>
              </span>
            ))}

            <input
              type="text"
              value={draft}
              title={draft}
              disabled={disabled}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                window.setTimeout(() => {
                  setIsFocused(false);
                }, 120);
              }}
              onChange={(event) => {
                const nextDraft = event.target.value;

                if (!disabled && nextDraft.includes(",")) {
                  const nextValues = dedupeLocations([
                    ...locations,
                    ...parseCommaSeparatedList(nextDraft),
                  ]);
                  onChange(nextValues.join(", "), nextValues[0] ?? "");
                  setDraft("");
                  return;
                }

                setDraft(nextDraft);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commitLocation(draft);
                }

                if (event.key === "," || event.key === "Tab") {
                  if (draft.trim()) {
                    event.preventDefault();
                    commitLocation(draft);
                  }
                }

                if (
                  event.key === "Backspace" &&
                  !draft.trim() &&
                  locations.length > 0
                ) {
                  event.preventDefault();
                  removeLocation(locations[locations.length - 1]);
                }
              }}
              className="min-w-[180px] flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
              placeholder={
                locations.length === 0
                  ? t("scheduler.masterData.workers.form.placeholders.typeLocation")
                  : t("scheduler.masterData.workers.form.placeholders.addAnotherLocation")
              }
            />
          </div>
        </div>

        {showDropdown ? (
          <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
            {draft.trim() ? (
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitLocation(draft)}
                className="flex w-full items-center justify-between px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
              >
                <span>{normalizeLocationLabel(draft)}</span>
                <span className="text-xs text-slate-400">
                  {t("scheduler.masterData.workers.form.add")}
                </span>
              </button>
            ) : null}

            {filteredSuggestions.map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commitLocation(suggestion.id)}
                className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-300 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
              >
                <span className="min-w-0 truncate">{suggestion.label}</span>
                <span className="shrink-0 max-w-[160px] truncate text-xs text-slate-400">
                  {suggestion.id}
                </span>
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* <div className="text-xs text-slate-500 dark:text-slate-400">
        {t("scheduler.masterData.workers.form.preferredLocationsHelp")}
      </div> */}
    </div>
  );
}

function SkillsTagInput({
  value,
  disabled = false,
  onChange,
}: SkillsTagInputProps) {
  const { t } = useI18n();
  const [draft, setDraft] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const skills = useMemo(() => {
    return dedupeSkills(parseCommaSeparatedList(value));
  }, [value]);

  const filteredSuggestions = useMemo<SkillSuggestion[]>(() => {
    const normalizedDraft = normalizeSkillLabel(draft).toLowerCase();

    if (!normalizedDraft) {
      return SKILL_SUGGESTIONS.filter(
        (suggestion) => !skills.some((skill) => skill === suggestion.code)
      ).slice(0, 6);
    }

    return SKILL_SUGGESTIONS.filter((suggestion) => {
      return (
        suggestion.label.toLowerCase().includes(normalizedDraft) ||
        suggestion.code.toLowerCase().includes(normalizedDraft)
      ) && !skills.some((skill) => skill === suggestion.code);
    }).slice(0, 6);
  }, [draft, skills]);

  function commitSkill(rawValue: string | SkillCode): void {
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

  const showDropdown =
    !disabled && isFocused && (filteredSuggestions.length > 0 || draft.trim().length > 0);

  return (
    <div className="space-y-3">
      <div className="relative">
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
                <span
                  className="truncate"
                  title={SKILL_MAP[skill as SkillCode] ?? skill}
                >
                  {SKILL_MAP[skill as SkillCode] ?? skill}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeSkill(skill)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-full text-violet-600 transition hover:bg-violet-100 hover:text-violet-800 disabled:cursor-not-allowed disabled:opacity-40 dark:text-violet-300 dark:hover:bg-violet-900/40 dark:hover:text-violet-200"
                  aria-label={t("scheduler.masterData.workers.form.removeItemAria", {
                    item: SKILL_MAP[skill as SkillCode] ?? skill,
                  })}
                >
                  ×
                </button>
              </span>
            ))}

            <input
              type="text"
              value={draft}
              title={draft}
              disabled={disabled}
              onFocus={() => setIsFocused(true)}
              onBlur={() => {
                window.setTimeout(() => {
                  setIsFocused(false);
                }, 120);
              }}
              onChange={(event) => {
                const nextDraft = event.target.value;

                if (!disabled && nextDraft.includes(",")) {
                  const nextValues = dedupeSkills([
                    ...skills,
                    ...parseCommaSeparatedList(nextDraft),
                  ]);
                  onChange(nextValues.join(", "));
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
              placeholder={
                skills.length === 0
                  ? t("scheduler.masterData.workers.form.placeholders.typeSkill")
                  : t("scheduler.masterData.workers.form.placeholders.addAnotherSkill")
              }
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
                <span className="text-xs text-slate-400">
                  {t("scheduler.masterData.workers.form.add")}
                </span>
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

      <div className="text-xs text-slate-500 dark:text-slate-400">
        {t("scheduler.masterData.workers.form.skillsHelp")}
      </div>
    </div>
  );
}

export function WorkerFormModal({
  isOpen,
  mode,
  form,
  isSaving = false,
  outletOptions = [],
  onClose,
  onSave,
  onChange,
}: WorkerFormModalProps) {
  const { t } = useI18n();

  const suggestedWorkerId = buildSuggestedWorkerId(form);

  useEffect(() => {
    if (!isOpen) return;
    if (mode !== "add") return;
    if (!suggestedWorkerId) return;
    if (
      form.workerId === suggestedWorkerId &&
      form.workerCode === suggestedWorkerId
    ) {
      return;
    }

    if (form.workerId !== suggestedWorkerId) {
      onChange("workerId", suggestedWorkerId);
    }

    if (form.workerCode !== suggestedWorkerId) {
      onChange("workerCode", suggestedWorkerId);
    }
  }, [
    isOpen,
    mode,
    suggestedWorkerId,
    form.workerId,
    form.workerCode,
    onChange,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (form.payType) return;

    onChange(
      "payType",
      form.employmentType === "Full-time"
        ? "monthly"
        : "hourly"
    );
  }, [
    isOpen,
    form.employmentType,
    form.payType,
    onChange,
  ]);

  if (!isOpen) return null;

  const normalizedPayType = form.payType.trim().toLowerCase();

  const effectivePayType =
    normalizedPayType ||
    (form.employmentType.toLowerCase().includes("full")
      ? "monthly"
      : "hourly");

  const primaryLocation =
    form.preferredLocation ||
    parseCommaSeparatedList(form.preferredLocationsInput)[0] ||
    "";

  const footerText =
    mode === "add"
      ? t("scheduler.masterData.workers.form.footer.createHint")
      : t("scheduler.masterData.workers.form.footer.editHint");

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 px-0 py-0 backdrop-blur-[2px] sm:items-center sm:px-4 sm:py-6">
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden rounded-none bg-white shadow-none dark:bg-slate-950 sm:h-[min(94vh,900px)] sm:max-w-5xl sm:rounded-[28px] sm:border sm:border-slate-200 sm:shadow-[0_24px_80px_rgba(15,23,42,0.28)] dark:sm:border-slate-800">
        <div className="relative border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:py-5">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500" />

          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-300">
                  {mode === "add"
                    ? t("scheduler.masterData.workers.form.header.newWorker")
                    : t("scheduler.masterData.workers.form.header.workerProfile")}
                </span>

                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusPillClass(
                    form.status
                  )}`}
                >
                  {form.status === "active"
                    ? t("scheduler.masterData.workers.status.active")
                    : t("scheduler.masterData.workers.status.inactive")}
                </span>
              </div>

              <h3 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:mt-3 sm:text-2xl">
                {mode === "add"
                  ? t("scheduler.masterData.workers.form.header.createTitle")
                  : form.workerName ||
                  t("scheduler.masterData.workers.form.header.editTitle")}
              </h3>

              <p className="mt-1 pr-8 text-sm leading-5 text-slate-500 dark:text-slate-400 sm:pr-0">
                {t("scheduler.masterData.workers.form.header.subtitle")}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label={t("scheduler.common.close")}
              title={t("scheduler.common.close")}
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3 sm:px-4 sm:py-4">
          <WorkerFixedAssignmentSection
            form={form}
            isSaving={isSaving}
            outletOptions={outletOptions}
            onChange={onChange}
          />

          <div className="mt-3 grid gap-3 xl:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-3">
              <section className={sectionCardClassName()}>
                <SectionHeader
                  title={t("scheduler.masterData.workers.form.sections.basic.title")}
                  subtitle={t(
                    "scheduler.masterData.workers.form.sections.basic.subtitle"
                  )}
                />

                <div className="grid gap-3 md:grid-cols-2">
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel required>
                        {t("scheduler.masterData.workers.form.fields.workerName")}
                      </FieldLabel>
                      <input
                        type="text"
                        value={form.workerName}
                        title={form.workerName}
                        onChange={(event) => onChange("workerName", event.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.workerName"
                        )}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <div className="flex items-center justify-between gap-2">
                        <FieldLabel>
                          {t("scheduler.masterData.workers.form.fields.workerId")}
                        </FieldLabel>

                        {mode === "edit" ? (
                          <span
                            title={t("scheduler.masterData.workers.form.hints.lockedInEditMode")}
                            className="inline-flex"
                          >
                            <Lock
                              className="h-3.5 w-3.5 text-red-500"
                              aria-label={t(
                                "scheduler.masterData.workers.form.hints.lockedInEditMode"
                              )}
                            />
                          </span>
                        ) : (
                          <span
                            title={t("scheduler.masterData.workers.form.hints.autoGenerated")}
                            className="inline-flex"
                          >
                            <Sparkles
                              className="h-3.5 w-3.5 text-blue-500"
                              aria-label={t(
                                "scheduler.masterData.workers.form.hints.autoGenerated"
                              )}
                            />
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        value={form.workerId}
                        title={form.workerId}
                        readOnly
                        disabled
                        className={inputClassName(true)}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.workerId"
                        )}
                      />
                    </label>
                  </FieldShell>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.status")}
                      </FieldLabel>
                      <div className="relative">
                        <select
                          value={form.status}
                          onChange={(event) => onChange("status", event.target.value)}
                          className={`${inputClassName(isSaving)} appearance-none pr-11`}
                          disabled={isSaving}
                        >
                          <option value="active">
                            {t("scheduler.masterData.workers.status.active")}
                          </option>
                          <option value="inactive">
                            {t("scheduler.masterData.workers.status.inactive")}
                          </option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                  </FieldShell>
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.gender")}
                      </FieldLabel>
                      <div className="relative">
                        <select
                          value={form.gender}
                          onChange={(event) => onChange("gender", event.target.value)}
                          className={`${inputClassName(isSaving)} appearance-none pr-11`}
                          disabled={isSaving}
                        >
                          <option value="">
                            {t(
                              "scheduler.masterData.workers.form.placeholders.selectGender"
                            )}
                          </option>
                          <option value="Male">
                            {t("scheduler.masterData.workers.form.gender.male")}
                          </option>
                          <option value="Female">
                            {t("scheduler.masterData.workers.form.gender.female")}
                          </option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                  </FieldShell>
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.phone")}
                      </FieldLabel>
                      <input
                        type="text"
                        value={form.phone}
                        title={form.phone}
                        onChange={(event) => onChange("phone", event.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.phone"
                        )}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>
                </div>
              </section>

              <section className={sectionCardClassName()}>
                <SectionHeader
                  title={t(
                    "scheduler.masterData.workers.form.sections.employment.title"
                  )}
                  subtitle={t(
                    "scheduler.masterData.workers.form.sections.employment.subtitle"
                  )}
                />

                <div className="grid gap-4 md:grid-cols-3">
                  <FieldShell>
                    <div className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.employer")}
                      </FieldLabel>
                      <SelectWithAdd
                        value={form.employer}
                        disabled={isSaving}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.employer"
                        )}
                        suggestions={EMPLOYER_SUGGESTIONS}
                        addLabel={t("scheduler.masterData.workers.form.addMore")}
                        onChange={(nextValue) => onChange("employer", nextValue)}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t(
                          "scheduler.masterData.workers.form.fields.employmentType"
                        )}
                      </FieldLabel>
                      <div className="relative">
                        <select
                          value={form.employmentType}
                          onChange={(event) =>
                            onChange("employmentType", event.target.value)
                          }
                          className={`${inputClassName(isSaving)} appearance-none pr-11`}
                          disabled={isSaving}
                        >
                          <option value="Part-time">
                            {t("scheduler.masterData.workers.filters.partTime")}
                          </option>
                          <option value="Full-time">
                            {t("scheduler.masterData.workers.filters.fullTime")}
                          </option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.assignmentMode")}
                      </FieldLabel>

                      <div className="relative">
                        <select
                          value={form.assignmentMode}
                          onChange={(event) =>
                            onChange(
                              "assignmentMode",
                              event.target.value as WorkerFormState["assignmentMode"]
                            )
                          }
                          className={`${inputClassName(isSaving)} appearance-none pr-11`}
                          disabled={isSaving}
                        >
                          <option value="FIXED">
                            {t("scheduler.masterData.workers.fixedOutlet")}
                          </option>
                          <option value="FLOATER">
                            {t("scheduler.masterData.workers.floater")}
                          </option>
                        </select>

                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <div className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.permitType")}
                      </FieldLabel>
                      <SelectWithAdd
                        value={form.permitType}
                        disabled={isSaving}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.permitType"
                        )}
                        suggestions={PERMIT_TYPE_SUGGESTIONS}
                        suggestionTitles={PERMIT_TYPE_TITLES}
                        addLabel={t("scheduler.masterData.workers.form.addMore")}
                        onChange={(nextValue) => onChange("permitType", nextValue)}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell>
                    <div className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.address")}
                      </FieldLabel>

                      <SelectWithAdd
                        value={form.address}
                        disabled={isSaving}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.address"
                        )}
                        suggestions={PREFERRED_LOCATION_SUGGESTIONS}
                        addLabel={t("scheduler.masterData.workers.form.addMore")}
                        onChange={(nextValue) => onChange("address", nextValue)}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell>
                    <div className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.school")}
                      </FieldLabel>
                      <SelectWithAdd
                        value={form.school}
                        disabled={isSaving}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.school"
                        )}
                        suggestions={SCHOOL_SUGGESTIONS}
                        addLabel={t("scheduler.masterData.workers.form.addMore")}
                        onChange={(nextValue) => onChange("school", nextValue)}
                      />
                    </div>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.referral")}
                      </FieldLabel>
                      <input
                        type="text"
                        value={form.referral}
                        title={form.referral}
                        onChange={(event) => onChange("referral", event.target.value)}
                        className={inputClassName(isSaving)}
                        placeholder={t("scheduler.masterData.workers.form.placeholders.referral")}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.joinDate")}
                      </FieldLabel>
                      <input
                        type="date"
                        value={form.joinDate}
                        title={form.joinDate}
                        onChange={(event) => onChange("joinDate", event.target.value)}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.endDate")}
                      </FieldLabel>
                      <input
                        type="date"
                        value={form.endDate}
                        title={form.endDate}
                        onChange={(event) => onChange("endDate", event.target.value)}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>
                </div>
              </section>
              <section className={sectionCardClassName()}>
                <SectionHeader
                  title={t("scheduler.masterData.workers.form.sections.compensation.title")}
                  subtitle={t("scheduler.masterData.workers.form.sections.compensation.subtitle")}
                />

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                  <FieldShell>
                    <div className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.paymentType")}
                      </FieldLabel>
                      <SelectWithAdd
                        value={form.paymentType}
                        disabled={isSaving}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.paymentType"
                        )}
                        suggestions={PAYMENT_TYPE_SUGGESTIONS}
                        addLabel={t("scheduler.masterData.workers.form.addMore")}
                        onChange={(nextValue) => onChange("paymentType", nextValue)}
                      />
                    </div>
                  </FieldShell>
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.payType")}
                      </FieldLabel>

                      <div className="relative">
                        <select
                          value={form.payType}
                          onChange={(event) => onChange("payType", event.target.value)}
                          className={`${inputClassName(isSaving)} appearance-none pr-11`}
                          disabled={isSaving}
                        >
                          <option value="">
                            {t("scheduler.masterData.workers.form.placeholders.selectPayType")}
                          </option>
                          <option value="monthly"> {t("scheduler.masterData.workers.form.fields.monthly")}</option>
                          <option value="hourly">{t("scheduler.masterData.workers.form.fields.hourly")}</option>
                          <option value="daily"> {t("scheduler.masterData.workers.form.fields.daily")}</option>
                        </select>

                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                  </FieldShell>

                  {effectivePayType === "hourly" ? (
                    <FieldShell>
                      <label className={fieldStackClassName}>
                        <FieldLabel>{t("scheduler.masterData.workers.form.fields.hourlyRate")}</FieldLabel>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.hourlyRate}
                          title={form.hourlyRate}
                          onChange={(event) => onChange("hourlyRate", event.target.value)}
                          placeholder={t("scheduler.masterData.workers.form.placeholders.hourlyRate")}
                          className={inputClassName(isSaving)}
                          disabled={isSaving}
                        />
                      </label>
                    </FieldShell>
                  ) : null}

                  {effectivePayType === "daily" ? (
                    <FieldShell>
                      <label className={fieldStackClassName}>
                        <FieldLabel>
                          {t("scheduler.masterData.workers.form.fields.dailySalary")}
                        </FieldLabel>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={form.dailyRate}
                          title={form.dailyRate}
                          onChange={(event) =>
                            onChange("dailyRate", event.target.value)
                          }
                          placeholder={t(
                            "scheduler.masterData.workers.form.placeholders.dailySalary"
                          )}
                          className={inputClassName(isSaving)}
                          disabled={isSaving}
                        />
                      </label>
                    </FieldShell>
                  ) : null}

                  {effectivePayType === "monthly" ? (
                    <>
                      <FieldShell>
                        <label className={fieldStackClassName}>
                          <FieldLabel>{t("scheduler.masterData.workers.form.fields.monthlySalary")}</FieldLabel>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={form.monthlySalary}
                            title={form.monthlySalary}
                            onChange={(event) => onChange("monthlySalary", event.target.value)}
                            placeholder={t("scheduler.masterData.workers.form.placeholders.monthlySalary")}
                            className={inputClassName(isSaving)}
                            disabled={isSaving}
                          />
                        </label>
                      </FieldShell>
                    </>
                  ) : null}
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.workingPackage")}
                      </FieldLabel>
                      <select
                        value={form.workingPackage}
                        onChange={(event) => {
                          const nextWorkingPackage =
                            event.target.value as WorkerFormState["workingPackage"];

                          onChange("workingPackage", nextWorkingPackage);
                        }}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      >
                        <option value="4_DAY">4 {t("scheduler.masterData.workers.form.fixedAssignments.fields.day")}</option>
                        <option value="5_DAY">5 {t("scheduler.masterData.workers.form.fixedAssignments.fields.day")}</option>
                        <option value="6_DAY">6 {t("scheduler.masterData.workers.form.fixedAssignments.fields.day")}</option>
                      </select>
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.salaryEffectiveDate")}
                      </FieldLabel>
                      <input
                        type="date"
                        value={form.salaryEffectiveDate}
                        title={form.salaryEffectiveDate}
                        onChange={(event) =>
                          onChange("salaryEffectiveDate", event.target.value)
                        }
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.annualLeaveEntitlementDays")}
                      </FieldLabel>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={form.annualLeaveEntitlementDays}
                        title={form.annualLeaveEntitlementDays}
                        onChange={(event) =>
                          onChange("annualLeaveEntitlementDays", event.target.value)
                        }
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.annualLeaveEntitlementDays"
                        )}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>

                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t("scheduler.masterData.workers.form.fields.medicalLeaveEntitlementDays")}
                      </FieldLabel>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={form.medicalLeaveEntitlementDays}
                        title={form.medicalLeaveEntitlementDays}
                        onChange={(event) =>
                          onChange("medicalLeaveEntitlementDays", event.target.value)
                        }
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.medicalLeaveEntitlementDays"
                        )}
                        className={inputClassName(isSaving)}
                        disabled={isSaving}
                      />
                    </label>
                  </FieldShell>
                </div>
              </section>
            </div>

            <div className="space-y-3">
              <section className={sectionCardClassName()}>
                <SectionHeader
                  title={t("scheduler.masterData.workers.form.sections.preferences.title")}
                  subtitle={t(
                    "scheduler.masterData.workers.form.sections.preferences.subtitle"
                  )}
                />

                <div className="space-y-4">
                  <FieldShell>
                    <div className={fieldStackClassName}>
                      <FieldLabel
                        hint={t(
                          "scheduler.masterData.workers.form.hints.skillsImproveMatching"
                        )}
                      >
                        {t("scheduler.masterData.workers.form.fields.skills")}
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
                    <div className={fieldStackClassName}>
                      <FieldLabel
                        hint={t(
                          "scheduler.masterData.workers.form.hints.firstTagPrimary"
                        )}
                      >
                        {t(
                          "scheduler.masterData.workers.form.fields.preferredLocations"
                        )}
                      </FieldLabel>

                      <PreferredLocationsTagInput
                        value={form.preferredLocationsInput}
                        disabled={isSaving}
                        outletOptions={outletOptions}
                        onChange={(nextValue, primaryLocationValue) => {
                          onChange("preferredLocationsInput", nextValue);
                          onChange("preferredLocation", primaryLocationValue);
                        }}
                      />
                    </div>
                  </FieldShell>
                  <FieldShell>
                    <label className={fieldStackClassName}>
                      <FieldLabel>
                        {t(
                          "scheduler.masterData.workers.form.fields.preferredLanguage"
                        )}
                      </FieldLabel>
                      <div className="relative">
                        <select
                          value={form.preferredLanguage}
                          onChange={(event) =>
                            onChange("preferredLanguage", event.target.value)
                          }
                          className={`${inputClassName(isSaving)} appearance-none pr-11`}
                          disabled={isSaving}
                        >
                          <option value="">
                            {t(
                              "scheduler.masterData.workers.form.placeholders.selectLanguage"
                            )}
                          </option>
                          <option value="en">
                            {t("scheduler.masterData.workers.form.language.english")}
                          </option>
                          <option value="zh">
                            {t("scheduler.masterData.workers.form.language.chinese")}
                          </option>
                          <option value="ms">
                            {t("scheduler.masterData.workers.form.language.malay")}
                          </option>
                          <option value="ta">
                            {t("scheduler.masterData.workers.form.language.tamil")}
                          </option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      </div>
                    </label>
                  </FieldShell>
                </div>
              </section>

              {/* <section className={sectionCardClassName()}>
                <SectionHeader
                  title={t(
                    "scheduler.masterData.workers.form.sections.preferences.title"
                  )}
                  subtitle={t(
                    "scheduler.masterData.workers.form.sections.preferences.subtitle"
                  )}
                />

                <div className="grid gap-4">


                  <FieldShell>
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 dark:border-slate-700 dark:bg-slate-900">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                          {t("scheduler.masterData.workers.columns.preferredLocation")}
                        </div>
                        <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                          {formatFieldValue(primaryLocation)}
                        </div>
                      </div>

                      <div className="inline-flex h-9 min-w-[36px] items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-2 text-xs font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                        <Check className="mr-1 h-3.5 w-3.5" />
                        {t("scheduler.masterData.workers.form.primary")}
                      </div>
                    </div>
                  </FieldShell>
                </div>
              </section> */}
              <section className={sectionCardClassName()}>
                <SectionHeader
                  title={t("scheduler.masterData.workers.form.sections.notes.title")}
                  subtitle={t(
                    "scheduler.masterData.workers.form.sections.notes.subtitle"
                  )}
                />

                <label className={fieldStackClassName}>
                  <FieldLabel
                    hint={t("scheduler.masterData.workers.form.hints.adminOnly")}
                  >
                    {t("scheduler.masterData.workers.form.fields.remarks")}
                  </FieldLabel>
                  <textarea
                    value={form.remarks}
                    onChange={(event) => onChange("remarks", event.target.value)}
                    rows={4}
                    className={textareaClassName(isSaving)}
                    placeholder={t(
                      "scheduler.masterData.workers.form.placeholders.remarks"
                    )}
                    disabled={isSaving}
                  />
                </label>
              </section>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-950 sm:px-6 sm:py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {footerText}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {t("scheduler.common.cancel")}
              </button>

              <button
                type="button"
                onClick={onSave}
                disabled={isSaving}
                className="h-12 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 text-sm font-semibold text-white shadow-md transition-all duration-150 hover:from-blue-500 hover:to-indigo-500 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving
                  ? t("scheduler.common.saving")
                  : mode === "add"
                    ? t("scheduler.masterData.workers.form.actions.createWorker")
                    : t("scheduler.masterData.workers.form.actions.saveChanges")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}