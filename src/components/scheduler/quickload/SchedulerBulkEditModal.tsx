"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/i18n/LanguageProvider";
import { AxTagInput } from "@/components/shared/ui/AxTagInput";
import {
  QUICK_ADD_CATEGORY_OPTIONS,
  getQuickAddCategoryConfig,
} from "@/components/scheduler/ui/quickAdd/categoryConfig";
import { formatTimeOptionLabel } from "@/components/scheduler/workspace/utils/quickAddTime";
import type { QuickLoadBulkEditDraft, QuickLoadSelectedShift } from "./types";

type BulkEditWorkerOption = {
  id: string;
  name: string;
  label: string;
  workerType: string;
};

type BulkEditOutletOption = {
  id: string;
  name: string;

  service_start_date?: string;
  service_end_date?: string;
  serviceStartDate?: string;
  serviceEndDate?: string;
};

function normalizeServiceDate(value: string | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function isOutletValidForDate(
  outlet: BulkEditOutletOption,
  targetDate: string,
): boolean {
  const scheduleDate = targetDate.trim();

  if (!scheduleDate) {
    return true;
  }

  const serviceStartDate =
    normalizeServiceDate(outlet.service_start_date) ||
    normalizeServiceDate(outlet.serviceStartDate);

  const serviceEndDate =
    normalizeServiceDate(outlet.service_end_date) ||
    normalizeServiceDate(outlet.serviceEndDate);

  if (serviceStartDate && scheduleDate < serviceStartDate) {
    return false;
  }

  if (serviceEndDate && scheduleDate > serviceEndDate) {
    return false;
  }

  return true;
}

function isOutletValidForAllDates(
  outlet: BulkEditOutletOption,
  targetDates: string[],
): boolean {
  return targetDates.every((date) => isOutletValidForDate(outlet, date));
}

type BulkEditTagOption = {
  value: string;
  label: string;
};

type SchedulerBulkEditModalProps = {
  open: boolean;
  saving: boolean;
  selectedShifts: QuickLoadSelectedShift[];
  draft: QuickLoadBulkEditDraft;
  setDraft: React.Dispatch<React.SetStateAction<QuickLoadBulkEditDraft>>;
  workerOptions: BulkEditWorkerOption[];
  outletOptions: BulkEditOutletOption[];
  startOptions: string[];
  endOptions: string[];
  payRateOptions: BulkEditTagOption[];
  remarkOptions: BulkEditTagOption[];
  onClose: () => void;
  onApply: () => void | Promise<void>;
};

export function SchedulerBulkEditModal({
  open,
  saving,
  selectedShifts,
  draft,
  setDraft,
  workerOptions,
  outletOptions,
  startOptions,
  endOptions,
  payRateOptions,
  remarkOptions,
  onClose,
  onApply,
}: SchedulerBulkEditModalProps) {
  const { t } = useI18n();

  const [workerQuery, setWorkerQuery] = useState("");
  const [workerOpen, setWorkerOpen] = useState(false);
  const [outletQuery, setOutletQuery] = useState("");
  const [outletOpen, setOutletOpen] = useState(false);

  const workerRef = useRef<HTMLDivElement | null>(null);
  const outletRef = useRef<HTMLDivElement | null>(null);

  const selectedCategory = useMemo(() => {
    return getQuickAddCategoryConfig(draft.category);
  }, [draft.category]);

  const filteredWorkers = useMemo(() => {
    const keyword = workerQuery.trim().toLowerCase();

    return [...workerOptions]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((worker) => {
        if (!keyword) return true;

        return (
          worker.id.toLowerCase().includes(keyword) ||
          worker.name.toLowerCase().includes(keyword) ||
          worker.label.toLowerCase().includes(keyword) ||
          worker.workerType.toLowerCase().includes(keyword)
        );
      })
      .slice(0, 10);
  }, [workerOptions, workerQuery]);

  const selectedShiftDates = useMemo(() => {
    return Array.from(
      new Set(
        selectedShifts
          .map((item) => item.date.trim())
          .filter(Boolean),
      ),
    );
  }, [selectedShifts]);

  const filteredOutlets = useMemo(() => {
    const keyword = outletQuery.trim().toLowerCase();

    return [...outletOptions]
      .sort((a, b) => a.name.localeCompare(b.name))
      .filter((outlet) => {
        if (!isOutletValidForAllDates(outlet, selectedShiftDates)) {
          return false;
        }

        if (!keyword) return true;

        return (
          outlet.id.toLowerCase().includes(keyword) ||
          outlet.name.toLowerCase().includes(keyword)
        );
      })
      .slice(0, 10);
  }, [outletOptions, outletQuery, selectedShiftDates]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent): void {
      const target = event.target as Node;

      if (workerRef.current && !workerRef.current.contains(target)) {
        setWorkerOpen(false);
      }

      if (outletRef.current && !outletRef.current.contains(target)) {
        setOutletOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const requiresShiftFields =
    draft.updateCategory && draft.category === "SHIFT";

  const missingShiftFields =
    requiresShiftFields &&
    (!draft.outletId.trim() ||
      !draft.startTime.trim() ||
      !draft.endTime.trim());

  const applyDisabled = saving || missingShiftFields;

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-2.5 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-[880px] flex-col overflow-visible rounded-[26px] border border-slate-200/90 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.22)] dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="rounded-t-[26px] border-b border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[22px] font-semibold leading-none text-slate-900 dark:text-slate-100">
                {t("scheduler.quickload.bulkEditTitle")}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {selectedShifts.length}{" "}
                {t("scheduler.quickload.bulkSelectedCount")}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-500 transition hover:-translate-y-0.5 hover:bg-slate-50 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-visible px-4 py-3">
          <div className="space-y-4">
            <BulkToggle
              checked={draft.updateCategory}
              label={t("scheduler.quickload.bulkEditCategory")}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  updateCategory: checked,
                }))
              }
            />

            {draft.updateCategory ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {QUICK_ADD_CATEGORY_OPTIONS.map((item) => {
                  const active = draft.category === item.key;

                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          category: item.key,

                          updateOutlet:
                            item.key === "SHIFT" ? true : current.updateOutlet,
                          updateStartTime:
                            item.key === "SHIFT"
                              ? true
                              : current.updateStartTime,
                          updateEndTime:
                            item.key === "SHIFT" ? true : current.updateEndTime,

                          outletId: item.locationId || current.outletId,
                          outletName: item.locationLabel || current.outletName,
                        }))
                      }
                      className={[
                        "flex h-10 items-center justify-center rounded-2xl border text-sm font-semibold transition-all duration-150",
                        active
                          ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900",
                      ].join(" ")}
                    >
                      {t(item.labelKey)}
                    </button>
                  );
                })}
              </div>
            ) : null}

            <BulkToggle
              checked={draft.updateWorker}
              label={t("scheduler.quickload.bulkEditAssignee")}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  updateWorker: checked,
                }))
              }
            />

            {draft.updateWorker ? (
              <SearchPicker
                containerRef={workerRef}
                value={workerQuery || draft.workerName}
                placeholder={t("scheduler.quickload.bulkEditWorkerSearch")}
                open={workerOpen}
                onFocus={() => {
                  setWorkerQuery("");
                  setWorkerOpen(true);
                }}
                onChange={(value) => {
                  setWorkerQuery(value);
                  setWorkerOpen(true);
                }}
                items={filteredWorkers.map((worker) => ({
                  id: worker.id,
                  label: worker.name,
                  description: `${worker.id}${worker.workerType ? ` • ${worker.workerType}` : ""}`,
                }))}
                onSelect={(item) => {
                  const worker = workerOptions.find(
                    (option) => option.id === item.id,
                  );

                  if (!worker) return;

                  setDraft((current) => ({
                    ...current,
                    workerId: worker.id,
                    workerName: worker.name,
                  }));

                  setWorkerQuery(worker.name);
                  setWorkerOpen(false);
                }}
              />
            ) : null}

            <BulkToggle
              checked={draft.updateOutlet}
              label={t("scheduler.quickload.bulkEditLocation")}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  updateOutlet: checked,
                }))
              }
            />

            {draft.updateOutlet ? (
              <SearchPicker
                containerRef={outletRef}
                value={outletQuery || draft.outletName}
                placeholder={t("scheduler.quickload.bulkEditOutletSearch")}
                open={outletOpen}
                onFocus={() => {
                  setOutletQuery("");
                  setOutletOpen(true);
                }}
                onChange={(value) => {
                  setOutletQuery(value);
                  setOutletOpen(true);
                }}
                items={filteredOutlets.map((outlet) => ({
                  id: outlet.id,
                  label: outlet.name,
                  description: outlet.id,
                }))}
                onSelect={(item) => {
                  const outlet = outletOptions.find(
                    (option) => option.id === item.id,
                  );
                  if (!outlet) return;

                  setDraft((current) => ({
                    ...current,
                    outletId: outlet.id,
                    outletName: outlet.name,
                  }));
                  setOutletQuery(outlet.name);
                  setOutletOpen(false);
                }}
              />
            ) : null}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <BulkToggle
                  checked={draft.updateStartTime}
                  label={t("scheduler.quickload.bulkEditStartTime")}
                  onChange={(checked) =>
                    setDraft((current) => ({
                      ...current,
                      updateStartTime: checked,
                    }))
                  }
                />

                {draft.updateStartTime ? (
                  <select
                    value={draft.startTime}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        startTime: event.target.value,
                      }))
                    }
                    className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">
                      {t("scheduler.quickload.bulkEditStartTime")}
                    </option>
                    {startOptions.map((time) => (
                      <option key={time} value={time}>
                        {formatTimeOptionLabel(time)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>

              <div>
                <BulkToggle
                  checked={draft.updateEndTime}
                  label={t("scheduler.quickload.bulkEditEndTime")}
                  onChange={(checked) =>
                    setDraft((current) => ({
                      ...current,
                      updateEndTime: checked,
                    }))
                  }
                />

                {draft.updateEndTime ? (
                  <select
                    value={draft.endTime}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        endTime: event.target.value,
                      }))
                    }
                    className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">
                      {t("scheduler.quickload.bulkEditEndTime")}
                    </option>
                    {endOptions.map((time) => (
                      <option key={time} value={time}>
                        {formatTimeOptionLabel(time)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>

            <BulkToggle
              checked={draft.updatePayRate}
              label={t("scheduler.quickload.bulkEditPayRate")}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  updatePayRate: checked,
                  clearPayRate: checked ? current.clearPayRate : false,
                }))
              }
            />

            {draft.updatePayRate ? (
              <div className="space-y-2">
                <AxTagInput
                  value={draft.payRate ? [draft.payRate] : []}
                  options={payRateOptions}
                  placeholder={t("scheduler.quickload.bulkEditPayRate")}
                  addLabel={t("common.add")}
                  singleSelect
                  allowCustom
                  disabled={draft.clearPayRate}
                  dropdownPlacement="bottom"
                  onChange={(nextValue) =>
                    setDraft((current) => ({
                      ...current,
                      payRate: nextValue[0] ?? "",
                    }))
                  }
                />

                <BulkToggle
                  checked={draft.clearPayRate}
                  label={t("scheduler.quickload.bulkClearPayRate")}
                  onChange={(checked) =>
                    setDraft((current) => ({
                      ...current,
                      clearPayRate: checked,
                      payRate: checked ? "" : current.payRate,
                    }))
                  }
                />
              </div>
            ) : null}

            <BulkToggle
              checked={draft.updateRemarks}
              label={t("scheduler.quickload.bulkEditRemarks")}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  updateRemarks: checked,
                }))
              }
            />

            {draft.updateRemarks ? (
              <div className="space-y-2">
                <AxTagInput
                  value={draft.remarks
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean)}
                  options={remarkOptions}
                  placeholder={t("scheduler.quickload.bulkEditRemarks")}
                  addLabel={t("common.add")}
                  allowCustom
                  disabled={draft.clearRemarks}
                  dropdownPlacement="top"
                  dropdownClassName="max-h-72"
                  onChange={(nextValue) =>
                    setDraft((current) => ({
                      ...current,
                      remarks: nextValue.join(", "),
                    }))
                  }
                />

                <BulkToggle
                  checked={draft.clearRemarks}
                  label={t("scheduler.quickload.bulkClearRemarks")}
                  onChange={(checked) =>
                    setDraft((current) => ({
                      ...current,
                      clearRemarks: checked,
                      remarks: checked ? "" : current.remarks,
                    }))
                  }
                />
              </div>
            ) : null}

            <BulkToggle
              checked={draft.updateConfirmationStatus}
              label={t("scheduler.quickload.bulkEditConfirmationStatus")}
              onChange={(checked) =>
                setDraft((current) => ({
                  ...current,
                  updateConfirmationStatus: checked,
                }))
              }
            />

            {draft.updateConfirmationStatus ? (
              <select
                value={draft.confirmationStatus}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    confirmationStatus: event.target.value as
                      | "KEEP"
                      | "CONFIRMED"
                      | "NOT_CONFIRMED",
                  }))
                }
                className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="KEEP">
                  {t("scheduler.quickload.bulkEditKeep")}
                </option>
                <option value="CONFIRMED">
                  {t("scheduler.quickload.bulkConfirm")}
                </option>
                <option value="NOT_CONFIRMED">
                  {t("scheduler.quickload.bulkNotConfirmed")}
                </option>
              </select>
            ) : null}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              {selectedCategory.locationLabel || selectedCategory.key}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-4 py-3 dark:border-slate-800">
          {missingShiftFields ? (
            <div className="mr-auto text-xs font-medium text-amber-600 dark:text-amber-300">
              {t("scheduler.quickload.bulkEditShiftRequired")}
            </div>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900"
          >
            {t("common.cancel")}
          </button>

          <button
            type="button"
            onClick={() => {
              void onApply();
            }}
            disabled={applyDisabled}
            className={[
              "rounded-2xl px-5 py-2 text-sm font-semibold transition-all duration-150",
              saving
                ? "cursor-not-allowed bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-500"
                : "bg-slate-900 text-white hover:-translate-y-0.5 dark:bg-white dark:text-slate-900",
            ].join(" ")}
          >
            {saving
              ? t("scheduler.quickAdd.savingButton")
              : t("scheduler.quickload.bulkEditApply")}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function BulkToggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-3.5 w-3.5 rounded border-slate-300"
      />
      <span>{label}</span>
    </label>
  );
}

function SearchPicker({
  containerRef,
  value,
  placeholder,
  open,
  items,
  onFocus,
  onChange,
  onSelect,
}: {
  containerRef: React.RefObject<HTMLDivElement | null>;
  value: string;
  placeholder: string;
  open: boolean;
  items: Array<{
    id: string;
    label: string;
    description: string;
  }>;
  onFocus: () => void;
  onChange: (value: string) => void;
  onSelect: (item: { id: string; label: string; description: string }) => void;
}) {
  return (
    <div ref={containerRef} className="relative mt-2">
      <input
        value={value}
        onFocus={onFocus}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
      />

      {open && items.length > 0 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_18px_40px_rgba(15,23,42,0.14)] dark:border-slate-800 dark:bg-slate-950">
          <div className="max-h-56 overflow-auto py-1">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className="block w-full px-3 py-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-900/70"
              >
                <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                  {item.label}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                  {item.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
