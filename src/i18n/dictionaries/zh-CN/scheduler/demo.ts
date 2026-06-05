const demo = {
  default: {
    badge: "演示",
    title: "每周排班概览",
    subtitle:
      "全面查看和管理每周人力安排。",

    kpi: {
      primary: {
        label: "覆盖率",
        value: "均衡",
      },
      secondary: {
        label: "可视性",
        value: "整周",
      },
      highlight: {
        label: "重点",
        value: "运营清晰度",
      },
    },

    microcopy: "",

    cards: {
      coverage: {
        label: "覆盖率",
        hint: "已分配班次 / 总班次",
      },
      openShift: {
        label: "空缺班次",
        hint: "待分配班次",
      },
      attention: {
        label: "需关注",
        hint: "风险或缺口",
      },
      confidence: {
        label: "信心指数",
        hint: "AI 预测",
      },
    },
  },

  coverage: {
    badge: "覆盖分析",

    title: "均衡的每周人力覆盖",

    subtitle:
      "帮助排班人员快速识别缺口与过度安排情况。",

    kpi: {
      primary: {
        label: "覆盖健康度",
        value: "均衡",
      },
      secondary: {
        label: "排班可视性",
        value: "整周",
      },
      highlight: {
        label: "重点",
        value: "排班清晰度",
      },
    },

    microcopy:
      "快速掌握每周覆盖情况",

    cards: {
      coverage: {
        label: "覆盖健康度",
        hint: "人力平衡情况",
      },
      openShift: {
        label: "覆盖缺口",
        hint: "待补充人力",
      },
      attention: {
        label: "风险",
        hint: "不足 / 过量安排",
      },
      confidence: {
        label: "稳定性",
        hint: "排班信心",
      },
    },
  },

  dispatch: {
    badge: "调度",

    title: "提升当日班次响应速度",

    subtitle:
      "通过空缺班次与快速调配减少协调延迟。",

    kpi: {
      primary: {
        label: "响应速度",
        value: "< 10 分钟",
      },
      secondary: {
        label: "空缺可视性",
        value: "实时",
      },
      highlight: {
        label: "重点",
        value: "快速调配",
      },
    },

    microcopy:
      "专注实时班次补位",

    cards: {
      coverage: {
        label: "响应速度",
        hint: "完成分配时间",
      },
      openShift: {
        label: "当前空缺",
        hint: "急需补位",
      },
      attention: {
        label: "紧急",
        hint: "需要处理",
      },
      confidence: {
        label: "调度信心",
        hint: "实时准备度",
      },
    },
  },

  fulfillment: {
    badge: "履约",

    title: "提高班次履约信心",

    subtitle:
      "通过清晰规划提升整周班次完成率。",

    kpi: {
      primary: {
        label: "履约信心",
        value: "高",
      },
      secondary: {
        label: "覆盖稳定性",
        value: "稳定",
      },
      highlight: {
        label: "重点",
        value: "完成保障",
      },
    },

    microcopy:
      "确保所有班次顺利完成",

    cards: {
      coverage: {
        label: "完成率",
        hint: "分配完成度",
      },
      openShift: {
        label: "未完成",
        hint: "剩余空缺",
      },
      attention: {
        label: "缺口",
        hint: "需要补位",
      },
      confidence: {
        label: "履约信心",
        hint: "完成可能性",
      },
    },
  },
};

export default demo;