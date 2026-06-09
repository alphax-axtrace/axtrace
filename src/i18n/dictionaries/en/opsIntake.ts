const opsIntake = {
  title: "Situation Center",
  subtitle: "Review operational situations requiring validation or action.",

  queue: {
    title: "Validation Queue",
    empty: "No validation cases found.",
    loading: "Loading validation cases...",
    error: "Unable to load validation cases.",
    allCases: "All Cases",
    quality: "Quality",
    performance: "Performance",
    caseCount: "{count} cases",
  },

  filters: {
    plant: "Plant",
    domain: "Domain",
    status: "Status",
    issueType: "Issue type",
    all: "All",
    clear: "Clear filters",
  },

  actions: {
    refresh: "Refresh",
    save: "Save",
    resolve: "Resolve",
    reject: "Reject",
    generateMissingCases: "Generate Missing Validation Cases",
    loadMore: "Load more",
    close: "Close",
  },

  fields: {
    caseId: "Case ID",
    component: "Component",
    domain: "Domain",
    plant: "Plant",
    issueType: "Issue type",
    severity: "Severity",
    status: "Status",
    validationNotes: "Validation notes",
    resolutionSummary: "Resolution summary",
    assignedTo: "Assigned to",
    assignedGroup: "Assigned group",
    evidenceSnapshot: "Evidence snapshot",
    sourceTraceability: "Source traceability",
    sourceEntity: "Source entity",
    sourcePk: "Source PK",
    sourceSk: "Source SK",
    createdAt: "Created at",
    createdBy: "Created by",
    updatedAt: "Updated at",
    updatedBy: "Updated by",
    resolvedAt: "Resolved at",
    resolvedBy: "Resolved by",
  },

  status: {
    open: "Open",
    inReview: "In Review",
    resolved: "Resolved",
    rejected: "Rejected",
  },

  severity: {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  },

  domain: {
    quality: "Quality",
    performance: "Performance",
  },

  empty: {
    noSelection: "Select a validation case.",
    noEvidence: "No evidence snapshot available.",
    noSource: "No source traceability available.",
  },

  messages: {
    saved: "Validation case updated.",
    resolved: "Validation case resolved.",
    generated: "Missing validation cases generated.",
  },
  
};

export default opsIntake;