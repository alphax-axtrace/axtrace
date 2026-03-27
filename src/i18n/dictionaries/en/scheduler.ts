const scheduler = {
  /* ===== LEGACY ===== */
  title: "Scheduler",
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
  calendar: "Calendar",
  masterDataLabel: "Master Data",
  backToWorkspace: "Back to Workspace",
  masterDataDescription: "Scheduler master data for current tenant:",
  workspaceDescription: "Weekly scheduler workspace for current tenant:",
  reloadData: "Reload Data",

  /* ===== ADMIN SUMMARY ===== */
  adminSummary: {
    pagination: {
      showing: "Showing",
      of: "of",
      page: "Page",
    },
    actions: {
      prev: "Prev",
      next: "Next",
    },
    common: {
      yes: "Yes",
      no: "No",
    },
    sections: {
      workers: "Workers",
      outlets: "Outlets",
      requirements: "Contract Requirements",
      availability: "Availability",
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
      workers: "No worker records available.",
      outlets: "No outlet records available.",
      requirements: "No contract requirement records available.",
      availability: "No availability records available.",
    },
  },

  /* ===== MASTER DATA ===== */
  masterData: {
    workers: {
      title: "Workers",
      subtitle: "Read-only worker master data for MVP shell validation.",
      addWorker: "+ Add Worker",
      empty: "No workers found.",
      columns: {
        workerName: "Worker Name",
        workerId: "Worker ID",
        employmentType: "Employment Type",
        status: "Status",
      },
      status: {
        active: "active",
        inactive: "inactive",
      },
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