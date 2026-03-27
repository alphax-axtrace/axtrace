/* ======================================================================
   src/i18n/dictionaries/en/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27 (full board coverage)
   - ADD: missing labels from SchedulerWeeklyBoard
   - ADD: pagination / header / empty states / drag hints
   - FIX: eliminate ALL Chinese leakage in scheduler board
   - RESULT: 100% en coverage for Scheduler MVP

   2026-03-27 (workspace view i18n expansion)
   - ADD: workflow / insights / tooltips / toast / audit / errors keys
   - ADD: workspace messages / notify keys for SchedulerWorkspaceView
   - KEEP: existing lang pack structure unchanged

   2026-03-27 (workspace shell add-on)
   - ADD: shell header labels and descriptions
   - ADD: reload / back / calendar / master data labels
   - ADD: workspace shell load / tenant resolution errors
   - KEEP: existing keys unchanged
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "Scheduler Assistant",
  weeklySchedule: "Weekly Schedule",
  coverage: "Coverage",
  confidence: "Confidence",
  rerun: "Re-run",
  autoAssign: "Auto Assign",
  publish: "Publish",
  confirmNotify: "Confirm & Notify",
  noShift: "No Shift",
  board: "Board",
  shifts: "Shifts",
  workers: "Workers",
  fairness: "Fairness",
  conflicts: "Conflicts",
  insights: "Insights",

  /* ===== SHELL / HEADER ===== */
  calendar: "Schedule Calendar",
  masterDataLabel: "Master Data",
  backToWorkspace: "Back to Workspace",
  masterDataDescription: "Scheduler master data for current tenant:",
  workspaceDescription: "Weekly scheduling workspace for current tenant:",
  reloadData: "Reload Data",

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "Generate",
    fix: "Adjust",
    publish: "Publish",
    confirm: "Confirm",
  },

  /* ===== BOARD ===== */
  boardUI: {
    shift: "Shift",
    outlet: "Outlet",
    worker: "Worker",
    workers: "Workers",

    assign: "Assign",
    assigned: "Assigned",
    unassigned: "Unassigned",

    openShift: "Open Shift",
    openShifts: "Open Shifts",

    off: "OFF",
    noShift: "No Shift",

    dragHint: "Drag to move or swap (same day)",
    dropHere: "Drop here to assign",
    sameDayOnly: "Same day only",
    differentDay: "Different day",

    drawerTitle: "Assign Open Shift",
    drawerSubtitle:
      "Select the most suitable worker and continue to the next shift.",
    nextShift: "Next Shift",

    focusedDay: "Focused Day",

    empty: {
      noWorkers: "No workers match current search",
      noShifts: "No available shifts",
      noMatch: "No matching shifts",
      noWorkersFilter: "No workers match current filters",
      tryAdjust: "Try adjusting search or filters",
    },

    status: {
      allCovered: "Fully Covered",
      needAttention: "Needs Attention",
      noUrgentIssues: "No urgent issues",
    },

    today: "Today",
    focused: "Focused",
  },

  /* ===== NAV ===== */
  navigation: {
    previousWeek: "Previous Week",
    nextWeek: "Next Week",
    thisWeek: "This Week",
    today: "Today",
  },

  /* ===== HEADER / META ===== */
  header: {
    worker: "Worker",
    assignedSlots: "Assigned Slots",
    openShifts: "Open Shifts",
    page: "Page",
    of: "of",
  },

  /* ===== FILTER ===== */
  filters: {
    searchWorker: "Search worker name or ID",
    searchShift: "Search outlet / shift",
  },

  /* ===== PAGINATION ===== */
  pagination: {
    previous: "Previous",
    next: "Next",
    showing: "Showing",
  },

  /* ===== ACTION LABELS ===== */
  actions: {
    assignOpenShift: "Assign Shift",
    rerun: "Re-run",
  },

  /* ===== STATUS ===== */
  status: {
    ready: "Ready",
    unavailable: "Unavailable",
    assigning: "Assigning...",
    publishing: "Publishing...",
    sending: "Sending...",
    rerunning: "Re-running...",
    loadingPreview: "Loading preview...",
  },

  /* ===== WORKSPACE (CONFIG PANEL) ===== */
  workspace: {
    config: "Scheduler Config",
    week: "Week",
    cutoff: "Cutoff",
    remaining: "Remaining Unassigned",

    dateRange: "Date Range",
    dateRangeDescription: "Select scheduling week range",
    range: "Range",
    rangeHelper: "Select by week (Mon–Sun)",
    displayOnlyMode: "Display Only Mode",

    tenant: "Tenant",
    locked: "Locked",

    filters: "Filters",
    filterDescription: "Filter board and open shifts",

    workerType: "Worker Type",
    zone: "Zone",
    outlet: "Outlet",
    status: "Status",
    all: "All",

    rules: "Rules",
    rulesDescription: "Scheduling constraints",

    enforceTrainedOutlet: "Trained Outlet Only",
    enforceTrainedOutletHelper:
      "Only allow trained workers for this outlet",

    enforceBannedOutlet: "Banned Outlet Restriction",
    enforceBannedOutletHelper:
      "Avoid assigning to banned outlets",

    enforceHalalRule: "Halal Rule",
    enforceHalalRuleHelper:
      "Respect halal outlet requirements",

    enforceStudentCap: "Student Cap",
    enforceStudentCapHelper:
      "Limit number of student assignments",

    weights: "Weights",
    weightsDescription: "Adjust scheduling priorities",

    fairnessHelper: "Balance workload across workers",
    distance: "Distance",
    distanceHelper: "Consider worker-to-outlet distance",
    discipline: "Discipline",
    disciplineHelper:
      "Prioritize workers with higher discipline score",

    actions: "Actions",
    actionsDescription: "Execute scheduling actions",

    loadDemo: "Load Demo Data",
    generateSlots: "Generate Slots",

    aiModelEstimate: "AI Model Estimate",
    unassigned: "Unassigned",

    messages: {
      highRisk: "High-risk unassigned shifts",
      remaining: "There are still unassigned shifts",
      ready: "Schedule looks good and ready to publish",
    },

    notify: {
      description:
        "You are about to notify workers of the published schedule.",
      ready: "Ready",
      skipped: "Skipped",
      sent: "Sent",
      failed: "Failed",
      warning:
        "Notifications will only be sent after confirmation.",
      none: "No recipients available",
      noPhone: "No phone number",
      reason: "Reason",
      missingTenantOrDate: "Missing tenant or date range",
      previewFailed: "Preview failed",
    },

    datePicker: {
      selectWeek: "Select Week",
      selectedRange: "Selected Range",
      quickSelect: "Quick Select",
      clickDateToSelectWeek:
        "Click any date to select Monday–Sunday",
      openWeeklyDatePicker: "Open weekly date picker",
      weeklySelectionHelper: "Select by week (Mon–Sun)",

      thisWeek: "This Week",
      thisWeekHelper: "Current Monday–Sunday",

      nextWeek: "Next Week",
      nextWeekHelper: "Upcoming Monday–Sunday",

      previousWeek: "Previous Week",
      previousWeekHelper: "Last full week",

      thisMonth: "This Month",
      thisMonthHelper: "Current full month",

      lastMonth: "Last Month",
      lastMonthHelper: "Previous month range",
    },
  },

  /* ===== DAYS ===== */
  days: {
    mon: "Mon",
    tue: "Tue",
    wed: "Wed",
    thu: "Thu",
    fri: "Fri",
    sat: "Sat",
    sun: "Sun",
  },

  /* ===== COMMON ===== */
  common: {
    hours: "hours",
    hourShort: "h",
  },
};

export default scheduler;