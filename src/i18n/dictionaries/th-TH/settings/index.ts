/* ======================================================================
   en/settings/index.ts

   PURPOSE
   ----------------------------------------------------------------------
   Aggregates all settings-related translations (modularized).

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27
   - SPLIT: modularize settings into account / general / system
   - ADD: tenant version labels (for Settings modal upgrade)
   - PRESERVE: existing keys to avoid breaking UI
   ====================================================================== */

import { settingsAccount } from "./account";
import { settingsGeneral } from "./general";
import { settingsSystem } from "./system";

export const settings = {
  ...settingsAccount,
  ...settingsGeneral,
  ...settingsSystem,
};

export default settings;