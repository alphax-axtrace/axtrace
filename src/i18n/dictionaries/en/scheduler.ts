/* ======================================================================
   src/i18n/dictionaries/en/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27 (1:1 parity with zh-CN scheduler pack)
   - ADD: full parity with latest zh-CN scheduler dictionary
   - ADD: workflow / insights / tooltips / toast / audit / errors keys
   - ADD: workspace shell header labels and descriptions
   - ADD: workspace shell load / tenant resolution errors
   - FIX: eliminate en / zh-CN key mismatch for Scheduler MVP
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "Scheduler Agent",
  weeklySchedule: "Weekly Schedule",
  coverage: "Coverage",
  confidence: "Confidence",
  rerun: "Re-run",
  autoAssign: "Auto Assign",
  publish: "Publish",
  confirmNotify: "Confirm & Notify",
  noShift: "No shift",
  board: "Board",
  shifts: "Shifts",
  workers: "Workers",
  fairness: "Fairness",
  conflicts: "Conflicts",
  insights: "Insights",

  /* ===== SHELL / HEADER ===== */
  calendar: "Scheduler Calendar",
  masterData: "Master Data",
  backToWorkspace: "Back to Workspace",
  masterDataDescription: "Manage scheduler input entities for",
  workspaceDescription: "Weekly schedule workspace for",
  reloadData: "Reload data",

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "Generate",
    fix: "Fix",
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
    noShift: "No shift",

    dragHint: "Drag to move or swap (same day)",
    dropHere: "Drop here to assign",
    sameDayOnly: "Same day only",
    differentDay: "Different day",

    drawerTitle: "Assign Open Shift",
    drawerSubtitle:
      "Please select the most suitable worker and continue to the next shift.",
    nextShift: "Next Shift",

    focusedDay: "Focused day",

    empty: {
      noWorkers: "No workers match the current search",
      noShifts: "No open shifts available",
      noMatch: "No matching shifts",
      noWorkersFilter: "No workers match the current filters",
      tryAdjust: "Try adjusting search or filters",
    },

    status: {
      allCovered: "All covered",
      needAttention: "Need attention",
      noUrgentIssues: "No urgent issues",
    },

    today: "Today",
    focused: "Focused",
  },

  /* ===== NAV ===== */
  navigation: {
    previousWeek: "Previous week",
    nextWeek: "Next week",
    thisWeek: "This week",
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
    displayOnlyMode: "Display only mode",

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
    rulesDescription: "Scheduling constraint rules",

    enforceTrainedOutlet: "Trained outlet only",
    enforceTrainedOutletHelper:
      "Only allow trained workers to be assigned to this outlet",

    enforceBannedOutlet: "Banned outlet restriction",
    enforceBannedOutletHelper:
      "Avoid assigning workers to restricted outlets",

    enforceHalalRule: "Halal rule",
    enforceHalalRuleHelper: "Respect halal outlet-related rules",

    enforceStudentCap: "Student cap",
    enforceStudentCapHelper: "Limit assignment count for student workers",

    weights: "Weights",
    weightsDescription: "Adjust scheduling priority weights",

    fairnessHelper: "Balance worker workload distribution",
    distance: "Distance",
    distanceHelper: "Consider worker-to-outlet distance",
    discipline: "Discipline",
    disciplineHelper: "Prioritize workers with higher discipline score",

    actions: "Actions",
    actionsDescription: "Execute scheduling actions",

    loadDemo: "Load Demo Data",
    generateSlots: "Generate Slots",

    aiModelEstimate: "AI Model Estimate",
    unassigned: "Unassigned",

    messages: {
      highRisk: "High-risk unassigned shifts",
      remaining: "There are still open shifts",
      ready: "Schedule looks good and is ready to publish",
    },

    notify: {
      description:
        "You are about to notify workers of the latest published schedule.",
      ready: "Ready to send",
      skipped: "Skipped",
      sent: "Sent",
      failed: "Failed",
      warning:
        "Notifications will only be sent after you confirm this action.",
      none: "Nothing to send",
      noPhone: "No phone number",
      reason: "Reason",
      missingTenantOrDate: "Missing tenant or date range",
      previewFailed: "Preview failed",
    },

    datePicker: {
      selectWeek: "Select Week",
      selectedRange: "Selected Range",
      quickSelect: "Quick Select",
      clickDateToSelectWeek: "Click any date to select Monday–Sunday",
      openWeeklyDatePicker: "Open weekly date picker",
      weeklySelectionHelper: "Weekly selection (Mon–Sun)",

      thisWeek: "This Week",
      thisWeekHelper: "Current Monday–Sunday",

      nextWeek: "Next Week",
      nextWeekHelper: "Upcoming Monday–Sunday",

      previousWeek: "Previous Week",
      previousWeekHelper: "Last completed week",

      thisMonth: "This Month",
      thisMonthHelper: "Current full month",

      lastMonth: "Last Month",
      lastMonthHelper: "Previous month range",
    },

    admin: {
      title: "Scheduler Admin",
      description: "Review master data and generate schedules",
      workspaceTitle: "Scheduler Workspace",
      workspaceDescription: "Plan, review, and adjust schedules",
      backToAdmin: "Back to Admin",

      loading: "Loading...",
      generating: "Generating...",
      generateSchedule: "Generate Schedule",

      scheduleStatus: "Schedule Status",

      masterData: "Master Data",
      schedulesTable: "Schedules Table",

      viewMasterData: "View Master Data",
      viewSchedulesTable: "View Schedules Table",

      searchMasterData: "Search master data",
      searchWorkersOutlet: "Search workers / outlets",

      pending: "Pending",
      confirmed: "Confirmed",
      declined: "Declined",
      allResponse: "All Responses",

      addWorker: "Add Worker",
      editSelected: "Edit Selected",
      delete: "Delete",

      save: "Save",
      cancel: "Cancel",

      active: "Active",
      inactive: "Inactive",

      fullTime: "Full Time",
      partTime: "Part Time",

      na: "-",

      workerLabel: "Worker Label",
      workerLabelAutoGenerated: "Auto-generated",
      workerNo: "Worker No",
      workerName: "Worker Name",

      employer: "Employer",
      permitType: "Permit Type",
      paymentType: "Payment Type",
      preferredLocation: "Preferred Location",

      phone: "Phone",
      remark: "Remark",

      selectEmployer: "Select Employer",
      selectPermitType: "Select Permit Type",
      selectPaymentType: "Select Payment Type",
      selectPreferredLocation: "Select Preferred Location",

      workerNameRequired: "Please enter worker name",
      workerTypeRequired: "Please select worker type",

      workerNoExists: "Worker code already exists: {code}",

      deleteWorkerConfirm: "Confirm delete {name}?",
      failedToDeleteWorker: "Failed to delete worker",
      failedToSaveWorker: "Failed to save worker",

      failedToLoadMasterData: "Failed to load master data",
      failedToLoadResults: "Failed to load schedule results",
      failedToGenerateSchedule: "Failed to generate schedule",

      noMasterDataMatch: "No matching master data",
      noAssignmentsMatch: "No matching schedule records",

      defaultRangeHelper: "Default range is current week (Mon–Sun)",

      outlets: "Outlets",
      requirements: "Requirements",
      availability: "Availability",

      schedules: "Schedules",

      restaurant: "Restaurant",
      response: "Response",

      resend: "Resend",
      change: "Change",

      yes: "Yes",
      no: "No",

      date: "Date",
      name: "Name",
      id: "ID",
      priority: "Priority",
      headcount: "Headcount",
      skill: "Skill",
      available: "Available",
      preferredShift: "Preferred Shift",
      availabilityRecords: "records",

      zone: "Zone",
      type: "Type",
    },
  },

  /* ===== DATE RANGE PICKER ===== */
  datePicker: {
    selectWeek: "Select Week",
    selectedRange: "Selected Range",
    quickSelect: "Quick Select",
    clickDateToSelectWeek: "Click any date to select Monday–Sunday",
    openWeeklyDatePicker: "Open weekly date picker",
    weeklySelectionHelper: "Weekly selection (Mon–Sun)",

    thisWeek: "This Week",
    thisWeekHelper: "Current Monday–Sunday",

    nextWeek: "Next Week",
    nextWeekHelper: "Upcoming Monday–Sunday",

    previousWeek: "Previous Week",
    previousWeekHelper: "Last completed week",

    thisMonth: "This Month",
    thisMonthHelper: "Current full month",

    lastMonth: "Last Month",
    lastMonthHelper: "Previous month range",
  },

  /* ===== ADMIN ===== */
  admin: {
    title: "Scheduler Admin",
    description: "Review master data and generate schedules",
    workspaceTitle: "Scheduler Workspace",
    workspaceDescription: "Plan, review, and adjust schedules",
    backToAdmin: "Back to Admin",

    loading: "Loading...",
    generating: "Generating...",
    generateSchedule: "Generate Schedule",

    scheduleStatus: "Schedule Status",

    masterData: "Master Data",
    schedulesTable: "Schedules Table",

    viewMasterData: "View Master Data",
    viewSchedulesTable: "View Schedules Table",

    searchMasterData: "Search master data",
    searchWorkersOutlet: "Search workers / outlets",

    pending: "Pending",
    confirmed: "Confirmed",
    declined: "Declined",
    allResponse: "All Responses",

    addWorker: "Add Worker",
    editSelected: "Edit Selected",
    delete: "Delete",

    save: "Save",
    cancel: "Cancel",

    active: "Active",
    inactive: "Inactive",

    fullTime: "Full Time",
    partTime: "Part Time",

    na: "-",

    workerLabel: "Worker Label",
    workerLabelAutoGenerated: "Auto-generated",
    workerNo: "Worker No",
    workerName: "Worker Name",

    employer: "Employer",
    permitType: "Permit Type",
    paymentType: "Payment Type",
    preferredLocation: "Preferred Location",

    phone: "Phone",
    remark: "Remark",

    selectEmployer: "Select Employer",
    selectPermitType: "Select Permit Type",
    selectPaymentType: "Select Payment Type",
    selectPreferredLocation: "Select Preferred Location",

    workerNameRequired: "Please enter worker name",
    workerTypeRequired: "Please select worker type",

    workerNoExists: "Worker code already exists: {code}",

    deleteWorkerConfirm: "Confirm delete {name}?",
    failedToDeleteWorker: "Failed to delete worker",
    failedToSaveWorker: "Failed to save worker",

    failedToLoadMasterData: "Failed to load master data",
    failedToLoadResults: "Failed to load schedule results",
    failedToGenerateSchedule: "Failed to generate schedule",

    noMasterDataMatch: "No matching master data",
    noAssignmentsMatch: "No matching schedule records",

    defaultRangeHelper: "Default range is current week (Mon–Sun)",

    outlets: "Outlets",
    requirements: "Requirements",
    availability: "Availability",

    schedules: "Schedules",

    restaurant: "Restaurant",
    response: "Response",

    resend: "Resend",
    change: "Change",

    yes: "Yes",
    no: "No",

    date: "Date",
    name: "Name",
    id: "ID",
    priority: "Priority",
    headcount: "Headcount",
    skill: "Skill",
    available: "Available",
    preferredShift: "Preferred Shift",
    availabilityRecords: "records",

    zone: "Zone",
    type: "Type",
  },

  /* ===== TOOLTIPS ===== */
  tooltips: {
    jumpToNextUnassigned: "Jump to next unassigned shift",
    noOtherUnassignedSlot: "No other unassigned shift available",
    movedToNextOpenShift: "Moved to next open shift",
    jumpedToCriticalIssue: "Jumped to critical issue",
    focusMode: "Focus mode",
    exitFocusMode: "Exit focus mode",
    expandConfigPanel: "Expand config panel",
    collapseConfigPanel: "Collapse config panel",
    expandOpenShiftsPanel: "Expand open shifts panel",
    collapseOpenShiftsPanel: "Collapse open shifts panel",
    openScheduleConfig: "Open schedule config",
    openShiftsPanel: "Open open-shifts panel",
    noScheduleChangesToPublish: "No schedule changes to publish",
    publishBeforeNotificationConfirmation:
      "Publish schedule before confirming notifications",
    noWorkersEligibleToNotify: "No workers eligible to notify",
    reviewAndConfirmWorkerNotifications:
      "Review and confirm worker notifications",
    jumpToFirstCriticalIssue: "Jump to first critical issue",
  },

  /* ===== TOAST ===== */
  toast: {
    autoAssignCompleted: "Auto Assign completed",
    publishedSuccessfully: "Published successfully",
    prePublishCheck: "Pre-publish check",
    whatsAppDispatchCompleted: "WhatsApp dispatch completed",
    assignedRecommendedWorker: "Assigned recommended worker",
    manualOverrideApplied: "Manual override applied",
    highRiskOverride: "High-risk override",
    movedToNextOpenShift: "Moved to next open shift",
    jumpedToCriticalIssue: "Jumped to critical issue",
  },

  /* ===== AUDIT ===== */
  audit: {
    scheduleUpdated: "Schedule Updated",
    manualAssignmentUpdated: "Manual assignment updated",
    manualUnassignmentUpdated: "Manual unassignment updated",
    boardMoveSwapUpdated: "Board move/swap updated",
    sourceSlot: "Source slot",
    targetWorker: "Target worker",
    day: "Day",
    autoAssign: "Auto Assign",
    prePublishCheck: "Pre-publish Check",
    publishBlocked: "Publish Blocked",
    publishSchedule: "Publish Schedule",
    whatsAppDispatch: "WhatsApp Dispatch",
    manualAssign: "Manual Assign",
    manualUnassign: "Manual Unassign",
  },

  /* ===== ERRORS ===== */
  errors: {
    tenantRequiredForAutoAssign: "Tenant ID is required for auto assign",
    autoAssignFailed: "Auto assign failed",
    cannotPublishSchedule: "Cannot publish schedule",
    tenantRequiredForPublish: "Tenant ID is required for publish",
    publishFailed: "Publish failed",
    tenantDateRequiredForWhatsApp:
      "Tenant ID and date range are required for WhatsApp send",
    whatsAppSendFailed: "WhatsApp send failed",
    whatsAppDispatchFailed: "WhatsApp dispatch failed",
    loadMasterFailed: "Failed to load scheduler master.",
    loadScheduleFailed: "Failed to load scheduler run state.",
    loadWorkspaceFailed: "Failed to load scheduler workspace.",
    tenantResolutionFailed:
      "Tenant could not be resolved from current domain or URL.",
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

  /* ===== COMMON (SCHEDULER-SCOPED) ===== */
  common: {
    hours: "hours",
    hourShort: "h",
  },
};

export default scheduler;