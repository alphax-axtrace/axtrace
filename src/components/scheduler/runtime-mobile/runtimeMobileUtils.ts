import type { RuntimeFilter, RuntimeWorkerWeek } from "@/lib/scheduler/runtime/runtimeTypes";
import { getSlotResponseState, getString } from "@/lib/scheduler/runtime/runtimeUtils";

export function buildRuntimeSummary(input: { workers: RuntimeWorkerWeek[] }) {
  const { workers } = input;

  return {
    awaiting: workers.filter((item) => item.notifyState === "pending").length,
    accepted: workers.filter((item) => item.notifyState === "accepted").length,
    unavailable: workers.filter((item) => item.notifyState === "unavailable").length,
  };
}

function getWorkerSearchText(item: RuntimeWorkerWeek): string {
  const workerRecord = item.worker as unknown as Record<string, unknown>;

  return [
    item.worker.id,
    item.worker.name,
    getString(workerRecord["worker_code"]),
    getString(workerRecord["worker_type"]),
    getString(workerRecord["type"]),
    getString(workerRecord["employment_type"]),
  ]
    .join(" ")
    .toLowerCase();
}

function getWorkerTypeText(item: RuntimeWorkerWeek): string {
  const workerRecord = item.worker as unknown as Record<string, unknown>;

  return [
    getString(workerRecord["worker_type"]),
    getString(workerRecord["type"]),
    getString(workerRecord["employment_type"]),
  ]
    .join(" ")
    .toLowerCase();
}

function matchesWorkerType(item: RuntimeWorkerWeek, filters: RuntimeFilter[]): boolean {
  const typeText = getWorkerTypeText(item);

  const typeFilters = filters.filter(
    (filter) => filter === "pt" || filter === "ft" || filter === "floater"
  );

  if (typeFilters.length === 0) {
    return true;
  }

  return typeFilters.some((filter) => {
    if (filter === "pt") {
      return (
        typeText.includes("pt") ||
        typeText.includes("part") ||
        typeText.includes("part_time") ||
        typeText.includes("part-time")
      );
    }

    if (filter === "ft") {
      return (
        typeText.includes("ft") ||
        typeText.includes("full") ||
        typeText.includes("full_time") ||
        typeText.includes("full-time")
      );
    }

    return typeText.includes("floater");
  });
}

function matchesResponseState(item: RuntimeWorkerWeek, filters: RuntimeFilter[]): boolean {
  const responseFilters = filters.filter(
    (filter) => filter === "awaiting" || filter === "accepted" || filter === "rejected"
  );

  if (responseFilters.length === 0) {
    return true;
  }

  return responseFilters.some((filter) => {
    if (filter === "awaiting") {
      return (
        item.notifyState === "pending" ||
        item.slots.some((slot) => getSlotResponseState(slot) === "pending")
      );
    }

    if (filter === "accepted") {
      return (
        item.notifyState === "accepted" ||
        item.slots.some((slot) => getSlotResponseState(slot) === "accepted")
      );
    }

    return item.slots.some((slot) => getSlotResponseState(slot) === "rejected");
  });
}

export function filterRuntimeWorkers(input: {
  workers: RuntimeWorkerWeek[];
  search: string;
  filters: RuntimeFilter[];
}): RuntimeWorkerWeek[] {
  const search = input.search.trim().toLowerCase();

  return input.workers.filter((item) => {
    const matchesSearch = search ? getWorkerSearchText(item).includes(search) : true;

    return (
      matchesSearch &&
      matchesWorkerType(item, input.filters) &&
      matchesResponseState(item, input.filters)
    );
  });
}