import type { AxTone } from "@/lib/axUi/axTone";

/**
 * SINGLE SOURCE OF TRUTH for AxQueue system
 * MUST be used by ALL AxQueue components
 */

export type AxQueueStat = {
  key: string;
  label: string;
  value: string | number;

  /**
   * Unified AxTrace tone system (NOT legacy strings)
   */
  tone: AxTone;

  active?: boolean;
  reviewed?: boolean;
};

export type AxQueueFilter = {
  key: string;
  label: string;
  value: string;
};

export type AxQueueFilterOption = {
  key: string;
  label: string;
  value: string;
  count?: number;
};

export type AxQueueFilterGroup = {
  key: string;
  label: string;
  options: AxQueueFilterOption[];
};
