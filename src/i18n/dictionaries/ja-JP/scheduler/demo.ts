const demo = {
  default: {
    badge: "デモ",
    title: "週間シフト概要",
    subtitle:
      "週間の人員配置状況を可視化し、管理できます。",

    kpi: {
      primary: {
        label: "充足率",
        value: "均衡",
      },
      secondary: {
        label: "可視性",
        value: "週間全体",
      },
      highlight: {
        label: "重点",
        value: "運営の透明性",
      },
    },

    microcopy: "",

    cards: {
      coverage: {
        label: "充足率",
        hint: "割当済み / 総シフト数",
      },
      openShift: {
        label: "未割当シフト",
        hint: "未割当残数",
      },
      attention: {
        label: "要対応",
        hint: "リスクまたは緊急事項",
      },
      confidence: {
        label: "信頼度",
        hint: "AI予測",
      },
    },
  },

  coverage: {
    badge: "充足ストーリー",
    title: "バランスの取れた週間人員配置",
    subtitle:
      "スケジューラにより、配置不足や過剰配置を簡単に把握できます。",

    kpi: {
      primary: {
        label: "充足健全性",
        value: "均衡",
      },
      secondary: {
        label: "管理者可視性",
        value: "週間全体",
      },
      highlight: {
        label: "重点",
        value: "週間配置の明確化",
      },
    },

    microcopy:
      "週間充足状況を一目で把握",

    cards: {
      coverage: {
        label: "充足健全性",
        hint: "人員バランス",
      },
      openShift: {
        label: "未充足枠",
        hint: "配置不足",
      },
      attention: {
        label: "リスク",
        hint: "不足 / 過剰配置",
      },
      confidence: {
        label: "安定性",
        hint: "計画信頼度",
      },
    },
  },

  dispatch: {
    badge: "ディスパッチ",
    title: "当日シフト対応の迅速化",
    subtitle:
      "空きシフト、再配置、運営可視性により対応遅延を削減します。",

    kpi: {
      primary: {
        label: "対応速度",
        value: "10分未満",
      },
      secondary: {
        label: "空きシフト可視性",
        value: "リアルタイム",
      },
      highlight: {
        label: "重点",
        value: "迅速な再配置",
      },
    },

    microcopy:
      "リアルタイムなシフト回復に集中",

    cards: {
      coverage: {
        label: "対応速度",
        hint: "割当時間",
      },
      openShift: {
        label: "現在の空き枠",
        hint: "即時対応必要",
      },
      attention: {
        label: "緊急",
        hint: "対応必須",
      },
      confidence: {
        label: "対応信頼度",
        hint: "即時稼働準備",
      },
    },
  },

  fulfillment: {
    badge: "充足",
    title: "シフト充足率の向上",
    subtitle:
      "可視性と計画的な人員配置で充足率の信頼性を向上させます。",

    kpi: {
      primary: {
        label: "充足信頼度",
        value: "高",
      },
      secondary: {
        label: "配置安定性",
        value: "安定",
      },
      highlight: {
        label: "重点",
        value: "完了保証",
      },
    },

    microcopy:
      "全シフトの充足を確保",

    cards: {
      coverage: {
        label: "充足率",
        hint: "割当完了率",
      },
      openShift: {
        label: "未充足",
        hint: "残り枠",
      },
      attention: {
        label: "不足",
        hint: "補充必要",
      },
      confidence: {
        label: "充足信頼度",
        hint: "完了可能性",
      },
    },
  },
};

export default demo;