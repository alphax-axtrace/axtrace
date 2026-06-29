import { useEffect, useMemo, useState } from "react";
import { Ban, ChevronDown, Pencil, RotateCcw } from "lucide-react";
import SchedulerSearchBar from "@/components/scheduler/ui/SchedulerSearchBar";
import AxCopyButton from "@/components/shared/ui/AxCopyButton";
import { useI18n } from "@/i18n/LanguageProvider";
import type { MdmEntityConfig, MdmRecordStatus } from "./types";

type MdmEntityPageProps<T> = {
  config: MdmEntityConfig<T>;
};
type MdmStatusFilter = "all" | "ACTIVE" | "INACTIVE";
function isActiveStatus(status?: string): boolean {
  return status === "ACTIVE" || status === "active";
}

function getStatusBadgeClass(status?: string): string {
  if (isActiveStatus(status)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300";
  }

  return "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
}

function getInitials(value: string): string {
  const clean = value.trim();
  if (!clean) return "M";

  const parts = clean.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }

  return clean.slice(0, 2).toUpperCase();
}

function getCellText(value?: string | string[]): string {
  if (!value) return "—";

  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    return value.slice(0, 2).join(", ");
  }

  return value.trim().length > 0 ? value : "—";
}

export function MdmEntityPage<T>({ config }: MdmEntityPageProps<T>) {
  const { t } = useI18n();

  const [items, setItems] = useState<T[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<MdmStatusFilter>("all");
  const [isToolbarExpanded, setIsToolbarExpanded] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.innerWidth >= 1024;
  });
  const [selectedItem, setSelectedItem] = useState<T | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const fetchItems = config.fetchItems;
  const saveItem = config.saveItem;
  const toggleItemStatus = config.toggleItemStatus;

  async function refreshItems() {
    const nextItems = await fetchItems();
    setItems(nextItems);
  }

  useEffect(() => {
    let isMounted = true;

    async function load() {
      try {
        setIsLoading(true);
        setErrorMessage("");

        const nextItems = await fetchItems();

        if (isMounted) {
          setItems(nextItems);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load records",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, [fetchItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items.filter((item) => {
      const listItem = config.toListItem(item);

      if (q && !config.getSearchText(item).toLowerCase().includes(q)) {
        return false;
      }

      if (statusFilter !== "all" && listItem.status !== statusFilter) {
        return false;
      }

      return true;
    });
  }, [items, search, statusFilter, config]);

  const activeCount = useMemo(() => {
    return items.filter((item) => {
      const listItem = config.toListItem(item);
      return isActiveStatus(listItem.status);
    }).length;
  }, [items, config]);

  const inactiveCount = Math.max(0, items.length - activeCount);
  const hasActiveFilters = search.trim().length > 0 || statusFilter !== "all";

  const activeFilterCount =
    (search.trim().length > 0 ? 1 : 0) + (statusFilter !== "all" ? 1 : 0);

  function clearAllFilters(): void {
    setSearch("");
    setStatusFilter("all");
  }
  const activeRatio = items.length > 0 ? activeCount / items.length : 0;

  function openCreateModal() {
    setSelectedItem(null);
    setModalOpen(true);
  }

  function openEditModal(item: T) {
    setSelectedItem(item);
    setModalOpen(true);
  }

  async function handleToggleStatus(item: T) {
    if (!toggleItemStatus) return;

    const listItem = config.toListItem(item);
    const itemId = config.getItemId(item);
    const nextStatus: MdmRecordStatus = isActiveStatus(listItem.status)
      ? "INACTIVE"
      : "ACTIVE";

    try {
      setUpdatingItemId(itemId);
      setErrorMessage("");

      await toggleItemStatus(item, nextStatus);
      await refreshItems();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to update status",
      );
    } finally {
      setUpdatingItemId(null);
    }
  }

  return (
    <>
      <div className="flex min-h-0 flex-col gap-4">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-sm dark:border-slate-800 dark:bg-slate-950/40">
          <div className="flex flex-col gap-3 px-3 py-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                MDM
              </span>

              <span className="whitespace-nowrap text-xs font-medium text-slate-500 dark:text-slate-400">
                {activeCount}/{items.length}
              </span>

              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${Math.round(activeRatio * 100)}%` }}
                />
              </div>

              <span className="whitespace-nowrap text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {Math.round(activeRatio * 100)}%
              </span>
            </div>

            <div className="shrink-0">
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-3 py-1.5 shadow-sm dark:border-slate-800 dark:bg-slate-950/80">
                <div className="flex flex-col items-start px-1 leading-tight">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                    {t("scheduler.mdm.filters.active")}
                  </span>
                  <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                    {activeCount}
                  </span>
                </div>

                <div className="h-5 w-px bg-slate-200 dark:bg-slate-800" />

                <div className="flex flex-col items-start px-1 leading-tight">
                  <span className="text-[10px] uppercase tracking-[0.12em] text-slate-400">
                    {t("scheduler.mdm.filters.inactive")}
                  </span>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {inactiveCount}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="sticky top-2 z-20 rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950/20">
          <div className="p-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
              <SchedulerSearchBar
                value={search}
                onChange={setSearch}
                onReset={() => setSearch("")}
                placeholder={config.searchPlaceholder}
                wrapperClassName="min-w-0 flex-1"
                inputClassName="h-10 rounded-xl border-slate-200 bg-white text-slate-900 focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-blue-800 dark:focus:ring-blue-950/40"
              />

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as MdmStatusFilter)
                }
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="all">{t("scheduler.mdm.filters.all")}</option>
                <option value="ACTIVE">
                  {t("scheduler.mdm.filters.active")}
                </option>
                <option value="INACTIVE">
                  {t("scheduler.mdm.filters.inactive")}
                </option>
              </select>

              <button
                type="button"
                onClick={() => setIsToolbarExpanded((current) => !current)}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                title={
                  isToolbarExpanded
                    ? t("scheduler.mdm.filters.collapse")
                    : t("scheduler.mdm.filters.expand")
                }
              >
                <ChevronDown
                  className={[
                    "h-4 w-4 transition-transform duration-200",
                    isToolbarExpanded ? "rotate-180" : "",
                  ].join(" ")}
                />

                {activeFilterCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-500 px-1 text-[10px] font-semibold text-white">
                    {activeFilterCount}
                  </span>
                ) : null}
              </button>

              <div className="flex items-center gap-2">
                <div className="whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                  {items.length} {t("scheduler.mdm.filters.indexed")}
                </div>
              </div>
            </div>
          </div>
          {isToolbarExpanded ? (
            <div className="border-t border-slate-100 px-3 pb-3 dark:border-slate-800">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className={[
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    !hasActiveFilters
                      ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/20 dark:text-blue-300"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800",
                  ].join(" ")}
                >
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] text-white">
                    A
                  </span>
                  {t("scheduler.mdm.filters.all")}
                  <span className="text-[10px] font-semibold">
                    {items.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((current) =>
                      current === "ACTIVE" ? "all" : "ACTIVE",
                    )
                  }
                  className={[
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    statusFilter === "ACTIVE"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800",
                  ].join(" ")}
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {t("scheduler.mdm.filters.active")}
                  <span className="text-[10px] font-semibold">
                    {activeCount}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setStatusFilter((current) =>
                      current === "INACTIVE" ? "all" : "INACTIVE",
                    )
                  }
                  className={[
                    "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                    statusFilter === "INACTIVE"
                      ? "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800",
                  ].join(" ")}
                >
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                  {t("scheduler.mdm.filters.inactive")}
                  <span className="text-[10px] font-semibold">
                    {inactiveCount}
                  </span>
                </button>

                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="ml-auto inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-blue-600 shadow-sm transition hover:bg-slate-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 dark:hover:bg-slate-800 dark:hover:text-blue-300"
                  >
                    <span className="text-slate-400">×</span>
                    {t("scheduler.mdm.filters.clearFilters")}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        {errorMessage ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300">
            {errorMessage}
          </div>
        ) : null}

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950/20">
          <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {config.title}
                </div>
                <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {config.recordsLoadedLabel(items.length)}
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                {config.createButtonLabel}
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="p-6 text-sm text-slate-500 dark:text-slate-400">
              {t("scheduler.mdm.filters.loading")}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-950/20">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl dark:border-slate-800 dark:bg-slate-900">
                🔎
              </div>
              <h4 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                {t("scheduler.mdm.filters.noMatchingRecords")}
              </h4>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500 dark:text-slate-400">
                {t("scheduler.mdm.filters.noMatchingDescription")}
              </p>
            </div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="p-3 md:hidden">
                <div className="space-y-3">
                  {filteredItems.map((item, index) => {
                    const listItem = config.toListItem(item);
                    const itemId = config.getItemId(item);
                    const isUpdating = updatingItemId === itemId;
                    const isActive = isActiveStatus(listItem.status);

                    return (
                      <div
                        key={`${listItem.id}-${index}`}
                        role="button"
                        tabIndex={0}
                        onClick={() => openEditModal(item)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openEditModal(item);
                          }
                        }}
                        className="w-full overflow-hidden rounded-3xl border border-slate-200 bg-white text-left shadow-sm transition focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-800 dark:bg-slate-950/20"
                      >
                        <div className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-sm font-semibold text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                              {getInitials(listItem.title)}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="truncate text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                                    {listItem.title}
                                  </div>

                                  <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                                    <span
                                      className="truncate"
                                      title={listItem.id}
                                    >
                                      {listItem.id}
                                    </span>

                                    <span
                                      onClick={(event) => {
                                        event.stopPropagation();
                                      }}
                                    >
                                      <AxCopyButton
                                        text={listItem.id}
                                        size="xs"
                                      />
                                    </span>
                                  </div>

                                  {listItem.subtitle ? (
                                    <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                                      {listItem.subtitle}
                                    </div>
                                  ) : null}
                                </div>

                                {listItem.status ? (
                                  <span
                                    className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-medium ${getStatusBadgeClass(
                                      listItem.status,
                                    )}`}
                                  >
                                    {listItem.status}
                                  </span>
                                ) : null}
                              </div>

                              <div className="mt-3 grid grid-cols-1 gap-2">
                                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
                                  <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    {config.tableLabels.address}
                                  </div>
                                  <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                                    {getCellText(listItem.address)}
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                      {config.tableLabels.operating}
                                    </div>
                                    <div className="mt-1 line-clamp-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                                      {getCellText(listItem.operating)}
                                    </div>
                                  </div>

                                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
                                    <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                      {config.tableLabels.requirement}
                                    </div>
                                    <div className="mt-1 line-clamp-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                                      {getCellText(listItem.requirement)}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    openEditModal(item);
                                  }}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                                  aria-label={t("common.edit")}
                                  title={t("common.edit")}
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>

                                {toggleItemStatus ? (
                                  <button
                                    type="button"
                                    onClick={async (event) => {
                                      event.stopPropagation();
                                      await handleToggleStatus(item);
                                    }}
                                    disabled={isUpdating}
                                    className={[
                                      "inline-flex h-10 w-10 items-center justify-center rounded-2xl border transition disabled:cursor-not-allowed disabled:opacity-50",
                                      isActive
                                        ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"
                                        : "border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300",
                                    ].join(" ")}
                                    aria-label={
                                      isActive
                                        ? t("common.disable")
                                        : t("common.enable")
                                    }
                                    title={
                                      isActive
                                        ? t("common.disable")
                                        : t("common.enable")
                                    }
                                  >
                                    {isActive ? (
                                      <Ban className="h-4 w-4" />
                                    ) : (
                                      <RotateCcw className="h-4 w-4" />
                                    )}
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800">
                  <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur dark:bg-slate-900/95">
                    <tr>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {config.tableLabels.primary}
                      </th>
                      <th className="min-w-[260px] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {config.tableLabels.address}
                      </th>
                      <th className="min-w-[220px] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {config.tableLabels.operating}
                      </th>
                      <th className="min-w-[240px] px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {config.tableLabels.requirement}
                      </th>
                      <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {config.tableLabels.status}
                      </th>
                      <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {config.tableLabels.actions}
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-slate-950/20">
                    {filteredItems.map((item, index) => {
                      const listItem = config.toListItem(item);
                      const itemId = config.getItemId(item);
                      const isUpdating = updatingItemId === itemId;
                      const isActive = isActiveStatus(listItem.status);

                      return (
                        <tr
                          key={`${listItem.id}-${index}`}
                          onClick={() => openEditModal(item)}
                          className="group cursor-pointer transition hover:bg-blue-50/50 dark:hover:bg-blue-950/20"
                        >
                          <td className="px-4 py-3 text-sm">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700 dark:bg-blue-950/30 dark:text-blue-300">
                                {getInitials(listItem.title)}
                              </div>

                              <div className="min-w-0 flex flex-col">
                                <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
                                  {listItem.title}
                                </span>

                                <div className="mt-1 flex items-center justify-between gap-2">
                                  <span
                                    className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400"
                                    title={listItem.id}
                                  >
                                    {listItem.id}
                                  </span>

                                  <span
                                    onClick={(event) => {
                                      event.stopPropagation();
                                    }}
                                  >
                                    <AxCopyButton
                                      text={listItem.id}
                                      size="xs"
                                    />
                                  </span>
                                </div>

                                {listItem.subtitle ? (
                                  <div className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                                    {listItem.subtitle}
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                            <div className="line-clamp-2 max-w-[320px]">
                              {getCellText(listItem.address)}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                            <div className="line-clamp-2 max-w-[280px]">
                              {getCellText(listItem.operating)}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">
                            <div className="line-clamp-2 max-w-[320px]">
                              {getCellText(listItem.requirement)}
                            </div>
                          </td>

                          <td className="px-4 py-3 text-sm">
                            {listItem.status ? (
                              <span
                                className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusBadgeClass(
                                  listItem.status,
                                )}`}
                              >
                                {listItem.status}
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>

                          <td className="px-4 py-3 text-right text-sm">
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openEditModal(item);
                                }}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                                aria-label="Edit"
                                title="Edit"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              {toggleItemStatus ? (
                                <button
                                  type="button"
                                  onClick={async (event) => {
                                    event.stopPropagation();
                                    await handleToggleStatus(item);
                                  }}
                                  disabled={isUpdating}
                                  className={[
                                    "inline-flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:cursor-not-allowed disabled:opacity-50",
                                    isActive
                                      ? "border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"
                                      : "border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300",
                                  ].join(" ")}
                                  aria-label={isActive ? "Disable" : "Enable"}
                                  title={isActive ? "Disable" : "Enable"}
                                >
                                  {isActive ? (
                                    <Ban className="h-3.5 w-3.5" />
                                  ) : (
                                    <RotateCcw className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div className="text-sm text-slate-600 dark:text-slate-300">
                {t("scheduler.mdm.filters.showing")} {filteredItems.length} /{" "}
                {items.length}
              </div>

              <div className="text-xs text-slate-500 dark:text-slate-400">
                {search.trim()
                  ? t("scheduler.mdm.filters.filteredView")
                  : t("scheduler.mdm.filters.allRecords")}
              </div>
            </div>
          </div>
        </div>
      </div>

      {config.renderModal({
        open: modalOpen,
        mode: selectedItem ? "edit" : "create",
        item: selectedItem,
        onClose: () => setModalOpen(false),
        onSave: async (item) => {
          await saveItem(item);
          await refreshItems();
          setModalOpen(false);
        },
      })}
    </>
  );
}
