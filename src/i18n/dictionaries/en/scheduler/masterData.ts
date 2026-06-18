const masterData = {
  title: "Masterdata",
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

    table: {
      outlet: "Outlet",
      outletId: "Outlet ID",
      address: "Address",
      operating: "Operating",
      requirement: "Requirement",
      status: "Status",
      actions: "Actions",
    },
  },
  requirements: {
    title: "Requirements",
    recordsLoaded: "{{count}} REQUIREMENT records loaded",
  },
  badges: {
    masterData: "Master Data",
    requiresReview: "Requires Review",
  },
  skills: {
    dw: "Dishwashing",
    kh: "Kitchen Helper",
    cc: "Coffeeshop Cleaning",
    gw: "Glass Washing",

    pm: "Project Manager",
    ba: "Business Analyst",
    sa: "Solution Architect",
    fs: "Fullstack Developer",
    dev: "Developer",
    qa: "QA Tester",
    cs: "Cybersecurity",
    co: "Consultant",

    operator: "Operator",
    technician: "Technician",
    qc: "Quality Control",
    supervisor: "Supervisor",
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
      subtitle: "Refine worker records for faster review.",
      apply: "Apply",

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
      all: "All",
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
      createAvailabilityLinkFailed: "Failed to create availability link.",
      availabilityLinkMissing: "Availability link not found.",
      sendAvailabilityRequestFailed: "Failed to send availability request.",
      phoneMissing: "Phone Number Missing",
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
      permitType: "Pass Type",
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
      reliabilityScore: "Reliability Score",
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
          subtitle:
            "Configure recurring fixed outlet shifts for full-time workers.",
        },
        basic: {
          title: "Basic Info",
          subtitle: "Core worker identity and admin control.",
        },
        employment: {
          title: "Employment Info",
          subtitle:
            "Employment identity, pass, employer, and communication fields.",
        },
        matching: {
          title: "Matching Info",
          subtitle:
            "Outlet preference, skills, and worker matching attributes.",
        },
        preferences: {
          title: "Preferences",
          subtitle:
            "Outlet preference, skills, and worker matching attributes.",
        },
        compensation: {
          title: "Compensation",
          subtitle: "Worker salary profile for payroll master data.",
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
        permitType: "Pass Type",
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
        assignmentMode: "Assignment Mode",
        address: "Address / Area",
        referral: "Referral",
        payType: "Pay Type",
        hourly: "Hourly",
        monthly: "Monthly",
        daily: "Daily",
        hourlyRate: "Hourly Rate",
        dailySalary: "Daily Salary",
        monthlySalary: "Monthly Salary",
        workingPackage: "Working Package",
        annualLeaveEntitlementDays: "Annual Leave",
        medicalLeaveEntitlementDays: "Medical Leave",
        salaryEffectiveDate: "Salary Effective Date",
      },

      hints: {
        lockedInEditMode: "Locked in edit mode",
        adminOnly: "Visible in admin workflow only",
        skillsImproveMatching: "Used for scheduling match quality",
        firstTagPrimary: "First tag becomes primary",
        autoGenerated: "Auto-generated",
      },

      placeholders: {
        workerName: "Enter worker name",
        workerId: "Enter worker ID",
        permitType: "Select Pass Type",
        employer: "Select Employer",
        paymentType: "Select Payment Type",
        school: "Select school",
        phone: "+65 91234567",
        remarks: "Add manager notes or worker remarks",
        typeLocation: "Type a location and press Enter",
        addAnotherLocation: "Add another location",
        typeSkill: "Type a skill and press Enter",
        addAnotherSkill: "Add another skill",
        selectSkill: "Select skill",
        selectLanguage: "Select Language",
        selectGender: "Select Gender",
        selectPayType: "Select Pay Type",
        address: "Select Address",
        referral: "Example: ABC",
        hourlyRate: "Example: 7.50",
        dailySalary: "Example: 100",
        monthlySalary: "Example: 2800",
        workingPackage: "Example: 6 Day",
        annualLeaveEntitlementDays: "Example: 7",
        medicalLeaveEntitlementDays: "Example: 14",
      },

      actions: {
        createWorker: "Create Worker",
        saveChanges: "Save Changes",
        addShift: "Add Shift",
        removeShift: "Remove shift",
        viewProfile: "View Profile",
        copyAvailabilityLink: "Copy Availability Link",
        requestAvailability: "Request Availability",
        enable: "Enable",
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
    profile: {
      actions: {
        backToWorkers: "Back to Workers",
        more: "More",
      },
      tabs: {
        overview: "Overview",
        availability: "Availability",
        employment: "Employment",
        assignments: "Assignments",
        payroll: "Payroll",
        auditLog: "Audit Log",
        documents: "Documents",
        notes: "Notes",
      },
      sections: {
        latestAvailability: "Latest Availability (Next 7 Days)",
        fixedAssignment: "Fixed Assignment",
        timeline: "Timeline (Latest Events)",
      },
      fields: {
        workerType: "Worker Type",
        assignmentMode: "Assignment Mode",
        workingPackage: "Working Package",
        phoneNumber: "Phone Number",
        primaryOutlet: "Primary Outlet",
        fixedShifts: "Fixed Shifts",
      },
      status: {
        goodReliability: "Good Reliability",
        canBeScheduled: "Can be scheduled",
        cannotBeScheduled: "Cannot be scheduled",
        noFixedShifts: "No fixed shifts configured.",
        noSupervisorNotes: "No supervisor notes.",
        mvpPlaceholder: "MVP placeholder",
      },
    },
  },
  scheduleGeneration: {
    confirmTitle: "Auto Generate Schedule",
    confirmWeek: "Week",
    confirmDescription:
      "Generate draft schedule using Coverage Requirements and Fixed Assignments?",
    successTitle: "Schedule Generated",
    failedTitle: "Schedule Generation Failed",
    failedDescription: "Failed to generate schedule.",
    tenantOrDateMissing: "Tenant or schedule week is missing.",
    generated: "Generated",
    fixedWorkerAssignments: "Fixed Worker Assignments",
    miscCrewAssignments: "Misc Crew Assignments",
    undo: "Undo",
    undoLoading: "Undoing...",
    undoConfirm: "Undo the last Auto Assign generated schedule?",
    undoSuccess: "Auto Assign rolled back",
    removed: "Removed",
    undoFailed: "Failed to undo Auto Assign",
    skipped: "Skipped",
    refreshing: "Refreshing",
    waitForRefresh:
      "Scheduler is refreshing. Please try again after the board is ready.",
  },
};

export default masterData;
