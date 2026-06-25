const controlTowerValidationQueue = {
  validationQueue: {
    title: "Validation Queue",
    subtitle: "Review validation cases requiring human confirmation.",

    queue: {
      empty: "No validation cases found.",
      loading: "Loading validation cases...",
      error: "Unable to load validation cases.",
      allCases: "All Cases",
      caseCount: "{count} cases",
    },

    stats: {
      all: "All",
      open: "Open",
      inReview: "In Review",
      resolved: "Resolved",
      closed: "Closed",
      critical: "Critical",
      high: "High",
      medium: "Medium",
      low: "Low",
    },

    domain: {
      quality: "Quality",
      performance: "Performance",
      availability: "Availability",
    },

    status: {
      open: "Open",
      inReview: "In Review",
      resolved: "Resolved",
      closed: "Closed",
    },

    severity: {
      low: "Low",
      medium: "Medium",
      high: "High",
      critical: "Critical",
    },
    issueType: {
      MISSING_STANDARD_UPH: "Missing Standard UPH",
      ERP_MAPPING_REVIEW_REQUIRED: "ERP Mapping Review",
      LOW_MAPPING_CONFIDENCE: "Low Mapping Confidence",
      QUALITY_REASON_REQUIRED: "Quality Reason Required",
    },
    type: {
      control: "Control Tower",
      system: "System",
      finance: "Finance",
      ops: "Operations",
    },

    fields: {
      status: "Status",
      domain: "Domain",
      severity: "Severity",
      plant: "Plant",
      issueType: "Issue type",
      component: "Component",
      validationNotes: "Validation notes",
      assignedTo: "Assigned to",
      createdAt: "Created at",
      mo: "MO",
      product: "Product",
      workCenter: "Work Center",
      process: "Process",
      output: "Output",
      runtime: "Runtime",
      uph: "UPH",
      selectedCase: "Selected Case",
    },

    actions: {
      refresh: "Refresh",
      loadMore: "Load more",
      clearFilters: "Clear filters",
      generatePerformanceCases: "Generate Performance Cases",
      generating: "Generating...",
    },

    performance: {
      inlineFix: "Performance Fix",
      enterUph: "Enter UPH",
      previewPerformance: "Preview Performance",
      applyScope: "Apply Scope",
      scopeGroup: "Product + Process + Work Center",
      scopeMo: "This PO Only",
      affectedCases: "Affected Cases",
      apply: "Commit & Replace",
      resolutionGroup:
        "Standard UPH committed for Product / Process / Work Center group.",
      resolutionMo: "Standard UPH committed for this PO only.",
    },
  },
};

export default controlTowerValidationQueue;
