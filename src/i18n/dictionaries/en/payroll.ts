const payroll = {
  title: "Payroll Agent",
  subtitle: "Review payroll cycles, validation, preview, and Excel export.",
  placeholder:
    "Payroll workspace skeleton is ready. Cycle, validation, preview, and export sections will be connected next.",

  actions: {
    refresh: "Refresh",
    createCycle: "Create Cycle",
    generatePayroll: "Generate Payroll",
    validate: "Run Validation",
    generatePreview: "Generate Preview",
    export: "Export",
    exportExcel: "Export Excel",
    close: "Close",
    retry: "Retry",
  },

  cycle: {
    title: "Payroll Cycle",
    selected: "Selected Cycle",
    noCycle: "No payroll cycle selected",
    noCycleDescription: "Create or select a payroll cycle to get started.",
    startDate: "Start Date",
    endDate: "End Date",
    status: "Status",
    rule: "Cycle Rule",
    currency: "Currency",
    nextCycle: "Next Cycle",
  },

  toolbar: {
    status: "Status",
    payType: "Pay Type",
    search: "Search worker, ID, package, warning...",
    all: "All",
  },

  filters: {
    all: "All",
    ready: "Ready",
    warning: "Warning",
    blocked: "Blocked",
    monthly: "Monthly",
    hourly: "Hourly",
    daily: "Daily",
  },

  summary: {
    ready: "Ready",
    warning: "Warning",
    blocked: "Blocked",
    readiness: "Payroll Readiness",
    noSummary: "No validation summary yet",
  },

  validation: {
    title: "Validation Summary",
    issues: "Validation Issues",
    issueCount: "Issues",
    blockerCount: "Blockers",
    snapshotCount: "Workers in Snapshot",
    canGeneratePreview: "Can Generate Preview",

    packageMissing: {
      title: "Payroll package is missing",
      description: "Assign a payroll package before exporting payroll.",
    },
    payTypeMissing: {
      title: "Pay type is missing",
      description: "Configure the worker's pay type in Worker Master.",
    },
    monthlySalaryMissing: {
      title: "Monthly salary is missing",
      description: "Enter the worker's monthly salary in Worker Master.",
    },
    hourlyRateMissing: {
      title: "Hourly rate is missing",
      description: "Enter the worker's hourly rate in Worker Master.",
    },
    workingPackageMissing: {
      title: "Working package is missing",
      description: "Assign a working package before generating payroll.",
    },
    unknownIssue: {
      title: "Payroll issue found",
      description: "Review this worker's payroll setup before exporting.",
    },
  },

  preview: {
    title: "Payroll Preview",
    emptyTitle: "No payroll preview generated",
    emptyDescription: "Run validation and generate preview.",
  },

  table: {
    worker: "Worker",
    workerId: "Worker ID",
    payrollPackage: "Working Package",
    payType: "Pay Type",
    workedHours: "Worked Hours",
    workedDays: "Worked Days",
    assignmentCount: "Assignments",
    grossPay: "Gross Pay",
    netPay: "Net Pay",
    status: "Status",
    warnings: "Warnings",
    actions: "Actions",
    view: "View",
  },

  drawer: {
    title: "Worker Payroll",
    overview: "Overview",
    earnings: "Earnings",
    deductions: "Deductions",
    details: "Details",
    history: "History",
    noWorker: "No worker selected",
  },

  export: {
    title: "Export",
    history: "Export History",
    filename: "Filename",
    createdAt: "Created At",
    createdBy: "Created By",
    workerCount: "Workers",
    readyCount: "Ready",
    warningCount: "Warning",
    blockedCount: "Blocked",
    grossTotal: "Gross Total",
    netTotal: "Net Total",
    status: "Status",
    format: "Format",
    downloadReady: "Download Ready",
    exportedWithIssues: "Exported with validation issues",
    noHistory: "No export history yet",
    noHistoryDescription: "Exports will appear here after payroll is generated.",
  },

  state: {
    loading: "Loading payroll data...",
    exporting: "Exporting...",
    errorTitle: "Unable to load payroll data",
  },

  common: {
    workingPackage: {
      days: "{{count}} Days",
    },
  },
  
  attendance: {
    title: "Attendance Summary",
    scheduled: "Scheduled",
    off: "OFF",
    npl: "NPL",
    scheduledWorkingDays: "Scheduled Working Days",
    weeklyOffDays: "Weekly OFF Days",
    noPayLeaveDays: "No Pay Leave Days",
    annualLeaveDays: "Annual Leave Days",
    medicalLeaveDays: "Medical Leave Days",
    publicHolidayPaidDays: "Public Holiday Paid Days",
    unknownAttendanceDays: "Unknown Attendance Days",
  }
};

export default payroll;