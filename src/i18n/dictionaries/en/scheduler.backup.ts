/* ======================================================================
   src/i18n/dictionaries/en/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28 (FULL EN 1-1 COVERAGE)
   - ADD: full 1-1 mapping from zh-CN scheduler.ts
   - FIX: all missing EN keys from i18n check
   - KEEP: exact structure parity with zh-CN
   - RESULT: 100% EN ↔ ZH parity target

   2026-03-28 (TOP-LEVEL PARITY FIX)
   - ADD: missing top-level datePicker block
   - ADD: missing top-level admin block
   - ADD: missing top-level adminSummary block
   - ADD: missing top-level masterData block
   - FIX: preserve existing workspace.datePicker and workspace.admin
   - RESULT: resolves remaining missing EN keys reported by check:i18n

   2026-03-29
   - ADD: top-level demo story i18n block
   - FIX: support default / coverage / dispatch / fulfillment story keys
   - KEEP: no scheduler workflow logic change

   2026-04-09
   - FIX: merge duplicate common block
   - FIX: add workers master-data mobile / drawer / filter i18n keys
   - RESULT: resolves raw key rendering like scheduler.common.edit

   2026-05-23
   - ADD: notCompleted = "Not completed"
   - ADD: support timeline error state labeling for expired unfinished shifts
   - KEEP: existing translation keys and structure unchanged
   - RESULT: Timeline can display explicit error state messaging without breaking i18n contract
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "Scheduler",
  weeklySchedule: "Weekly Schedule",
  coverage: "Coverage",
  confidence: "Confidence",
  rerun: "Rerun",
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
  calendar: "Scheduler Calendar",
  masterDataLabel: "Master Data",
  backToWorkspace: "Back to Workspace",
  masterDataDescription: "Scheduler master data for current tenant:",
  workspaceDescription: "Weekly scheduling workspace for current tenant:",
  reloadData: "Reload Data",

  /* ===== COMMON ===== */
  common: {
    hours: "hours",
    hourShort: "h",
    tenant: "Tenant",
    edit: "Edit",
    disable: "Disable",
    previous: "Previous",
    next: "Next",
    moreActions: "More actions",
    enable: "Enable",
    enabling: "Enabling...",

    // 🔥 ADD THESE
    close: "Close",
    cancel: "Cancel",
    saving: "Saving...",
  },

  /* ===== DEMO ===== */
  demo: {
    default: {
      badge: "Demo",
      title: "Weekly scheduling overview",
      subtitle:
        "View and manage weekly workforce allocation with full visibility.",
      kpi: {
        primary: {
          label: "Coverage",
          value: "Balanced",
        },
        secondary: {
          label: "Visibility",
          value: "Full Week",
        },
        highlight: {
          label: "Focus",
          value: "Operational clarity",
        },
      },
      microcopy: "",
      cards: {
        coverage: {
          label: "Coverage",
          hint: "Assigned vs total shifts",
        },
        openShift: {
          label: "Open Shifts",
          hint: "Remaining unassigned",
        },
        attention: {
          label: "Needs Attention",
          hint: "Urgent or risky gaps",
        },
        confidence: {
          label: "Confidence",
          hint: "AI estimate",
        },
      },
    },

    coverage: {
      badge: "Coverage Story",
      title: "Balanced weekly workforce coverage",
      subtitle:
        "Show how the scheduler gives planners a clear weekly coverage view with easier identification of gaps and overload.",
      kpi: {
        primary: {
          label: "Coverage Health",
          value: "Balanced",
        },
        secondary: {
          label: "Planner Visibility",
          value: "Full Week",
        },
        highlight: {
          label: "Focus",
          value: "Weekly allocation clarity",
        },
      },
      microcopy: "Understand weekly coverage at a glance",
      cards: {
        coverage: {
          label: "Coverage Health",
          hint: "Workforce balance",
        },
        openShift: {
          label: "Open Gaps",
          hint: "Coverage gaps",
        },
        attention: {
          label: "Risk",
          hint: "Under / over allocation",
        },
        confidence: {
          label: "Stability",
          hint: "Planning confidence",
        },
      },
    },

    dispatch: {
      badge: "Dispatch",
      title: "Faster same-day shift response",
      subtitle:
        "Show how open shifts, quick reassignment, and operator visibility reduce coordination delay.",
      kpi: {
        primary: {
          label: "Response Speed",
          value: "< 10 min",
        },
        secondary: {
          label: "Open Shift Visibility",
          value: "Live",
        },
        highlight: {
          label: "Focus",
          value: "Rapid reassignment",
        },
      },
      microcopy: "Focus on real-time shift recovery",
      cards: {
        coverage: {
          label: "Response Speed",
          hint: "Time to assign",
        },
        openShift: {
          label: "Open Now",
          hint: "Immediate gaps",
        },
        attention: {
          label: "Urgent",
          hint: "Requires action",
        },
        confidence: {
          label: "Dispatch Confidence",
          hint: "Real-time readiness",
        },
      },
    },

    fulfillment: {
      badge: "Fulfillment",
      title: "Stronger shift fulfillment confidence",
      subtitle:
        "Show how planner visibility and structured worker coverage improve fill-rate confidence across the week.",
      kpi: {
        primary: {
          label: "Fill Confidence",
          value: "High",
        },
        secondary: {
          label: "Coverage Consistency",
          value: "Stable",
        },
        highlight: {
          label: "Focus",
          value: "Completion assurance",
        },
      },
      microcopy: "Ensure all shifts are fulfilled",
      cards: {
        coverage: {
          label: "Fill Rate",
          hint: "Assigned completeness",
        },
        openShift: {
          label: "Unfilled",
          hint: "Remaining slots",
        },
        attention: {
          label: "Gaps",
          hint: "Needs fulfillment",
        },
        confidence: {
          label: "Fulfillment Confidence",
          hint: "Completion likelihood",
        },
      },
    },
  },

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "Generate",
    fix: "Adjust",
    publish: "Publish",
    confirm: "Confirm",
  },

  /* ===== BOARD ===== */
  boardUI: {
    addShift: "Add Shift",
    moveHere: "Move Here",
    showingWorkersTotal: "{{shown}} of {{total}} total workers shown",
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
    drawerSubtitle: "Select the best worker and continue to next shift.",
    nextShift: "Next Shift",

    focusedDay: "Focused Day",

    empty: {
      noWorkers: "No workers match current search",
      noShifts: "No open shifts",
      noMatch: "No matching shifts",
      noWorkersFilter: "No workers match current filters",
      tryAdjust: "Try adjusting search or filters",
      noFixedShifts: "No fixed shifts yet",
    },

    status: {
      allCovered: "All Covered",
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
    loadingMore: "Loading more...",
  },

  /* ===== ACTION LABELS ===== */
  actions: {
    assignOpenShift: "Assign Shift",
    rerun: "Rerun",
  },

  /* ===== STATUS ===== */
  status: {
    ready: "Ready",
    unavailable: "Unavailable",
    assigning: "Assigning...",
    publishing: "Publishing...",
    sending: "Sending...",
    rerunning: "Rerunning...",
    loadingPreview: "Loading preview...",
  },

  /* ===== WORKSPACE ===== */
  workspace: {
    config: "Config",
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
    enforceTrainedOutletHelper: "Only assign trained workers",

    enforceBannedOutlet: "Banned Outlet Rule",
    enforceBannedOutletHelper: "Avoid banned outlets",

    enforceHalalRule: "Halal Rule",
    enforceHalalRuleHelper: "Follow halal constraints",

    enforceStudentCap: "Student Cap",
    enforceStudentCapHelper: "Limit student assignments",

    weights: "Weights",
    weightsDescription: "Adjust scoring priority",

    fairnessHelper: "Balance workload",
    distance: "Distance",
    distanceHelper: "Consider worker distance",
    discipline: "Discipline",
    disciplineHelper: "Prioritize discipline score",

    actions: "Actions",
    actionsDescription: "Execute scheduling actions",

    loadDemo: "Load Demo Data",
    generateSlots: "Generate Slots",

    aiModelEstimate: "AI Estimate",
    unassigned: "Unassigned",

    messages: {
      highRisk: "High risk unassigned shifts",
      remaining: "Shifts still unassigned",
      ready: "Schedule ready to publish",
    },

    notify: {
      description: "You are about to notify workers.",
      ready: "Ready (workers)",
      skipped: "Skipped (workers)",
      sent: "Sent",
      failed: "Failed",
      warning: "Notification will only send after confirmation.",
      none: "No recipients",
      noPhone: "No phone number",
      reason: "Reason",
      missingTenantOrDate: "Missing tenant or date",
      previewFailed: "Preview failed",
    },

    datePicker: {
      selectWeek: "Select Week",
      selectedRange: "Selected Range",
      quickSelect: "Quick Select",
      clickDateToSelectWeek: "Click any date to select Mon–Sun",
      openWeeklyDatePicker: "Open weekly picker",
      weeklySelectionHelper: "Select by week",

      thisWeek: "This Week",
      thisWeekHelper: "Current Mon–Sun",

      nextWeek: "Next Week",
      nextWeekHelper: "Upcoming Mon–Sun",

      previousWeek: "Previous Week",
      previousWeekHelper: "Last full week",

      thisMonth: "This Month",
      thisMonthHelper: "Current month",

      lastMonth: "Last Month",
      lastMonthHelper: "Previous month",
      selectedWeek: "Selected Week",
    },

    admin: {
      title: "Scheduler Admin",
      description: "View master data and generate schedule",
      workspaceTitle: "Scheduler Workspace",
      workspaceDescription: "Plan, view and adjust schedule",
      backToAdmin: "Back to Admin",

      loading: "Loading...",
      generating: "Generating...",
      generateSchedule: "Generate Schedule",

      scheduleStatus: "Schedule Status",

      masterData: "Master Data",
      schedulesTable: "Schedules Table",

      viewMasterData: "View Master Data",
      viewSchedulesTable: "View Schedules",

      searchMasterData: "Search Master Data",
      searchWorkersOutlet: "Search Workers / Outlet",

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
      workerLabelAutoGenerated: "Auto Generated",
      workerNo: "Worker ID",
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

      workerNameRequired: "Worker name required",
      workerTypeRequired: "Worker type required",

      workerNoExists: "Worker ID exists: {code}",

      deleteWorkerConfirm: "Delete {name}?",
      failedToDeleteWorker: "Failed to delete worker",
      failedToSaveWorker: "Failed to save worker",

      failedToLoadMasterData: "Failed to load master data",
      failedToLoadResults: "Failed to load schedule results",
      failedToGenerateSchedule: "Failed to generate schedule",

      noMasterDataMatch: "No master data match",
      noAssignmentsMatch: "No assignments match",

      defaultRangeHelper: "Default is current week (Mon–Sun)",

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
    clickDateToSelectWeek: "Click any date to select Mon–Sun",
    openWeeklyDatePicker: "Open weekly picker",
    weeklySelectionHelper: "Select by week (Mon–Sun)",

    thisWeek: "This Week",
    thisWeekHelper: "Current Mon–Sun",

    nextWeek: "Next Week",
    nextWeekHelper: "Upcoming Mon–Sun",

    previousWeek: "Previous Week",
    previousWeekHelper: "Last full week",

    thisMonth: "This Month",
    thisMonthHelper: "Current month",

    lastMonth: "Last Month",
    lastMonthHelper: "Previous month",
  },

  /* ===== ADMIN ===== */
  admin: {
    title: "Scheduler Admin",
    description: "View master data and generate schedule",
    workspaceTitle: "Scheduler Workspace",
    workspaceDescription: "Plan, view and adjust schedule",
    backToAdmin: "Back to Admin",

    loading: "Loading...",
    generating: "Generating...",
    generateSchedule: "Generate Schedule",

    scheduleStatus: "Schedule Status",

    masterData: "Master Data",
    schedulesTable: "Schedules Table",

    viewMasterData: "View Master Data",
    viewSchedulesTable: "View Schedules Table",

    searchMasterData: "Search Master Data",
    searchWorkersOutlet: "Search Workers / Outlet",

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
    workerLabelAutoGenerated: "Auto Generated",
    workerNo: "Worker ID",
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

    workerNameRequired: "Worker name required",
    workerTypeRequired: "Worker type required",

    workerNoExists: "Worker ID exists: {code}",

    deleteWorkerConfirm: "Delete {name}?",
    failedToDeleteWorker: "Failed to delete worker",
    failedToSaveWorker: "Failed to save worker",

    failedToLoadMasterData: "Failed to load master data",
    failedToLoadResults: "Failed to load schedule results",
    failedToGenerateSchedule: "Failed to generate schedule",

    noMasterDataMatch: "No master data match",
    noAssignmentsMatch: "No assignments match",

    defaultRangeHelper: "Default is current week (Mon–Sun)",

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
    jumpToNextUnassigned: "Jump to next unassigned",
    noOtherUnassignedSlot: "No other unassigned slot",
    movedToNextOpenShift: "Moved to next open shift",
    jumpedToCriticalIssue: "Jumped to critical issue",
    focusMode: "Focus mode",
    exitFocusMode: "Exit focus mode",
    expandConfigPanel: "Expand config panel",
    collapseConfigPanel: "Collapse config panel",
    expandOpenShiftsPanel: "Expand open shifts panel",
    collapseOpenShiftsPanel: "Collapse open shifts panel",
    openScheduleConfig: "Open schedule config",
    openShiftsPanel: "Open shifts panel",
    noScheduleChangesToPublish: "No changes to publish",
    publishBeforeNotificationConfirmation: "Publish before notify",
    noWorkersEligibleToNotify: "No eligible workers",
    reviewAndConfirmWorkerNotifications: "Review notifications",
    jumpToFirstCriticalIssue: "Jump to first critical issue",
  },

  /* ===== TOAST ===== */
  toast: {
    autoAssignCompleted: "Auto assign completed",
    publishedSuccessfully: "Published successfully",
    prePublishCheck: "Pre-publish check",
    whatsAppDispatchCompleted: "WhatsApp sent",
    assignedRecommendedWorker: "Assigned recommended worker",
    manualOverrideApplied: "Manual override applied",
    highRiskOverride: "High risk override",
    movedToNextOpenShift: "Moved to next open shift",
    jumpedToCriticalIssue: "Jumped to critical issue",
  },

  /* ===== AUDIT ===== */
  audit: {
    scheduleUpdated: "Schedule updated",
    manualAssignmentUpdated: "Manual assignment updated",
    manualUnassignmentUpdated: "Manual unassignment updated",
    boardMoveSwapUpdated: "Board move/swap updated",
    sourceSlot: "Source Slot",
    targetWorker: "Target Worker",
    day: "Day",
    autoAssign: "Auto Assign",
    prePublishCheck: "Pre-publish check",
    publishBlocked: "Publish blocked",
    publishSchedule: "Publish schedule",
    whatsAppDispatch: "WhatsApp dispatch",
    manualAssign: "Manual assign",
    manualUnassign: "Manual unassign",
  },

  /* ===== ERRORS ===== */
  errors: {
    tenantRequiredForAutoAssign: "Tenant required for auto assign",
    autoAssignFailed: "Auto assign failed",
    cannotPublishSchedule: "Cannot publish schedule",
    tenantRequiredForPublish: "Tenant required for publish",
    publishFailed: "Publish failed",
    tenantDateRequiredForWhatsApp: "Tenant + date required",
    whatsAppSendFailed: "WhatsApp send failed",
    whatsAppDispatchFailed: "WhatsApp dispatch failed",
    loadMasterFailed: "Failed to load master data",
    loadScheduleFailed: "Failed to load schedule",
    loadWorkspaceFailed: "Failed to load workspace",
    tenantResolutionFailed: "Unable to resolve tenant",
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

  /* ===== ADMIN SUMMARY ===== */
  adminSummary: {
    pagination: {
      showing: "Showing",
      of: "of",
      page: "Page",
    },
    actions: {
      prev: "Previous",
      next: "Next",
    },
    common: {
      yes: "Yes",
      no: "No",
    },
    sections: {
      workers: "Workers",
      outlets: "Outlets",
      requirements: "Requirements",
      availability: "Availability",
      locationSubtitle: "...",
      operatingSubtitle: "...",
      requirementSubtitle: "...",
    },
    workers: {
      id: "ID",
      name: "Name",
      type: "Type",
      zone: "Zone",
      maxHours: "Max Hours",
    },
    outlets: {
      id: "ID",
      name: "Name",
      zone: "Zone",
      halal: "Halal",
    },
    requirements: {
      outlet: "Outlet",
      dow: "Day",
      shift: "Shift",
      start: "Start",
      end: "End",
      headcount: "Headcount",
    },
    availability: {
      workerId: "Worker ID",
      date: "Date",
      available: "Available",
      preferredShift: "Preferred Shift",
    },
    empty: {
      workers: "No worker records.",
      outlets: "No outlet records.",
      requirements: "No requirement records.",
      availability: "No availability records.",
    },

  },

  /* ===== MASTER DATA ===== */
  masterData: {
    tabs: {
      workers: "Workers",
      outlets: "Outlets",
      requirements: "Requirements",
    },
    outlets: {
      title: "Outlet Master",
      recordsLoaded: "{{count}} LOCATION records loaded",
      addOutlet: "+ Add Outlet",
      searchPlaceholder: "Search outlet name or ID...",
    },
    badges: {
      masterData: "Master Data",
      requiresReview: "Requires Review",
    },
    workers: {
      title: "Workers",
      subtitle: "Read-only worker master data for MVP shell validation.",
      addWorker: "+ Add Worker",
      empty: "No workers found.",
      fixedOutlet: "Fixed",
      floater: "Floater",
      fourDay: "4 Days",
      fiveDay: "5 Days",
      sixDay: "6 Days",
      columns: {
        workerName: "Worker Name",
        workerId: "Worker ID",
        employmentType: "Employment Type",
        assignmentMode: "Assignment",
        workingPackage: "Package",
        status: "Status",
        preferredLocation: "Preferred Location",
        reliability: "Reliability",
        skills: "Skills",
        actions: "Actions",
        worker: "Worker",
        name: "name",
        phoneNumber: "phone number",
        fixedLocation: "fixed location",
        joinDate: "joined date",
        endDate: "end date",
        preferredLanguage: "Preferred Language",
        gender: "gender",
        type: "Type",
        fixedShifts: "Fixed Shifts",
      },
      status: {
        active: "Active",
        inactive: "Inactive",
      },
      readiness: {
        title: "Worker Readiness",
        activeWorkers: "Active workers",
        requireReview: "workers require review before scheduling.",
        filterRisk: "Filter risk workers →",
      },
      kpis: {
        active: "Active",
        inactive: "Inactive",
        watch: "Watch",
        risk: "Risk",
      },
      languages: {
        en: "English",
        zh: "Chinese",
        ms: "Malay",
      },
      outlets: {
        moreCount: "+{{count}}",
        searchPlaceholder: "Search outlet...",
        noOutletFound: "No outlet found",
        primary: "Primary",
        noFixedOutlet: "No fixed outlet",
      },
      searchPlaceholder:
        "Search by worker name, ID, phone, location, or skills...",
      indexed: "workers indexed",
      filters: {
        title: "Filters",
        subtitle: "Refine worker records for faster review.", // ✅ ADD HERE
        apply: "Apply", // ✅ ADD HERE

        collapse: "Collapse filters",
        expand: "Expand filters",
        employment: "Employment",
        status: "Status",
        reliability: "Reliability",
        preferredLocation: "Preferred Location",

        allTypes: "All Types",
        fullTime: "Full-time",
        partTime: "Part-time",

        allStatuses: "All Statuses",
        allSignals: "All Signals",
        allLocations: "All Locations",
      },

      quickFilters: {
        title: "Quick Filters",
        activeOnly: "Active Only",
        inactiveOnly: "Inactive Only",
        riskOnly: "Risk Only",
      },
      reliability: {
        good: "Reliable",
        warning: "Watch",
        risk: "Risk",
      },
      records: {
        title: "Worker Records",
        subtitle:
          "Review workforce records, eligibility, and governance signals.",
      },
      noSkillsRecorded: "No skills recorded",
      emptyStates: {
        noWorkersTitle: "No workers yet",
        noWorkersDescription:
          "No worker master data is currently available for this tenant. Add the first worker to start building your workforce base.",
        noMatchingTitle: "No matching workers",
        noMatchingDescription:
          "No workers match the current search and filter criteria. Try broadening the search or clearing the active filters.",
        clearFilters: "Clear Filters",
      },
      errors: {
        load: "Failed to load workers.",
        save: "Failed to save worker.",
        disable: "Failed to disable worker.",
        requiredNameAndId: "Worker Name and Worker ID are required.",
      },
      drawer: {
        profile: "Worker Profile",
        profileSubtitle:
          "Structured worker detail view for workforce governance.",
        scheduling: "Scheduling",
        eligible: "Eligible for scheduling",
        excluded: "Excluded from scheduling",
        governance: "Governance",
        skillsRecorded: "Skills Recorded",
        profileOverview: "Profile Overview",
        profileOverviewSubtitle:
          "Core worker identity and manager-facing reference fields.",
        employmentMatching: "Employment & Matching",
        employmentMatchingSubtitle:
          "Attributes used for placement, admin review, and worker matching.",
        workerId: "Worker ID",
        employment: "Employment",
        permitType: "Permit Type",
        preferredLanguage: "Preferred Language",
        employer: "Employer",
        paymentType: "Payment Type",
        school: "School",
        phone: "Phone",
        preferredLocations: "Preferred Locations",
        joinDate: "Join Date",
        endDate: "End Date",
        gender: "Gender",
        schedulingStatus: "Scheduling Status",
        reliabilityDiscipline: "Reliability & Discipline",
        reliabilityDisciplineSubtitle:
          "Governance summary for workforce control and review.",
        complaints: "Complaints",
        noResponse: "No Response",
        attendance: "Attendance",
        notes: "Notes",
        notesSubtitle:
          "Manager remarks and contextual notes for workforce handling.",
        noRemarks: "No manager remarks recorded.",
        timeline: "Activity Timeline",
        timelineSubtitle:
          "Recent worker governance signals for quick manager review.",
        editWorker: "Edit Worker",
        disabling: "Disabling...",
        disable: "Disable",
        availability: "Availability",
        availabilitySubtitle: "Latest submitted workforce availability.",
        loadingAvailability: "Loading availability...",
        noAvailabilitySubmitted: "No availability submitted.",
      },
      form: {
        fixedAssignments: {
          title: "Fixed Assignment",
          subtitle:
            "Assign fixed outlet, shift, and working day for this worker.",

          empty: "No fixed assignment added yet.",

          add: "Add assignment",
          remove: "Remove assignment",

          fields: {
            outlet: "Outlet",
            shift: "Shift",
            day: "Day",
            manualTime: "Manual time",
          },

          placeholders: {
            outlet: "Select outlet",
          },
        },
        header: {
          newWorker: "New Worker",
          workerProfile: "Worker Profile",
          createTitle: "Create Worker Profile",
          editTitle: "Edit Worker Profile",
          subtitle:
            "Structured worker master data editor for employment, matching, and communication readiness.",
        },

        sections: {
          fixedAssignmentShifts: {
            title: "Fixed Assignment Shifts",
            subtitle: "Configure recurring fixed outlet shifts for full-time workers.",
          },
          basic: {
            title: "Basic Info",
            subtitle: "Core worker identity and admin control.",

          },
          employment: {
            title: "Employment Info",
            subtitle:
              "Employment identity, permit, employer, and communication fields.",
          },
          matching: {
            title: "Matching Info",
            subtitle:
              "Outlet preference, skills, and worker matching attributes.",
          },
          preferences: {
            title: "Additional Preferences",
            subtitle: "Optional worker attributes for better planning context.",
          },
          notes: {
            title: "Notes",
            subtitle:
              "Manager-only context, operational notes, or special remarks.",
          },
        },

        fields: {
          workerName: "Worker Name",
          workerId: "Worker ID",
          status: "Status",
          employmentType: "Employment Type",
          permitType: "Permit Type",
          employer: "Employer",
          paymentType: "Payment Type",
          school: "School",
          phone: "Phone",
          joinDate: "Join Date",
          endDate: "End Date",
          remarks: "Remarks",
          skills: "Skills",
          preferredLocations: "Preferred Locations",
          preferredLanguage: "Preferred Language",
          gender: "Gender",
        },

        hints: {
          lockedInEditMode: "Locked in edit mode",
          adminOnly: "Visible in admin workflow only",
          skillsImproveMatching: "Used for scheduling match quality",
          firstTagPrimary: "First tag becomes primary",
        },

        placeholders: {
          workerName: "Enter worker name",
          workerId: "Enter worker ID",
          permitType: "Select or add permit type",
          employer: "Select or add employer",
          paymentType: "Select or add payment type",
          school: "Select or add school",
          phone: "+65 91234567",
          remarks: "Add manager notes or worker remarks",
          typeLocation: "Type a location and press Enter",
          addAnotherLocation: "Add another location",
          typeSkill: "Type a skill and press Enter",
          addAnotherSkill: "Add another skill",
          selectLanguage: "Select language",
          selectGender: "Select gender",
        },

        actions: {
          createWorker: "Create Worker",
          saveChanges: "Save Changes",
          addShift: "Add Shift",
          removeShift: "Remove shift",
        },

        footer: {
          createHint: "Create a clean worker profile before assigning shifts.",
          editHint: "Changes will update the worker master profile.",
        },

        language: {
          english: "English",
          chinese: "Chinese",
          malay: "Malay",
          tamil: "Tamil",
        },

        gender: {
          male: "Male",
          female: "Female",
        },

        primary: "Primary",
        add: "Add",
        addMore: "Add more...",
        preferredLocationsHelp:
          "The first tag will be used as the primary preferred location for backend compatibility.",
        skillsHelp:
          "Skills improve worker-to-shift matching quality and future recommendation accuracy.",
        removeItemAria: "Remove {{item}}",
      },
    },
  },

  /* ===== MINI (WECHAT / DOUBAO UI) ===== */
  mini: {
    title: "Scheduler Calendar",
    subtitle: "WeChat mini experience",

    back: "Back",
    toggleLanguage: "Toggle language",

    tools: "Tools",
    close: "Close",
    closeToolsSheet: "Close tools sheet",

    toolsTitle: "Tools",
    toolsSubtitle: "Quick actions and workspace entry points",

    chooseWeek: "Choose Week",
    chooseWeekDescription: "Switch current scheduling week and date range",

    filters: "Filters",
    filtersDescription: "Review worker, outlet, and schedule filters",

    masterData: "Master Data",
    masterDataDescription: "Open the master data workspace",

    insights: "Insights",
    insightsDescription: "Review coverage, risks, and recommendations",

    scheduleConfig: "Config",
    scheduleConfigDescription: "Review active scheduling rules and settings",

    refresh: "Refresh",
    refreshDescription: "Reload the current workspace view",
  },

  /* ===== MINI DETAIL (WECHAT / DOUBAO UI) ===== */
  miniDetail: {
    title: "Shift Details",
    subtitle: "Review recommendation, confidence, and next actions",

    close: "Close",
    closeSheet: "Close detail sheet",

    emptyTitle: "No detail selected",
    emptyDescription: "Select a shift or card to review details",

    shiftDetail: "Shift Detail",
    outlet: "Outlet",
    recommendedWorker: "Recommended Worker",

    aiRecommendation: "AI Recommendation",
    confidence: "Confidence",
    remarks: "Remarks",

    keyInsights: "Key Insights",
    constraints: "Constraints",

    assign: "Assign",
    swap: "Swap",
    override: "Override",

    noRecommendation: "No recommendation available",
    noRecommendationReason: "No recommendation reasoning available",
    noInsights: "No insight available",
    noConstraints: "No constraint found",
    notAvailable: "N/A",
  },

  week: {
    this: "This Week",
    next: "Next Week",
    last: "Last Week",
  },

  quickAdd: {
    title: "Quick Add",
    subtitle: "Create shift, off, or discipline issue quickly",
    editTitle: "Edit Shift",
    editSubtitle: "Update  shift, off, or discipline issue quickly",
    workerSummaryMode: "Fast add mode",

    modeLabel: "Type",
    modeShift: "Shift",
    modeOff: "OFF",
    modeDisciplineIssue: "Discipline",

    outletLabel: "Outlet",
    outletRequiredSuffix: "*",
    outletSearchPlaceholder: "Search outlet by name or code",
    outletNotRequired: "Not required for discipline issue",
    outletDisabledPlaceholder: "Outlet not required",
    outletSelected: "Selected",

    startLabel: "Start time",
    endLabel: "End time",

    durationLabel: "Quick duration",
    durationHint: "Tap to auto-fill end time",
    duration3: "+3h",
    duration5: "+5h",
    duration7: "+7h",
    duration75: "+7.5h",
    duration8: "+8h",
    duration9: "+9h",
    duration11: "+11h",
    duration12: "+12h",

    remarksLabel: "Remarks",
    remarksPlaceholder: "Optional notes",

    footerHint: "Fast add updates the board immediately",
    cancelButton: "Cancel",
    saveButton: "Save",
    savingButton: "Saving...",

    validationRequiredSummary: "Please complete the required fields.",
    validationStartRequired: "Start time is required.",
    validationEndRequired: "End time is required.",
    validationEndAfterStart: "End time must be later than start time.",
    validationOutletRequiredForShift: "Outlet is required for shift.",
    validationSaveFailed: "Unable to save right now. Please try again.",

    quickBadge: "Quick",
    recentLabel: "Recent",
    recentLoading: "Loading recent...",
    bestMatches: "Best matches",
    enterBadge: "Enter",
    aiBadge: "AI",
    categoryShift: "Shift",
    categoryStandby: "Standby",
    categorySchool: "School",
    categoryOff: "OFF",
    categoryDiscipline: "Discipline",
  },
  quickload: {
    exportWhatsapp: "Export WhatsApp",
    exportWhatsappCopied: "Copied",
    availabilityExport: {
      fullDay: "Full day",
      after: "After",
      before: "Before",
      off: "OFF",
      leave: "Leave",
      school: "SCHOOL",
      needHelp: "Need Help",
    },
employmentAll: "All Crew",
employmentFullTime: "FT Only",
employmentPartTime: "PT Only",
workers: "Workers",
outlets: "Outlets",
copyAvailabilityLink: "Copy availability link",
movingShift: "Moving shift",
    title: "Quick Load",
    month: "Month",
    week: "Week",
    year: "Year",
    groupBy: "Group by",
    worker: "Worker",
    outlet: "Outlet",
    allWorkers: "All workers",
    allOutlets: "All outlets",
    off: "OFF",
    unassigned: "Unassigned",
    noData: "No data",
    totalHours: "Total hours",
    totalShifts: "Shifts",
    boardView: "Plan",
    quickLoadView: "Runtime",
    clear: "Clear",
    selected: "selected",
    searchPlaceholder: "Search...",
    availabilityPrefix: "AVAIL",
    misc: "Misc Crew",
    availability: "Availability Display",

    responseFilter: "Response",
    responseAll: "All",
    responseResponded: "Response",
    responseNoResponse: "No Response",
  },
  copiedBadge: "Copied",
  recentUsage: "Used {count}×",

  deleteSlotConfirm: "Soft delete this slot?",
  deleteSlotSuccess: "Slot deleted",
  deleteSlotFailed: "Delete slot failed.",
  deleteAction: "Delete",
  deletingAction: "Deleting...",

  copyPrevWeekFailed: "Copy previous week failed.",
  copyAllNoWorkers: "No workers to copy.",
  copyAllFailed: "Bulk copy failed.",

  addShift: "+ Shift",

  quickAddSpecialOff: "OFF",
  quickAddSpecialDisciplineIssue: "DISCIPLINE ISSUE",
  copyWorkerSkippedCount: "skipped",
  copyWorkerSuccess: "copied",
  copyWorkerSkipped: "all skipped",
  copyWorkerNothing: "nothing to copy",

  copyAllSuccess: "Previous week copied",
  copyAllSkipped: "All skipped",
  copyAllNothing: "Nothing to copy",
  copyAllPartial: "Partial copy",

  copyProgressLabel: "Reusing last week's schedule",
  undoProgressLabel: "Reverting changes",
  undoSuccess: "Last copy rolled back",
  undoPartial: "Partial rollback",
  undoFailed: "Rollback failed",
  copyPrevWeek: "Copy Prev Week",
  copyPrevWeekLoading: "Copying...",
  copyPrevWeekAll: "Copy Prev Week (All)",
  copyPrevWeekAllLoading: "Copying...",
  copyPrevWeekAllProgress:
    "Copying previous week... {current} / {total} workers",
  copyPrevWeekAllSuccess:
    "Previous week copied • {copied} slots • {skipped} skipped",

  undoCopy: "Undo",
  undoCopyLoading: "Undoing...",

  sendWhatsapp: "Send Whatsapp",
  mdm: {
    outlets: {
      modal: {
        createTitle: "Create Outlet",
        editTitle: "Edit Outlet",
        eyebrow: "Outlet Master",
        subtitle:
          "Maintains LOCATION master data for Scheduler, WhatsApp, Payroll and Control Tower reuse.",
        close: "Close",
        cancel: "Cancel",
        save: "Save Outlet",
      },

      sections: {
        basic: "Basic Info",
        location: "Address / Geo Info",
        locationSubtitle: "Address, country, timezone and postal reference.",
        operating: "Operating Info",
        operatingSubtitle: "Opening days, hours and Excel row-level operating slots.",
        requirement: "Requirement Info",
        requirementSubtitle:
          "Skills, headcount and requirement notes from the source file.",
        alias: "Search Aliases",
        requirementSubtitleMatching:
          "Outlet preference, skills, and worker matching attributes.",
        coverage: "Coverage Requirements",
        coverageSubtitle:
          "Operating manpower coverage configuration.",
      },
      coverage: {
        "add": "Add Coverage",
        "remove": "Remove",
        "startTime": "Start Time",
        "endTime": "End Time",
        "skill": "Skill",
        "gender": "Gender Requirement",
        "requiredWorkers": "Required Workers",
        "days": "Operating Days",
        "notConfigured": "Coverage requirements not configured.",
        "selectSkill": "Select skill",
      },
      fields: {
        outletName: "Outlet Name",
        outletId: "Outlet ID",
        status: "Status",
        rawName: "Raw Name",
        country: "Country",
        timeZone: "Time Zone",
        postalCode: "Postal Code",
        postalLabel: "Postal Label",
        address: "Address",
        operatingDays: "Operating Days",
        startTime: "Start Time",
        endTime: "End Time",
        operatingSlots: "Operating Slots",
        requiredWorkers: "Required Workers",
        requiredSkill: "Required Skill",
        requiredSkills: "Required Skills",
        genderRequirement: "Gender Requirement",
        rawRequirementNotes: "Raw Requirement Notes",
        searchAliases: "Search Aliases",
        outlet: "Outlet",
        start: "Start",
        end: "End",
        days: "Days",
        skill: "Skill",
      },

      placeholders: {
        address: "Example: 19 Purvis St, Singapore 188598",
        requiredSkill: "Example: DW",
        requiredSkills: "DW, KH, CS",
        operatingDays: "MON-SUN",
        genderRequirement: "male & female",
        startTime: "10:00",
        endTime: "22:00",
        searchAliases: "IFM, Chin Chin, Restaurant name",
        operatingSlots: "Monday to Sunday | 10:00-22:00 | DW | male & female",
        rawRequirementNotes:
          "Dish washing, cashier, male/female requirement",
        typeSkill: "Type a skill and press Enter",
        addAnotherSkill: "Add another skill",
      },

      hints: {
        lockedInEditMode: "Locked in edit mode",
        preserveExcelRows: "Preserve row-level Excel meaning",
        numberOnly: "Only use this if the value is numeric",
        freeTextFromExcel: "Free text to support Excel values",
        skillsImproveMatching: "Used for scheduling match quality",
      },

      footer: {
        createHint: "Create a clean outlet profile before scheduling reuse.",
        editHint: "Changes will update the outlet master profile.",
      },
      table: {
        outlet: "Outlet",
        address: "Address",
        operating: "Operating",
        requirement: "Requirement",
        status: "Status",
        actions: "Actions",
      },
      help: {
        skills:
          "Skills improve worker-to-outlet matching quality and future recommendation accuracy.",
      },

    },

    status: {
      active: "Active",
      inactive: "Inactive",
    },

    country: {
      sg: "Singapore",
      my: "Malaysia",
      cn: "China",
    },

    timezone: {
      sg: "Asia/Singapore",
      my: "Asia/Kuala_Lumpur",
      cn: "Asia/Shanghai",
    },

    gender: {
      any: "Any",
      male: "Male",
      female: "Female",
    },

    skills: {
      dw: "Dishwashing",
      kh: "Kitchen Helper",
      cc: "Coffeeshop Cleaning",
      sc: "Service Crew",
      gw: "Glass Washing",
    },

  },
  runtime: {
    liveRuntime: "LIVE RUNTIME",
    title: "Runtime Coordination",
    updatedJustNow: "Updated just now",

    awaiting: "Awaiting",
    accepted: "Accepted",
    rejected: "Rejected",
    sent: "Sent",
    offline: "Offline",
    noResponse: "No Response",
    noWorkersFound: "No workers found",
    off: "OFF",
    workedThisWeek: "worked this week",
    searchWorker: "Search worker...",
    unknownOutlet: "Unknown Outlet",

    today: "Today",
    clear: "Clear",
    selected: "selected",
    filterLabels: {
      outlet: "Outlet",
      type: "Type",
      workers: "Workers",
    },
    filters: {
      pt: "PT",
      ft: "FT",
      floater: "Floater",
      awaiting: "Awaiting",
      rejected: "Rejected",
      all: "All",
      accepted: "Accepted",
    },

    notifyState: {
      sendable: "Sendable",
      pending: "Awaiting",
      accepted: "Accepted",
      unavailable: "Unavailable",
    },
    tabs: {
      runtime: "Runtime",
      staffing: "Staffing",
    },

    workerType: {
      fullTime: "FT",
      partTime: "PT",
      floater: "FL",
      workPermit: "WP",
      relief: "RF",
    },
  },
  shiftAction: {
    title: "Shift Action",
    subtitle: "Review and manage worker response",
    waitingForWorkerResponse: "Waiting for worker response",
    waitingForWorkerResponseHelp: "WhatsApp notification sent. Waiting for worker response.",
    workerConfirmed: "Worker confirmed",
    workerConfirmedHelp: "Worker confirmed this assignment via WhatsApp.",
    readyToNotify: "Ready to notify",
    readyToNotifyHelp: "Assignment is set and ready for worker notification.",
    retryingWorkerResponse: "Retrying worker response",
    retryingWorkerResponseHelp: "Retrying WhatsApp notification after a previous failed attempt.",
    attempt: "Attempt",
    attemptOf: "Attempt {current} of {total}",
    noAttempt: "No attempt",
    pending: "Pending",
    confirmed: "Confirmed",
    ready: "Ready",
    retrying: "Retrying",
    unknown: "Unknown",
    acceptShift: "Accept Shift",
    acceptShiftHelp: "Confirm this worker for the shift",
    rejectShift: "Reject Shift",
    rejectShiftHelp: "Worker not available",
    resendMessage: "Resend Message",
    replaceWorker: "Replace Worker",
    replaceWorkerHelp: "Choose another eligible worker to replace the current assignment",
    replaceWorkerExpandedHelp: "Choosing a new worker will replace the current assignment.",
    expand: "Expand",
    close: "Close",
    expanded: "Expanded",
    collapsed: "Collapsed",
    cancelReplace: "Cancel Replace",
    replacingCurrentWorker: "Replacing (Current Worker)",
    bestMatch: "Best Match",
    recommended: "Recommended",
    available: "Available",
    score: "Score",
    closestMatchToRoleSkills: "Closest match to role & skills",
    availableForEntireShift: "Available for entire shift",
    selectAsReplacement: "Select as Replacement",
    alternativeWorkers: "Alternative Workers",
    blockedWorkers: "Blocked Workers",
    select: "Select",
    viewAllAlternatives: "View all {count} alternatives",
    viewAllBlocked: "View all {count} blocked",
    shiftTimeline: "Shift Timeline",
    planned: "Planned",
    assigned: "Assigned",
    whatsappSent: "WhatsApp Sent",
    waitingForResponse: "Waiting for Response",
    now: "Now",
    accepted: "Accepted",
    completed: "Completed",
    currentAssignment: "Current Assignment",
    currentWorker: "Current Worker",
    shiftContext: "Shift Context",
    outlet: "Outlet",
    role: "Role",
    date: "Date",
    time: "Time",
    slotId: "Slot ID",
    zone: "Zone",
    actionsInfo: "Actions Info",
    maxAttempts: "Max attempts",
    currentAttempt: "Current attempt",
    dispatchState: "Dispatch state",
    allowedActions: "Allowed actions",
    assignedBy: "Assigned by",
    lastUpdated: "Last updated",
    auditTrail: "Audit Trail",
    viewAll: "View all",
    whatsappSentAttempt: "WhatsApp sent (Attempt {attempt})",
    assignedToWorker: "Assigned to {worker}",
    manualSlotCreated: "Manual slot created",
    bySystem: "by System",
    bySupervisor: "by Supervisor",
    removeShift: "Remove Shift",
    removeShiftHelp: "Remove this shift from schedule",
    tip: "Accept / Reject will update the shift automatically based on your action.",
    searchWorkerPlaceholder: "Search worker ID, name, employer, permit type...",
    completedAutoRemark: "Automatically marked as completed after shift end time",
    needsSupervisorFollowUp: "Needs supervisor follow-up",
    needsSupervisorFollowUpHelp: "This shift requires supervisor review before the next action.",
    workerRejected: "Worker rejected",
    workerRejectedHelp: "Worker rejected this assignment. Supervisor follow-up is required.",
    alreadyNotified: "Already notified",
    alreadyNotifiedHelp: "This assignment was already notified to the worker.",
    actionUnavailable: "Action unavailable",
    actionUnavailableHelp: "This action is currently blocked by dispatch rules.",
    dispatchUnavailable: "Dispatch unavailable",
    dispatchUnavailableHelp: "Dispatch state is unavailable for this assignment.",
    needsReview: "Needs Review",
    rejected: "Rejected",
    alreadyNotifiedBadge: "Already notified",
    blocked: "Blocked",
    notCompleted: "Not completed",
    offDisplayOnly: "OFF day",
    offDisplayOnlyHelp: "This is an OFF shift. Display only.",
    offDisplayOnlyBadge: "OFF",
    displayOnly: "Display only",
    displayOnlyBadge: "Display only",
    displayOnlyShift: "Display only shift",
    displayOnlyShiftHelp: "This shift does not require worker response.",
  },
};

export default scheduler;