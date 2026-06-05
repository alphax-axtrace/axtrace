const demo = {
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

    microcopy:
      "Understand weekly coverage at a glance",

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

    microcopy:
      "Focus on real-time shift recovery",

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

    microcopy:
      "Ensure all shifts are fulfilled",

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
};

export default demo;