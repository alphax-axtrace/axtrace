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

import { useState } from "react";
import {
  Ban,
  Pencil,
  RotateCcw,
  CalendarCheck2,
  Link2,
  Check,
} from "lucide-react";
import type { SchedulerWorkerRow } from "./WorkerFormModal";

type TranslateFn = (key: string) => string;
type OutletOption = {
  id: string;
  label: string;
};
type Props = {
  t: TranslateFn;
  workers: SchedulerWorkerRow[];
  selectedWorkerId?: string;
  isDisablingWorker: boolean;
  onSelectWorker: (worker: SchedulerWorkerRow) => void;
  onEditWorker: (worker: SchedulerWorkerRow) => void;
  onDisableWorker: (worker: SchedulerWorkerRow) => void;
  onEnableWorker: (worker: SchedulerWorkerRow) => Promise<void>;
  onUpdateWorkerFields: (
    worker: SchedulerWorkerRow,
    patch: Partial<Pick<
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
    >>
  ) => Promise<void>;
  outletOptions: OutletOption[];
};

function format(value?: string) {
  const v = value?.trim();
  return v ? v : "";
}

function getFixed(worker: SchedulerWorkerRow): "Y" | "N" {
  const hasPrimary = worker.preferredLocation?.trim();
  const hasAny = (worker.preferredLocations ?? []).some((l) => l.trim());
  return hasPrimary || hasAny ? "Y" : "N";
}

function getReliabilityClass(value?: string): string {
  const v = value?.toLowerCase();
  if (v === "good") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300";
  if (v === "warning") return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
  if (v === "risk") return "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300";
  return "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
}
const SKILL_OPTIONS = ["DW", "KH", "SC", "CC"];
function normalizeWorkerSkills(skills: string[] | undefined): string[] {
  const allowed = new Set(SKILL_OPTIONS);

  return (skills ?? [])
    .map((skill) => skill.trim().toUpperCase())
    .filter((skill) => allowed.has(skill));
}
const LANGUAGE_OPTIONS = [
  { value: "", labelKey: "-" },
  { value: "en", labelKey: "scheduler.masterData.workers.languages.en" },
  { value: "zh", labelKey: "scheduler.masterData.workers.languages.zh" },
  { value: "ms", labelKey: "scheduler.masterData.workers.languages.ms" },
];

const GENDER_OPTIONS = [
  { value: "", label: "—" },
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
];
function toggleSkill(current: string[], skill: string): string[] {
  return current.includes(skill)
    ? current.filter((item) => item !== skill)
    : [...current, skill];
}
function headerCls(extra = "", align: "left" | "center" = "center") {
  return [
    "sticky top-0 z-30 bg-slate-50/95 px-4 py-3 align-middle text-[11px] font-semibold uppercase tracking-wide shadow-sm backdrop-blur border-b border-slate-200",
    align === "left" ? "text-left" : "text-center",
    "text-slate-600 dark:bg-slate-900/95 dark:text-slate-300 dark:border-slate-800",
    extra,
  ].join(" ");
}

function cellCls(extra = "") {
  return ["px-4 py-3 text-sm text-slate-700 dark:text-slate-200", extra].join(" ");
}

export function WorkerMdmDesktopTable({
  t,
  workers,
  selectedWorkerId,
  isDisablingWorker,
  onSelectWorker,
  onEditWorker,
  onDisableWorker,
  onEnableWorker,
  onUpdateWorkerFields,
  outletOptions,
}: Props) {


  const [savingWorkerId, setSavingWorkerId] = useState<string | null>(null);
const [copiedWorkerId, setCopiedWorkerId] =
  useState<string | null>(null);
const [sentWorkerId, setSentWorkerId] =
  useState<string | null>(null);
const [actionError, setActionError] =
  useState<string | null>(null);
  const [editingPhoneValue, setEditingPhoneValue] = useState<string>("");
  const [editingSkillsValue, setEditingSkillsValue] = useState<string[]>([]);
  const [editingLocationsValue, setEditingLocationsValue] =
    useState<string[]>([]);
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
  async function handleAvailabilityRequest(worker: SchedulerWorkerRow) {
    if (!worker.phone?.trim()) {
      showActionError("Worker phone number is missing");
      return;
    }
    const response = await fetch("/api/workforce/availability/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        worker_id: worker.workerId,
        worker_name: worker.workerName,
        phone: worker.phone,
        preferred_language: worker.preferredLanguage,
        employment_type: worker.employmentType,
      }),
    });

    if (!response.ok) {
      showActionError("Failed to create availability request");
      return;
    }

    const result = (await response.json()) as {
      ok?: boolean;
      backend_send?: boolean;
      phone: string;
      message: string;
      cru_response?: unknown;
    };

if (result.ok) {
  setSentWorkerId(worker.workerId);

  setTimeout(() => {
    setSentWorkerId(null);
  }, 1500);
}

if (result.ok && result.backend_send) {
  return;
}

    // KEEP: backward-compatible fallback for old/manual WhatsApp flow
    if (result.phone && result.message) {
      const phone = result.phone.replace(/\D/g, "");

      const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(
        result.message,
      )}`;

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      return;
    }

    showActionError("Failed to send availability request");
  }

  async function handleCopyAvailabilityLink(worker: SchedulerWorkerRow) {
  if (!worker.phone?.trim()) {
    showActionError("Worker phone number is missing");
    return;
  }

  const response = await fetch("/api/workforce/availability/request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      mode: "copy_link",
      worker_id: worker.workerId,
      worker_name: worker.workerName,
      phone: worker.phone,
      preferred_language: worker.preferredLanguage,
      employment_type: worker.employmentType,
    }),
  });

  if (!response.ok) {
    showActionError("Failed to create availability link");
    return;
  }

  const result = (await response.json()) as {
    url?: string;
  };

  if (!result.url) {
    showActionError("Availability link missing");
    return;
  }

  await navigator.clipboard.writeText(result.url);

  setCopiedWorkerId(worker.workerId);

setTimeout(() => {
  setCopiedWorkerId(null);
}, 1500);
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
            <th className={headerCls("w-[220px]", "left")}>{t("scheduler.masterData.workers.columns.name")}</th>
            <th className={headerCls("w-[120px]", "left")}>{t("scheduler.masterData.workers.columns.phoneNumber")}</th>
            <th className={headerCls("w-[100px]", "left")}>{t("scheduler.masterData.workers.columns.status")}</th>
            <th className={headerCls("w-[80px]", "left")}>{t("scheduler.masterData.workers.columns.employmentType")}</th>
<th className={headerCls("w-[110px]", "left")}>{t("scheduler.masterData.workers.columns.assignmentMode")}</th>
<th className={headerCls("w-[90px]", "left")}>{t("scheduler.masterData.workers.columns.workingPackage")}</th>
            <th className={headerCls("w-[100px]", "left")}>{t("scheduler.masterData.workers.columns.skills")}</th>
            <th className={headerCls("w-[180px]")}>{t("scheduler.masterData.workers.columns.fixedLocation")}</th>
            <th className={headerCls("w-[90px]")}>{t("scheduler.masterData.workers.columns.joinDate")}</th>
            <th className={headerCls("w-[90px]")}>{t("scheduler.masterData.workers.columns.endDate")}</th>
            <th className={headerCls("w-[80px]")}>{t("scheduler.masterData.workers.columns.preferredLanguage")}</th>
            <th className={headerCls("w-[80px]")}>{t("scheduler.masterData.workers.columns.gender")}</th>
            <th className={headerCls("w-[100px] text-right")}>{t("scheduler.masterData.workers.columns.actions")}</th>
          </tr>
        </thead>

        {/* Body */}
        <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950/20">
          {workers.map((w) => {
            const isSelected = selectedWorkerId === w.workerId;
            const isActive = w.status.toLowerCase() === "active";

            const cleanSkills = normalizeWorkerSkills(w.skills);

            return (
              <tr
                key={w.workerId}
                onClick={(e) => {
                  const target = e.target as HTMLElement;

                  if (
                    target.closest("button") ||
                    target.closest("select") ||
                    target.closest("input") ||
                    target.closest("textarea") ||
                    target.closest("[data-inline-edit='true']")
                  ) {
                    return;
                  }

                  onSelectWorker(w);
                }}
                className={`group transition-all ${isSelected
                  ? "bg-blue-50 dark:bg-blue-950/20"
                  : "hover:bg-slate-50 hover:shadow-sm dark:hover:bg-slate-900/40"
                  }`}
              >
                {/* NAME + ID */}
                <td className={cellCls("align-top cursor-pointer")}>
                  <div className="flex flex-col leading-tight">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {format(w.workerName)}
                    </span>
                    <span className="mt-1 max-w-[220px] text-[11px] text-slate-400 truncate group-hover:whitespace-normal group-hover:break-words">
                      {w.workerId}
                    </span>
                  </div>
                </td>

                <td className={cellCls()} data-inline-edit="true">
                  {isEditing(w.workerId, "phone") ? (
                    <input
                      autoFocus
                      value={editingPhoneValue}
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setEditingPhoneValue(e.target.value)}
                      onBlur={async () => {
                        const nextPhone = editingPhoneValue.trim();
                        const currentPhone = (w.phone || "").trim();

                        if (nextPhone !== currentPhone) {
                          setSavingWorkerId(w.workerId);
                          try {
                            await onUpdateWorkerFields(w, { phone: nextPhone });
                          } finally {
                            setSavingWorkerId(null);
                          }
                        }

                        stopEditing();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.currentTarget.blur();
                        }

                        if (e.key === "Escape") {
                          stopEditing();
                          setEditingPhoneValue("");
                        }
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    />
                  ) : (
                    <button
                      type="button"
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "phone");;
                        setEditingPhoneValue(w.phone || "");
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:border-blue-900/40 dark:hover:bg-blue-950/30"
                    >
                      <span>
                        {savingWorkerId === w.workerId
                          ? t("scheduler.common.saving")
                          : format(w.phone)}
                      </span>

                      {/* ✎ EDIT ICON */}
                      <span className="opacity-0 text-xs text-slate-400 transition group-hover/cell:opacity-60">
                        ✎
                      </span>
                    </button>
                  )}
                </td>

                {/* STATUS */}
                <td className={cellCls()} data-inline-edit="true">
                  <button
                    type="button"
                    disabled={savingWorkerId === w.workerId || isDisablingWorker}
                    onClick={async (e) => {
                      e.stopPropagation();
                      const nextStatus = isActive ? "inactive" : "active";

                      setSavingWorkerId(w.workerId);
                      try {
                        await onUpdateWorkerFields(w, { status: nextStatus });
                      } finally {
                        setSavingWorkerId(null);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${isActive
                      ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300"
                      : "bg-slate-200 text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    title={t("scheduler.common.edit")}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {savingWorkerId === w.workerId
                      ? t("scheduler.common.saving")
                      : w.status}
                  </button>
                </td>

                <td className={cellCls()} data-inline-edit="true">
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
                        const nextValue = e.target.value as "full-time" | "part-time";

                        setSavingWorkerId(w.workerId);
                        try {
                          await onUpdateWorkerFields(w, { employmentType: nextValue });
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
                        startEditing(w.workerId, "employmentType");;
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60 dark:text-slate-200 dark:hover:border-blue-900/40 dark:hover:bg-blue-950/30 dark:hover:text-blue-300"
                      title={t("scheduler.common.edit")}
                    >
                      <span>
                        {savingWorkerId === w.workerId
                          ? t("scheduler.common.saving")
                          : format(w.employmentType)}
                      </span>

                      {/* ✎ ICON */}
                      <Pencil className="h-3 w-3 opacity-0 transition group-hover/cell:opacity-60 text-slate-400" />
                    </button>
                  )}
</td>

{/* ASSIGNMENT MODE */}
<td className={cellCls()} data-inline-edit="true">
  <select
    value={w.assignmentMode || "FIXED"}
    disabled={savingWorkerId === w.workerId}
    onClick={(e) => e.stopPropagation()}
    onChange={async (e) => {
      const nextValue =
        e.target.value as "FIXED" | "FLOATER";

      setSavingWorkerId(w.workerId);

      try {
        await onUpdateWorkerFields(w, {
          assignmentMode: nextValue,
        });
      } finally {
        setSavingWorkerId(null);
      }
    }}
    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
  >
    <option value="FIXED">
      {t("scheduler.masterData.workers.fixedOutlet")}
    </option>

    <option value="FLOATER">
      {t("scheduler.masterData.workers.floater")}
    </option>
  </select>
</td>
{/* WORKING PACKAGE */}
<td className={cellCls()} data-inline-edit="true">
  <select
    value={w.workingPackage || "5_DAY"}
    disabled={savingWorkerId === w.workerId}
    onClick={(e) => e.stopPropagation()}
    onChange={async (e) => {
      const nextValue =
        e.target.value as "4_DAY" | "5_DAY" | "6_DAY";

      setSavingWorkerId(w.workerId);

      try {
        await onUpdateWorkerFields(w, {
          workingPackage: nextValue,
        });
      } finally {
        setSavingWorkerId(null);
      }
    }}
    className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
  >
<option value="4_DAY">
  {t("scheduler.masterData.workers.fourDay")}
</option>
    <option value="5_DAY">
      {t("scheduler.masterData.workers.fiveDay")}
    </option>

    <option value="6_DAY">
      {t("scheduler.masterData.workers.sixDay")}
    </option>
  </select>
</td>
{/* SKILLS */}
                <td className={cellCls()} data-inline-edit="true">
                  {isEditing(w.workerId, "skills") ? (
                    <div
                      className="rounded-xl border border-slate-200 bg-white p-2 shadow-sm dark:border-slate-700 dark:bg-slate-900"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex flex-wrap gap-1.5">
                        {SKILL_OPTIONS.map((skill) => {
                          const active = editingSkillsValue.includes(skill);

                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => {
                                setEditingSkillsValue((prev) => toggleSkill(prev, skill));
                              }}
                              className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${active
                                ? "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300"
                                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
                                }`}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            stopEditing();
                            setEditingSkillsValue([]);
                          }}
                          className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {t("scheduler.common.cancel")}
                        </button>

                        <button
                          type="button"
                          disabled={savingWorkerId === w.workerId}
                          onClick={async () => {
                            setSavingWorkerId(w.workerId);
                            try {
                              await onUpdateWorkerFields(w, { skills: editingSkillsValue });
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
                            : t("scheduler.masterData.workers.form.actions.saveChanges")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "skills");;
                        setEditingSkillsValue(cleanSkills);
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:border-blue-900/40 dark:hover:bg-blue-950/30"
                    >
                      <span>
                        {cleanSkills.length
                          ? `${cleanSkills.slice(0, 2).join(", ")}${cleanSkills.length > 2 ? ` +${cleanSkills.length - 2}` : ""
                          }`
                          : ""}
                      </span>

                      {/* ✎ ICON */}
                      <Pencil className="h-3 w-3 opacity-0 transition group-hover/cell:opacity-60 text-slate-400" />
                    </button>
                  )}
                </td>

                <td className={cellCls("text-center")} data-inline-edit="true">
                  {isEditing(w.workerId, "fixedLocation") ? (
                    <div
                      className="relative w-[280px] rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xl dark:border-slate-700 dark:bg-slate-900"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        autoFocus
                        value={locationSearchValue}
                        disabled={savingWorkerId === w.workerId}
                        placeholder="Search outlet..."
                        onChange={(e) => setLocationSearchValue(e.target.value)}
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
                                  prev.includes(location.id) ? prev : [...prev, location.id]
                                );
                                setLocationSearchValue("");
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-xs text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-blue-950/30"
                            >
                              <span className="font-medium">{location.label}</span>
                              <span className="ml-2 max-w-[90px] truncate text-[10px] text-slate-400">
                                {location.id}
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="px-2 py-3 text-xs text-slate-400">
                            No outlet found
                          </div>
                        )}
                      </div>

                      <div className="mt-3 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                        {editingLocationsValue.length > 0 ? (
                          editingLocationsValue.map((locationId, index) => (
                            <span
                              key={locationId}
                              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300"
                            >
                              <span className="max-w-[150px] truncate">
                                {getOutletLabel(locationId)}
                              </span>

                              {index === 0 ? (
                                <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] uppercase text-white">
                                  Primary
                                </span>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => {
                                  setEditingLocationsValue((prev) =>
                                    prev.filter((item) => item !== locationId)
                                  );
                                }}
                                className="ml-1 text-blue-500 hover:text-blue-800"
                              >
                                ×
                              </button>
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">No fixed outlet</span>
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
                            const primaryLocation = editingLocationsValue[0] || "";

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
                            : t("scheduler.masterData.workers.form.actions.saveChanges")}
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
                          w.preferredLocations && w.preferredLocations.length > 0
                            ? w.preferredLocations
                            : w.preferredLocation
                              ? [w.preferredLocation]
                              : []
                        );
                      }}
                      className="group/cell flex w-full items-center justify-center gap-2 rounded-md border border-transparent px-1 py-0.5 text-sm text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:border-blue-900/40 dark:hover:bg-blue-950/30"
                    >
                      <span>
                        {w.preferredLocations?.length
                          ? `${getOutletLabel(w.preferredLocations[0])}${w.preferredLocations.length > 1
                            ? ` ${t("scheduler.masterData.workers.outlets.moreCount").replace(
                              "{{count}}",
                              String(w.preferredLocations.length - 1)
                            )}`
                            : ""
                          }`
                          : getFixed(w)}
                      </span>
                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                <td className={cellCls("text-slate-400")} data-inline-edit="true">
                  {isEditing(w.workerId, "joinDate") ? (
                    <input
                      autoFocus
                      type="date"
                      defaultValue={w.joinDate || ""}
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={async (e) => {
                        const nextValue = e.currentTarget.value;

                        if (nextValue !== (w.joinDate || "")) {
                          setSavingWorkerId(w.workerId);
                          try {
                            await onUpdateWorkerFields(w, { joinDate: nextValue });
                          } finally {
                            setSavingWorkerId(null);
                          }
                        }

                        stopEditing();
                      }}
                      onChange={() => {
                        // Do not save on date picker month/year changes.
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "joinDate");
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <span>{format(w.joinDate)}</span>
                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>
                <td className={cellCls("text-slate-400")} data-inline-edit="true">
                  {isEditing(w.workerId, "endDate") ? (
                    <input
                      autoFocus
                      type="date"
                      defaultValue={w.endDate || ""}
                      disabled={savingWorkerId === w.workerId}
                      onClick={(e) => e.stopPropagation()}
                      onBlur={async (e) => {
                        const nextValue = e.currentTarget.value;

                        if (nextValue !== (w.endDate || "")) {
                          setSavingWorkerId(w.workerId);
                          try {
                            await onUpdateWorkerFields(w, { endDate: nextValue });
                          } finally {
                            setSavingWorkerId(null);
                          }
                        }

                        stopEditing();
                      }}
                      onChange={() => {
                        // Do not save on date picker month/year changes.
                      }}
                      className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        startEditing(w.workerId, "endDate");;
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <span>{format(w.endDate)}</span>
                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>
                <td className={cellCls("text-slate-400")} data-inline-edit="true">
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
                          await onUpdateWorkerFields(w, { preferredLanguage: e.target.value });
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
                        startEditing(w.workerId, "preferredLanguage");;
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <span>{getLanguageLabel(w.preferredLanguage || "")}</span>
                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>
                <td className={cellCls("text-slate-400")} data-inline-edit="true">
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
                          await onUpdateWorkerFields(w, { gender: e.target.value });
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
                        startEditing(w.workerId, "gender");;
                      }}
                      className="group/cell flex w-full items-center justify-between rounded-md border border-transparent px-1 py-0.5 text-left text-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <span>{format(w.gender)}</span>
                      <Pencil className="h-3 w-3 opacity-0 text-slate-400 transition group-hover/cell:opacity-60" />
                    </button>
                  )}
                </td>

                {/* ACTIONS */}
                <td className={cellCls("text-right")}>
                  <div className="flex justify-end gap-2">
<button
  onClick={(e) => {
    e.stopPropagation();
    void handleCopyAvailabilityLink(w);
  }}
  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-600 shadow-sm hover:bg-indigo-100"
  title="Copy availability link"
>
{copiedWorkerId === w.workerId ? (
  <Check className="h-3.5 w-3.5" />
) : (
  <Link2 className="h-3.5 w-3.5" />
)}
</button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleAvailabilityRequest(w);
                      }}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg shadow-sm transition ${
  sentWorkerId === w.workerId
    ? "border-emerald-200 bg-emerald-50 text-emerald-600"
    : "border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100"
}`}
                      title="Request availability"
                    >
{sentWorkerId === w.workerId ? (
  <Check className="h-3.5 w-3.5" />
) : (
  <CalendarCheck2 className="h-3.5 w-3.5" />
)}
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditWorker(w);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {isActive ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDisableWorker(w);
                        }}
                        disabled={isDisablingWorker}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await onEnableWorker(w);
                        }}
                        disabled={isDisablingWorker}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    )}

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