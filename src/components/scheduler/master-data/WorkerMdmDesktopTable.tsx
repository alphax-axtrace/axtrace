"use client";

/* ======================================================================
   src/components/scheduler/master-data/WorkerMdmDesktopTable.tsx

   CHANGELOG
   ----------------------------------------------------------------------
 2026-05-21
    - ADD: Send Availability action in worker master table
    - ADD: call /api/workforce/availability/request
    - ADD: backend_send success handling for future backend auto-send compatibility
    - KEEP: wa.me fallback for current manual WhatsApp flow
    - RESULT: supervisor can send availability request through WhatsApp with generated link
   ====================================================================== */

import { useEffect, useState } from "react";
import {
  Ban,
  Pencil,
  Link2,
  Check,
  MessageCircle,
  UserRound,
} from "lucide-react";
import type { SchedulerWorkerRow } from "./WorkerFormModal";
import type { WorkerMasterActionConfig } from "@/components/scheduler/workspace/utils/workerMasterActions";
import { getSchedulerTenantConfig } from "./schedulerTenantConfig";
import { AxTagInput } from "@/components/shared/ui/AxTagInput";
import { useI18n } from "@/i18n/LanguageProvider";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";

type OutletOption = {
  id: string;
  label: string;
};
type Props = {
  workers: SchedulerWorkerRow[];
  selectedWorkerId?: string;
  isDisablingWorker: boolean;
  workerActions: WorkerMasterActionConfig[];
  onSelectWorker: (worker: SchedulerWorkerRow) => void;
  onViewProfileWorker: (worker: SchedulerWorkerRow) => void;
  onEditWorker: (worker: SchedulerWorkerRow) => void;
  onDisableWorker: (worker: SchedulerWorkerRow) => void;
  onEnableWorker: (worker: SchedulerWorkerRow) => Promise<void>;
  onUpdateWorkerFields: (
    worker: SchedulerWorkerRow,
    patch: Partial<
      Pick<
        SchedulerWorkerRow,
        | "employmentType"
        | "assignmentMode"
        | "workingPackage"
        | "status"
        | "phone"
        | "skills"
        | "preferredLocation"
        | "preferredLocations"
        | "joinDate"
        | "endDate"
        | "preferredLanguage"
        | "gender"
      >
    >,
  ) => Promise<void>;
  outletOptions: OutletOption[];
  tenantId: string;
};

function format(value?: string) {
  const v = value?.trim();
  return v ? v : "";
}

function getInitials(worker: SchedulerWorkerRow): string {
  const base = worker.workerName?.trim() || worker.workerId?.trim() || "WK";
  const parts = base.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }

  return base.slice(0, 2).toUpperCase();
}

function getEmploymentShortLabel(employmentType: string): "FT" | "PT" {
  return employmentType.toLowerCase().includes("full") ? "FT" : "PT";
}

function getWorkingPackageLabel(value?: string): string {
  const match = value?.match(/^([1-7])_DAY$/);

  if (!match) {
    return "5 Days";
  }

  return `${match[1]} Days`;
}

function getAssignmentLabel(value?: string): string {
  return value === "FIXED" ? "Fixed" : "Floater";
}

function getPrimaryLocationLabel(
  worker: SchedulerWorkerRow,
  getOutletLabel: (locationId: string) => string,
): string {
  const firstLocation =
    worker.preferredLocations?.[0] || worker.preferredLocation || "";

  return firstLocation ? getOutletLabel(firstLocation) : "-";
}

function getPrimaryShiftLabel(worker: SchedulerWorkerRow): string {
  const firstShift = worker.fixedAssignmentSlots?.[0];

  if (!firstShift) {
    return "No fixed outlet / No fixed shift";
  }

  return `${firstShift.startTime} - ${firstShift.endTime}`;
}

function getUpdatedMeta(worker: SchedulerWorkerRow): {
  updatedAt: string;
  updatedBy: string;
} {
  const meta = worker as SchedulerWorkerRow & {
    updatedAt?: string;
    updated_at?: string;
    updatedBy?: string;
    updated_by?: string;
  };

  return {
    updatedAt: meta.updatedAt || meta.updated_at || "-",
    updatedBy: meta.updatedBy || meta.updated_by || "-",
  };
}

function getFixed(worker: SchedulerWorkerRow): "Y" | "N" {
  const hasPrimary = worker.preferredLocation?.trim();
  const hasAny = (worker.preferredLocations ?? []).some((l) => l.trim());
  return hasPrimary || hasAny ? "Y" : "N";
}
function formatFixedShifts(worker: SchedulerWorkerRow): React.ReactNode {
  const shifts = worker.fixedAssignmentSlots ?? [];

  if (shifts.length === 0) {
    return "-";
  }

  return (
    <div className="flex flex-col gap-1">
      {shifts
        .slice(0, 2)
        .map(
          (
            shift: NonNullable<
              SchedulerWorkerRow["fixedAssignmentSlots"]
            >[number],
            index: number,
          ) => {
            const key = [
              shift.locationId,
              shift.startTime,
              shift.endTime,
              index,
            ]
              .filter(Boolean)
              .join("-");

            return (
              <div key={key} className="leading-tight">
                <div className="text-sm leading-tight text-slate-700">
                  {shift.startTime} - {shift.endTime}
                  <span className="ml-1 text-slate-500">
                    {shift.locationLabel}
                  </span>
                </div>
              </div>
            );
          },
        )}

      {shifts.length > 2 && (
        <div className="text-xs text-slate-400">+{shifts.length - 2} more</div>
      )}
    </div>
  );
}

function formatFixedShiftTimes(worker: SchedulerWorkerRow): React.ReactNode {
  const shifts = worker.fixedAssignmentSlots ?? [];

  if (shifts.length === 0) {
    return "-";
  }

  return (
    <div className="flex flex-col gap-0.5">
      {shifts.slice(0, 2).map((shift, index) => (
        <span key={`${shift.startTime}-${shift.endTime}-${index}`}>
          {shift.startTime} - {shift.endTime}
        </span>
      ))}

      {shifts.length > 2 ? (
        <span className="text-[11px] text-slate-400">+{shifts.length - 2}</span>
      ) : null}
    </div>
  );
}
function inlineEditableCellClass() {
  return `
    group/cell
    relative
    flex
    items-center
    justify-between
    min-h-[36px]
    w-full
    rounded-lg
    border
    border-transparent
    px-2
    py-1
    transition
    hover:border-blue-200
    hover:bg-blue-50
  `;
}

function normalizeWorkerSkills(skills: string[] | undefined): string[] {
  return (skills ?? []).map((skill) => skill.trim()).filter(Boolean);
}

const LANGUAGE_OPTIONS = [
  { value: "", labelKey: "-" },
  { value: "en", labelKey: "scheduler.masterData.workers.languages.en" },
  { value: "zh", labelKey: "scheduler.masterData.workers.languages.zh" },
  { value: "ms", labelKey: "scheduler.masterData.workers.languages.ms" },
];

const GENDER_OPTIONS = [
  { value: "", label: "-" },
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
];
const PHONE_COUNTRY_OPTIONS = [
  { country: "SG", dialCode: "+65", label: "SG +65" },
  { country: "MY", dialCode: "+60", label: "MY +60" },
  { country: "ID", dialCode: "+62", label: "ID +62" },
  { country: "TH", dialCode: "+66", label: "TH +66" },
  { country: "VN", dialCode: "+84", label: "VN +84" },
  { country: "PH", dialCode: "+63", label: "PH +63" },
  { country: "CN", dialCode: "+86", label: "CN +86" },
  { country: "HK", dialCode: "+852", label: "HK +852" },
  { country: "TW", dialCode: "+886", label: "TW +886" },
  { country: "AU", dialCode: "+61", label: "AU +61" },
  { country: "IN", dialCode: "+91", label: "IN +91" },
  { country: "GB", dialCode: "+44", label: "GB +44" },
  { country: "US", dialCode: "+1", label: "US +1" },
];

function headerCls(extra = "", align: "left" | "center" = "center") {
  return [
    "sticky top-0 z-30 bg-slate-50/95 px-4 py-3 align-middle text-[11px] font-semibold uppercase tracking-wide shadow-sm backdrop-blur border-b border-slate-200",
    align === "left" ? "text-left" : "text-center",
    "text-slate-600 dark:bg-slate-900/95 dark:text-slate-300 dark:border-slate-800",
    extra,
  ].join(" ");
}

function cellCls(extra = "") {
  return ["px-3 py-2 text-sm text-slate-700 dark:text-slate-200", extra].join(
    " ",
  );
}

export function WorkerMdmDesktopTable({
  workers,
  selectedWorkerId,
  isDisablingWorker,
  workerActions,
  onSelectWorker,
  onViewProfileWorker,
  onEditWorker,
  onDisableWorker,
  onEnableWorker,
  onUpdateWorkerFields,
  outletOptions,
  tenantId,
}: Props) {
  const { t } = useI18n();
  const schedulerTenantConfig = getSchedulerTenantConfig(tenantId);

  const skillOptions = schedulerTenantConfig.skills.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  const skillLabelByValue = new Map(
    skillOptions.map((option) => [option.value, option.label]),
  );
  const [localWorkers, setLocalWorkers] =
    useState<SchedulerWorkerRow[]>(workers);

  useEffect(() => {
    setLocalWorkers(workers);
  }, [workers]);
  const [savingWorkerId, setSavingWorkerId] = useState<string | null>(null);
  const [copiedWorkerId, setCopiedWorkerId] = useState<string | null>(null);
  const [sentWorkerId, setSentWorkerId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editingPhoneValue, setEditingPhoneValue] = useState<string>("");
  const [editingPhoneCountryCode, setEditingPhoneCountryCode] =
    useState<string>("+65");
  const [editingSkillsValue, setEditingSkillsValue] = useState<string[]>([]);
  const [editingLocationsValue, setEditingLocationsValue] = useState<string[]>(
    [],
  );
  const [locationSearchValue, setLocationSearchValue] = useState<string>("");

  type InlineEditField =
    | "phone"
    | "employmentType"
    | "assignmentMode"
    | "workingPackage"
    | "skills"
    | "fixedLocation"
    | "joinDate"
    | "endDate"
    | "preferredLanguage"
    | "gender";

  const [editingCell, setEditingCell] = useState<{
    workerId: string;
    field: InlineEditField;
  } | null>(null);

  function isEditing(workerId: string, field: InlineEditField): boolean {
    return editingCell?.workerId === workerId && editingCell.field === field;
  }

  function startEditing(workerId: string, field: InlineEditField): void {
    setEditingCell({ workerId, field });
  }

  function stopEditing(): void {
    setEditingCell(null);
  }
  function showActionError(message: string) {
    setActionError(message);

    setTimeout(() => {
      setActionError(null);
    }, 2500);
  }

  function flashCopied(workerId: string): void {
    setCopiedWorkerId(workerId);

    setTimeout(() => {
      setCopiedWorkerId(null);
    }, 1500);
  }

  function flashRequested(workerId: string): void {
    setSentWorkerId(workerId);

    setTimeout(() => {
      setSentWorkerId(null);
    }, 1500);
  }

  function renderWorkerActionIcon(
    actionKey: WorkerMasterActionConfig["key"],
    worker: SchedulerWorkerRow,
  ) {
    if (actionKey === "viewProfile")
      return <UserRound className="h-3.5 w-3.5" />;
    if (actionKey === "copyAvailabilityLink") {
      return copiedWorkerId === worker.workerId ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Link2 className="h-3.5 w-3.5" />
      );
    }
    if (actionKey === "requestAvailability") {
      return sentWorkerId === worker.workerId ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <MessageCircle className="h-3.5 w-3.5" />
      );
    }
    if (actionKey === "edit") return <Pencil className="h-3.5 w-3.5" />;
    return <Ban className="h-3.5 w-3.5" />;
  }

  function getWorkerActionButtonClass(
    action: WorkerMasterActionConfig,
    worker: SchedulerWorkerRow,
  ): string {
    if (action.key === "viewProfile") {
      return "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-violet-200 bg-violet-50 text-violet-600 shadow-sm hover:bg-violet-100";
    }

    if (action.key === "copyAvailabilityLink") {
      return "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 shadow-sm hover:bg-indigo-100";
    }

    if (action.key === "requestAvailability") {
      return [
        "inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-sm transition",
        sentWorkerId === worker.workerId
          ? "border-emerald-200 bg-emerald-50 text-emerald-600"
          : "border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100",
      ].join(" ");
    }

    if (action.key === "edit") {
      return "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100";
    }

    if (action.key === "enable") {
      return "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 shadow-sm hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50";
    }

    return "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-600 shadow-sm hover:bg-red-100 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50";
  }

  const effectiveOutletOptions = outletOptions ?? [];

  const filteredLocations = effectiveOutletOptions.filter((location) => {
    const search = locationSearchValue.trim().toLowerCase();

    return (
      !editingLocationsValue.includes(location.id) &&
      (!search ||
        location.label.toLowerCase().includes(search) ||
        location.id.toLowerCase().includes(search))
    );
  });

  function getOutletLabel(locationId: string): string {
    return (
      effectiveOutletOptions.find((item) => item.id === locationId)?.label ??
      locationId
    );
  }
  function getLanguageLabel(value: string): string {
    const normalized = value.trim().toLowerCase();
    const option = LANGUAGE_OPTIONS.find((item) => item.value === normalized);

    return option ? t(option.labelKey) : format(value);
  }
  function splitPhoneValue(phone?: string): {
    dialCode: string;
    localNumber: string;
  } {
    const raw = (phone || "").trim();
    const matchedCountry = PHONE_COUNTRY_OPTIONS.find((option) =>
      raw.startsWith(option.dialCode),
    );

    if (!matchedCountry) {
      return {
        dialCode: "+65",
        localNumber: raw.replace(/\D/g, "").replace(/^65/, ""),
      };
    }

    return {
      dialCode: matchedCountry.dialCode,
      localNumber: raw.slice(matchedCountry.dialCode.length).replace(/\D/g, ""),
    };
  }

  return (
    <div className="hidden w-full md:block">
      {actionError ? (
        <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 shadow-sm">
          {actionError}
        </div>
      ) : null}

      <table className="w-full table-fixed divide-y divide-slate-200 dark:divide-slate-800">
        {/* Header */}
        <thead>
          <tr>
            <th className={headerCls("w-[250px]", "left")}>Worker</th>
            <th className={headerCls("w-[110px]", "left")}>Employment</th>
            <th className={headerCls("w-[150px]", "left")}>
              Assignment & Package
            </th>
            <th className={headerCls("w-[180px]", "left")}>Skills</th>
            <th className={headerCls("w-[280px]", "left")}>
              Preferred Location / Shift
            </th>
            <th className={headerCls("w-[130px]", "left")}>
              Preferred Language
            </th>
            <th className={headerCls("w-[110px]", "left")}>Gender</th>
            {/* <th className={headerCls("w-[130px]", "left")}>Updated</th> */}
            <th className={headerCls("w-[150px]", "left")}>Actions</th>
          </tr>
        </thead>

        {/* Body */}
        <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950/20">
          {localWorkers.map((w) => {
            const isSelected = selectedWorkerId === w.workerId;
            const isActive = w.status.toLowerCase() === "active";
            const cleanSkills = normalizeWorkerSkills(w.skills);
            const initials = getInitials(w);
            const employmentShort = getEmploymentShortLabel(w.employmentType);
            const updatedMeta = getUpdatedMeta(w);
            const primaryLocation = getPrimaryLocationLabel(w, getOutletLabel);
            const primaryShift = getPrimaryShiftLabel(w);

            return (
              <tr
                key={w.workerId}
                // onClick={(e) => {
                //   const target = e.target as HTMLElement;

                //   if (
                //     target.closest("button") ||
                //     target.closest("select") ||
                //     target.closest("input") ||
                //     target.closest("textarea") ||
                //     target.closest("[data-inline-edit='true']")
                //   ) {
                //     return;
                //   }

                //   onSelectWorker(w);
                // }}
                className={`group transition-all ${
                  isSelected
                    ? "bg-blue-50 dark:bg-blue-950/20"
                    : "hover:bg-slate-50 hover:shadow-sm dark:hover:bg-slate-900/40"
                }`}
              >
                {/* WORKER */}
                <td className={cellCls("align-top cursor-pointer")}>
                  <div className="flex items-center gap-3">
                    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700 ring-1 ring-blue-100">
                      {initials}

                      <span
                        className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          isActive ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                    </div>

                    <div className="min-w-0 leading-tight">
                      <div className="truncate font-semibold text-slate-900 dark:text-white">
                        {format(w.workerName) || "-"}
                      </div>

                      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                        <span
                          className="max-w-[180px] truncate"
                          title={w.workerId}
                        >
                          {w.workerId}
                        </span>

                        <span
                          onClick={(event) => {
                            event.stopPropagation();
                          }}
                        >
                          <AxCopyButton text={w.workerId} size="xs" />
                        </span>
                      </div>

                      {isEditing(w.workerId, "phone") ? (
                        <div
                          data-inline-edit="true"
                          className="mt-1 flex max-w-[250px] items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={editingPhoneCountryCode}
                            disabled={savingWorkerId === w.workerId}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              setEditingPhoneCountryCode(e.target.value);
                            }}
                            className="h-8 w-[92px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
                          >
                            {PHONE_COUNTRY_OPTIONS.map((option) => (
                              <option
                                key={option.dialCode}
                                value={option.dialCode}
                              >
                                {option.label}
                              </option>
                            ))}
                          </select>

                          <input
                            autoFocus
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={editingPhoneValue}
                            disabled={savingWorkerId === w.workerId}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              setEditingPhoneValue(
                                e.target.value.replace(/\D/g, ""),
                              );
                            }}
                            onKeyDown={async (e) => {
                              if (e.key === "Escape") {
                                stopEditing();
                                setEditingPhoneValue("");
                                setEditingPhoneCountryCode("+65");
                                return;
                              }

                              if (e.key !== "Enter") return;

                              const cleanPhone = editingPhoneValue.replace(
                                /\D/g,
                                "",
                              );

                              setSavingWorkerId(w.workerId);
                              try {
                                await onUpdateWorkerFields(w, {
                                  phone: cleanPhone
                                    ? `${editingPhoneCountryCode} ${cleanPhone}`
                                    : "",
                                });
                              } finally {
                                setSavingWorkerId(null);
                                stopEditing();
                                setEditingPhoneValue("");
                                setEditingPhoneCountryCode("+65");
                              }
                            }}
                            className="h-8 w-[86px] rounded-lg border border-blue-200 bg-white px-2 text-[11px] text-slate-700 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                            placeholder="81234567"
                          />

                          <button
                            type="button"
                            disabled={savingWorkerId === w.workerId}
                            onClick={async (e) => {
                              e.stopPropagation();

                              const cleanPhone = editingPhoneValue.replace(
                                /\D/g,
                                "",
                              );

                              setSavingWorkerId(w.workerId);
                              try {
                                await onUpdateWorkerFields(w, {
                                  phone: cleanPhone
                                    ? `${editingPhoneCountryCode} ${cleanPhone}`
                                    : "",
                                });
                              } finally {
                                setSavingWorkerId(null);
                                stopEditing();
                                setEditingPhoneValue("");
                                setEditingPhoneCountryCode("+65");
                              }
                            }}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-[12px] font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            title={t(
                              "scheduler.masterData.workers.form.actions.saveChanges",
                            )}
                          >
                            ✓
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              stopEditing();
                              setEditingPhoneValue("");
                              setEditingPhoneCountryCode("+65");
                            }}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-[12px] font-bold text-slate-400 transition hover:bg-slate-50 hover:text-slate-600"
                            title={t("scheduler.common.cancel")}
                          >
                            ×
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          data-inline-edit="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            const parsedPhone = splitPhoneValue(w.phone);
                            setEditingPhoneCountryCode(parsedPhone.dialCode);
                            setEditingPhoneValue(parsedPhone.localNumber);
                            startEditing(w.workerId, "phone");
                          }}
                          className="group/cell mt-1 flex min-h-[28px] max-w-[230px] items-center justify-between gap-2 rounded-lg border border-transparent px-2 py-1 text-left transition hover:border-blue-200 hover:bg-blue-50"
                        >
                          <span className="min-w-0 truncate text-[11px] font-medium text-slate-400 group-hover/cell:text-blue-700">
                            {format(w.phone) || "No phone"}
                          </span>

                          <Pencil className="h-3 w-3 shrink-0 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                        </button>
                      )}
                    </div>
                  </div>
                </td>

                {/* EMPLOYMENT */}
                <td className={cellCls("align-top")} data-inline-edit="true">
                  {isEditing(w.workerId, "employmentType") ? (
                    <select
                      autoFocus
                      defaultValue={
                        w.employmentType.toLowerCase().includes("full")
                          ? "full-time"
                          : "part-time"
                      }
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => stopEditing()}
                      onChange={async (e) => {
                        const nextValue = e.target.value as
                          | "full-time"
                          | "part-time";

                        setSavingWorkerId(w.workerId);
                        try {
                          await onUpdateWorkerFields(w, {
                            employmentType: nextValue,
                          });
                        } finally {
                          setSavingWorkerId(null);
                          stopEditing();
                        }
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <option value="full-time">
                        {t("scheduler.masterData.workers.filters.fullTime")}
                      </option>
                      <option value="part-time">
                        {t("scheduler.masterData.workers.filters.partTime")}
                      </option>
                    </select>
                  ) : (
                    <button
                      type="button"
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "employmentType");
                      }}
                      className={inlineEditableCellClass()}
                    >
                      <span
                        className={`inline-flex min-w-[34px] justify-center rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          employmentShort === "PT"
                            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                            : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                        }`}
                      >
                        {employmentShort}
                      </span>

                      <Pencil className="h-3 w-3 shrink-0 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                {/* ASSIGNMENT & PACKAGE */}
                <td className={cellCls("align-top")} data-inline-edit="true">
                  {isEditing(w.workerId, "assignmentMode") ? (
                    <div
                      className="flex w-full flex-col gap-1"
                      onClick={(e) => e.stopPropagation()}
                      onBlur={(e) => {
                        if (
                          !e.currentTarget.contains(
                            e.relatedTarget as Node | null,
                          )
                        ) {
                          stopEditing();
                        }
                      }}
                    >
                      <select
                        autoFocus
                        value={w.assignmentMode || "FLOATER"}
                        disabled={savingWorkerId === w.workerId}
                        onClick={(e) => e.stopPropagation()}
                        onChange={async (e) => {
                          const nextValue = e.target.value as
                            | "FIXED"
                            | "FLOATER";

                          setLocalWorkers((prev) =>
                            prev.map((item) =>
                              item.workerId === w.workerId
                                ? { ...item, assignmentMode: nextValue }
                                : item,
                            ),
                          );

                          setSavingWorkerId(w.workerId);
                          try {
                            await onUpdateWorkerFields(w, {
                              assignmentMode: nextValue,
                            });
                          } finally {
                            setSavingWorkerId(null);
                            stopEditing();
                          }
                        }}
                        className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <option value="FLOATER">
                          {t("scheduler.masterData.workers.floater")}
                        </option>
                        <option value="FIXED">
                          {t("scheduler.masterData.workers.fixedOutlet")}
                        </option>
                      </select>

                      <select
                        value={w.workingPackage || "5_DAY"}
                        disabled={savingWorkerId === w.workerId}
                        onClick={(e) => e.stopPropagation()}
                        onChange={async (e) => {
                          const nextValue = e.target
                            .value as SchedulerWorkerRow["workingPackage"];

                          setLocalWorkers((prev) =>
                            prev.map((item) =>
                              item.workerId === w.workerId
                                ? { ...item, workingPackage: nextValue }
                                : item,
                            ),
                          );

                          setSavingWorkerId(w.workerId);
                          try {
                            await onUpdateWorkerFields(w, {
                              workingPackage: nextValue,
                            });
                          } finally {
                            setSavingWorkerId(null);
                            stopEditing();
                          }
                        }}
                        className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        {[
                          "1_DAY",
                          "2_DAY",
                          "3_DAY",
                          "4_DAY",
                          "5_DAY",
                          "6_DAY",
                          "7_DAY",
                        ].map((workingPackage) => {
                          const dayCount = workingPackage.replace("_DAY", "");

                          return (
                            <option key={workingPackage} value={workingPackage}>
                              {dayCount}{" "}
                              {t(
                                "scheduler.masterData.workers.form.fixedAssignments.fields.day",
                              )}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "assignmentMode");
                      }}
                      className="group/cell relative flex min-h-[36px] w-full items-center justify-between rounded-lg border border-transparent px-2 py-1 transition hover:border-blue-200 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            w.assignmentMode === "FLOATER"
                              ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                              : "bg-violet-50 text-violet-700 ring-1 ring-violet-200"
                          }`}
                        >
                          {getAssignmentLabel(w.assignmentMode)}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {getWorkingPackageLabel(w.workingPackage)}
                        </span>
                      </div>
                      <Pencil className="h-3 w-3 shrink-0 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                {/* SKILLS */}
                <td className={cellCls("align-top")} data-inline-edit="true">
                  {isEditing(w.workerId, "skills") ? (
                    <div
                      className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700 dark:bg-slate-900"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <AxTagInput
                        value={editingSkillsValue}
                        options={skillOptions}
                        placeholder={t(
                          "scheduler.masterData.workers.form.placeholders.typeSkill",
                        )}
                        addLabel={t("common.add")}
                        disabled={savingWorkerId === w.workerId}
                        allowCustom={false}
                        dropdownClassName="max-h-56"
                        onChange={setEditingSkillsValue}
                      />

                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            stopEditing();
                            setEditingSkillsValue([]);
                          }}
                          className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100"
                        >
                          {t("scheduler.common.cancel")}
                        </button>

                        <button
                          type="button"
                          disabled={savingWorkerId === w.workerId}
                          onClick={async () => {
                            setSavingWorkerId(w.workerId);
                            try {
                              await onUpdateWorkerFields(w, {
                                skills: editingSkillsValue,
                              });
                            } finally {
                              setSavingWorkerId(null);
                              stopEditing();
                              setEditingSkillsValue([]);
                            }
                          }}
                          className="rounded-lg bg-blue-600 px-2 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {savingWorkerId === w.workerId
                            ? t("scheduler.common.saving")
                            : t(
                                "scheduler.masterData.workers.form.actions.saveChanges",
                              )}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "skills");
                        setEditingSkillsValue(cleanSkills);
                      }}
                      className={inlineEditableCellClass()}
                    >
                      {cleanSkills.length > 0 ? (
                        <>
                          {cleanSkills.slice(0, 2).map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-100"
                            >
                              {skill}
                            </span>
                          ))}

                          {cleanSkills.length > 2 ? (
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                              +{cleanSkills.length - 2}
                            </span>
                          ) : null}
                        </>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}

                      <Pencil className="ml-auto h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                {/* PREFERRED LOCATION / SHIFT */}
                <td className={cellCls("min-w-[300px] text-left align-top")}>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    {isEditing(w.workerId, "fixedLocation") ? (
                      <div
                        className="relative w-[300px] rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xl dark:border-slate-700 dark:bg-slate-900"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          autoFocus
                          value={locationSearchValue}
                          disabled={savingWorkerId === w.workerId}
                          placeholder={t(
                            "scheduler.masterData.workers.columns.fixedLocation",
                          )}
                          onChange={(e) =>
                            setLocationSearchValue(e.target.value)
                          }
                          className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                        />

                        <div className="mt-2 max-h-36 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950/60">
                          {filteredLocations.length > 0 ? (
                            filteredLocations.map((location) => (
                              <button
                                key={location.id}
                                type="button"
                                disabled={savingWorkerId === w.workerId}
                                onClick={() => {
                                  setEditingLocationsValue((prev) =>
                                    prev.includes(location.id)
                                      ? prev
                                      : [...prev, location.id],
                                  );
                                  setLocationSearchValue("");
                                }}
                                className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-blue-950/30"
                              >
                                <span className="font-medium">
                                  {location.label}
                                </span>
                                <span className="ml-2 max-w-[90px] truncate text-[10px] text-slate-400">
                                  {location.id}
                                </span>
                              </button>
                            ))
                          ) : (
                            <div className="px-2 py-3 text-xs text-slate-400">
                              -
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                          {editingLocationsValue.length > 0 ? (
                            editingLocationsValue.map((locationId, index) => (
                              <span
                                key={locationId}
                                className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700"
                              >
                                <span className="max-w-[150px] truncate">
                                  {getOutletLabel(locationId)}
                                </span>

                                {index === 0 ? (
                                  <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] uppercase text-white">
                                    {t(
                                      "scheduler.masterData.workers.form.primary",
                                    )}
                                  </span>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingLocationsValue((prev) =>
                                      prev.filter(
                                        (item) => item !== locationId,
                                      ),
                                    );
                                  }}
                                  className="ml-1 text-blue-500 hover:text-blue-800"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </div>

                        <div className="mt-3 flex justify-end gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => {
                              stopEditing();
                              setEditingLocationsValue([]);
                              setLocationSearchValue("");
                            }}
                            className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            {t("scheduler.common.cancel")}
                          </button>

                          <button
                            type="button"
                            disabled={savingWorkerId === w.workerId}
                            onClick={async () => {
                              const primaryLocation =
                                editingLocationsValue[0] || "";

                              setSavingWorkerId(w.workerId);
                              try {
                                await onUpdateWorkerFields(w, {
                                  preferredLocation: primaryLocation,
                                  preferredLocations: editingLocationsValue,
                                });
                              } finally {
                                setSavingWorkerId(null);
                                stopEditing();
                                setEditingLocationsValue([]);
                                setLocationSearchValue("");
                              }
                            }}
                            className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                          >
                            {savingWorkerId === w.workerId
                              ? t("scheduler.common.saving")
                              : t(
                                  "scheduler.masterData.workers.form.actions.saveChanges",
                                )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={savingWorkerId === w.workerId}
                        onClick={(e) => {
                          e.stopPropagation();
                          startEditing(w.workerId, "fixedLocation");
                          setLocationSearchValue("");
                          setEditingLocationsValue(
                            w.preferredLocations &&
                              w.preferredLocations.length > 0
                              ? w.preferredLocations
                              : w.preferredLocation
                                ? [w.preferredLocation]
                                : [],
                          );
                        }}
                        className="group/location flex min-h-[36px] w-full items-center gap-2 rounded-lg border border-transparent px-2 py-1 text-left transition hover:border-blue-200 hover:bg-blue-50"
                      >
                        <span className="shrink-0 text-xs">📍</span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {w.preferredLocations?.length
                              ? getOutletLabel(w.preferredLocations[0])
                              : w.preferredLocation
                                ? getOutletLabel(w.preferredLocation)
                                : "-"}
                          </span>

                          {/* <span className="mt-0.5 block truncate text-[11px] text-slate-400 dark:text-slate-500">
                            {w.preferredLocations && w.preferredLocations.length > 1
                              ? t("scheduler.masterData.workers.outlets.moreCount").replace(
                                "{{count}}",
                                String(w.preferredLocations.length - 1)
                              )
                              : t("scheduler.masterData.workers.columns.fixedLocation")}
                          </span> */}
                        </span>

                        <Pencil className="h-3 w-3 shrink-0 opacity-0 text-slate-400 transition group-hover/location:opacity-60" />
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditWorker(w);
                      }}
                      className="group/shift flex min-h-[36px] w-full items-center gap-2 rounded-lg border border-transparent px-2 py-1 text-left transition hover:border-violet-200 hover:bg-violet-50"
                      title={t("scheduler.common.edit")}
                    >
                      <span className="shrink-0 text-xs">🕒</span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                          {formatFixedShiftTimes(w)}
                        </span>

                        {/* <span className="mt-0.5 block truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {t("scheduler.masterData.workers.columns.fixedShifts")}
                        </span> */}
                      </span>

                      <Pencil className="h-3 w-3 shrink-0 opacity-0 text-violet-400 transition group-hover/shift:opacity-70" />
                    </button>
                  </div>
                </td>

                {/* PREFERRED LANGUAGE */}
                <td
                  className={cellCls("align-top text-slate-500")}
                  data-inline-edit="true"
                >
                  {isEditing(w.workerId, "preferredLanguage") ? (
                    <select
                      autoFocus
                      defaultValue={w.preferredLanguage || ""}
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => stopEditing()}
                      onChange={async (e) => {
                        setSavingWorkerId(w.workerId);
                        try {
                          await onUpdateWorkerFields(w, {
                            preferredLanguage: e.target.value,
                          });
                        } finally {
                          setSavingWorkerId(null);
                          stopEditing();
                        }
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {LANGUAGE_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {t(item.labelKey)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "preferredLanguage");
                      }}
                      className={inlineEditableCellClass()}
                    >
                      <span className="text-[12px] font-semibold text-slate-900 dark:text-slate-100">
                        {getLanguageLabel(w.preferredLanguage || "") || "-"}
                      </span>
                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                {/* GENDER */}
                <td
                  className={cellCls("align-top text-slate-500")}
                  data-inline-edit="true"
                >
                  {isEditing(w.workerId, "gender") ? (
                    <select
                      autoFocus
                      defaultValue={w.gender || ""}
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={() => stopEditing()}
                      onChange={async (e) => {
                        setSavingWorkerId(w.workerId);
                        try {
                          await onUpdateWorkerFields(w, {
                            gender: e.target.value,
                          });
                        } finally {
                          setSavingWorkerId(null);
                          stopEditing();
                        }
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {GENDER_OPTIONS.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "gender");
                      }}
                      className={inlineEditableCellClass()}
                    >
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          w.gender === "Male"
                            ? "bg-blue-50 text-blue-700"
                            : w.gender === "Female"
                              ? "bg-pink-50 text-pink-700"
                              : "bg-slate-50 text-slate-400"
                        }`}
                      >
                        {format(w.gender) || "-"}
                      </span>

                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                {/* UPDATED */}
                {/* <td className={cellCls("align-top")}>
                  <div className="leading-tight">
                    <div className="text-xs font-medium text-slate-700">
                      {updatedMeta.updatedAt}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {updatedMeta.updatedBy}
                    </div>
                  </div>
                </td> */}

                {/* ACTIONS */}
                <td className={cellCls("align-top text-left")}>
                  <div className="flex justify-start gap-2">
                    {workerActions
                      .filter((action) => action.visible(w))
                      .map((action) => (
                        <button
                          key={action.key}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();

                            void action.execute(w, {
                              onViewProfile: onViewProfileWorker,
                              onEdit: onEditWorker,
                              onDisable: onDisableWorker,
                              onEnable: onEnableWorker,
                              onCopied: flashCopied,
                              onRequested: flashRequested,
                              onError: showActionError,
                            });
                          }}
                          disabled={
                            isDisablingWorker &&
                            (action.key === "disable" ||
                              action.key === "enable")
                          }
                          className={getWorkerActionButtonClass(action, w)}
                          title={action.title}
                          aria-label={action.label}
                        >
                          {renderWorkerActionIcon(action.key, w)}
                        </button>
                      ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
