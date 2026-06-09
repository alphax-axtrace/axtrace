import type { AxTone } from "@/lib/axUi/axTone";

/**
 * SINGLE SOURCE OF TRUTH for AxQueue system
 * MUST be used by ALL AxQueue components
 */

export type AxQueueStat = {
  key: string; // ✅ REQUIRED (THIS FIXES YOUR ERROR)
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
  key: string;     // ✅ filter dimension (intent/outlet/source)
  label: string;   // i18n key
  value: string;   // selected value
};