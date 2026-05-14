import type { SchedulerQuickAddMode } from "../../workspace/api/schedulerWorkspaceApi";

export type SchedulerQuickAddCategory =
  | "SHIFT"
  | "STANDBY"
  | "SCHOOL"
  | "OFF"
  | "DISCIPLINE_ISSUE";

export type SchedulerQuickAddCategoryConfig = {
  key: SchedulerQuickAddCategory;

  /**
   * i18n translation key
   */
  labelKey: string;

  mode: SchedulerQuickAddMode;

  /**
   * system-generated location
   * empty string means user-selectable outlet
   */
  locationId: string;

  /**
   * fallback display label
   * useful before outlet resolution
   */
  locationLabel: string;

  /**
   * whether manual outlet selection required
   */
  requireOutlet: boolean;
};

export const QUICK_ADD_CATEGORY_OPTIONS: readonly SchedulerQuickAddCategoryConfig[] =
  [
    {
      key: "SHIFT",
      labelKey: "scheduler.quickAdd.categoryShift",
      mode: "shift",
      locationId: "",
      locationLabel: "",
      requireOutlet: true,
    },

    {
      key: "STANDBY",
      labelKey: "scheduler.quickAdd.categoryStandby",
      mode: "shift",
      locationId: "IHM_STANDBY",
      locationLabel: "IHM - STANDBY",
      requireOutlet: false,
    },

    {
      key: "SCHOOL",
      labelKey: "scheduler.quickAdd.categorySchool",
      mode: "off",
      locationId: "SCHOOL",
      locationLabel: "SCHOOL",
      requireOutlet: false,
    },

    {
      key: "OFF",
      labelKey: "scheduler.quickAdd.categoryOff",
      mode: "off",
      locationId: "OFF",
      locationLabel: "OFF",
      requireOutlet: false,
    },

    {
      key: "DISCIPLINE_ISSUE",
      labelKey: "scheduler.quickAdd.categoryDiscipline",
      mode: "discipline_issue",
      locationId: "DISCIPLINE_ISSUE",
      locationLabel: "DISCIPLINE_ISSUE",
      requireOutlet: false,
    },
  ] as const;

export function getQuickAddCategoryConfig(
  category?: SchedulerQuickAddCategory
): SchedulerQuickAddCategoryConfig {
  return (
    QUICK_ADD_CATEGORY_OPTIONS.find((item) => item.key === category) ??
    QUICK_ADD_CATEGORY_OPTIONS[0]
  );
}
export function isSystemQuickAddCategory(
  category: SchedulerQuickAddCategory
): boolean {
  return (
    getQuickAddCategoryConfig(category).locationId.trim().length > 0
  );
}