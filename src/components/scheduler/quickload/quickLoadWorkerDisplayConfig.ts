import type { QuickLoadWorker } from "./types";

import { buildWorkerDisplayLabel } from "@/lib/workers/buildWorkerDisplayLabel";

export function buildQuickLoadWorkerDisplayLabel(
  worker: QuickLoadWorker,
  tenantId: string,
): string {
  return buildWorkerDisplayLabel(worker, tenantId);
}
