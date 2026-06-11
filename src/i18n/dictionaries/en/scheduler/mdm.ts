// src/i18n/dictionaries/en/scheduler/mdm.ts

const mdm = {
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
      coverageSubtitle: "Operating manpower coverage configuration.",
    },

    coverage: {
      add: "Add Coverage",
      remove: "Remove",
      startTime: "Start Time",
      endTime: "End Time",
      skill: "Skill",
      gender: "Gender Requirement",
      requiredWorkers: "Required Workers",
      days: "Operating Days",
      notConfigured: "Coverage requirements not configured.",
      selectSkill: "Select skill",
    },
    basic: {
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
  },
  status: {
    active: "Active",
    inactive: "Inactive",
  },

  gender: {
    any: "Any",
    male: "Male",
    female: "Female",
  },

  salary: {
    sectionTitle: "Compensation",
    sectionSubtitle: "Worker salary profile for payroll master data.",
    payType: "Pay Type",
    hourly: "Hourly",
    monthly: "Monthly",
    daily: "Daily",
    hourlyRate: "Hourly Rate",
    dailySalary: "Daily Salary",
    monthlySalary: "Monthly Salary",
    workDaysPerWeek: "Work Days / Week",
    annualLeaveEntitlementDays: "Annual Leave",
    medicalLeaveEntitlementDays: "Medical Leave",
  },

  salaryPlaceholders: {
    hourlyRate: "Example: 7.50",
     dailySalary: "Example: 100",
    monthlySalary: "Example: 2800",
    workDaysPerWeek: "Example: 6",
    annualLeaveEntitlementDays: "Example: 7",
    medicalLeaveEntitlementDays: "Example: 14",
  },
};

export default mdm;