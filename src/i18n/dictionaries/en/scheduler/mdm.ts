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
};

export default mdm;