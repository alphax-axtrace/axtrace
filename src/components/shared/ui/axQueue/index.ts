/**
 * AxQueue PUBLIC API SURFACE
 * ------------------------------------
 * ONLY import from this file externally.
 *
 * This prevents:
 * - deep imports
 * - type leakage
 * - circular dependencies
 */

// Components
export { AxQueueSidebar } from "./AxQueueSidebar";
export { AxQueueStatRow } from "./AxQueueStatRow";
export { AxQueueFilterButton } from "./AxQueueFilterButton";
export { AxQueueInbox } from "./AxQueueInbox";
export { AxQueueItemRow } from "./AxQueueItemRow";

// Provider / Hooks
export { AxQueueProvider, useAxQueue } from "./state/AxQueueProvider";

// Types (ONLY from single source of truth)
export type {
  AxQueueFilter,
  AxQueueFilterGroup,
  AxQueueFilterOption,
  AxQueueStat,
} from "./types";

export type {
  AxQueueInboxItem,
  AxQueueState,
  AxQueueFilterState,
  AxQueueSelectionState,
  AxQueueInboxState,
} from "./state/types";
