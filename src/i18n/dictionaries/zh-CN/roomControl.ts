/* ======================================================================
   src/i18n/dictionaries/zh-CN/roomControl.ts

   PURPOSE
   ----------------------------------------------------------------------
   Simplified Chinese dictionary for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: full 1-to-1 parity with current en/roomControl.ts
   - KEEP: exact structure parity for Room Control VM and UI
   ====================================================================== */

const roomControl = {
  /* ===== CORE ===== */
  title: "房间控制",
  tagline: "实时房间运营、预订与操作",
  bullets: [
    "监控实时预订与到达情况",
    "可视化跟踪房间使用情况",
    "即时执行关键任务",
    "支持灵活的计费模式",
  ],

  /* ===== KPI ===== */
  kpis: {
    todayBookings: {
      label: "今日预订",
      note: "较昨日 +1",
      noteUp1: "较昨日 +1",
      noteUp2: "较昨日 +2",
    },
    roomsInUse: {
      label: "使用中房间",
      note: "75% 使用率",
      note75: "75% 使用率",
      note83: "83% 使用率",
    },
    pendingCheckins: {
      label: "待入住",
      note: "正在到达中",
      noteArrivingSoon: "2 位即将到达",
      noteArrivingNow: "1 位正在到达",
      noteCheckedIn: "1 位刚完成入住",
      noteAllProcessed: "所有到达均已处理",
    },
    unpaidBookings: {
      label: "未付款预订",
      note: "存在未结账单",
      note1Overdue: "1 笔逾期",
      note2Overdue: "2 笔逾期",
    },
  },

  /* ===== ROOMS ===== */
  rooms: {
    a: "房间 A",
    b: "房间 B",
    c: "房间 C",

    notes: {
      roomAInUse75: "使用中 · 75%",
      roomAInUse82: "使用中 · 82%",
      roomAExtended15: "已延长 · +15 分钟",
      roomAAwaitingPayment: "等待付款",
      roomANextBooking20: "下一笔预订将在 20 分钟后开始",

      roomBCheckedInStarted: "已入住 · 会话已开始",
      roomBInUsePaymentPending: "使用中 · 待付款",
      roomBArrivingIn10: "10 分钟后到达",
      roomBArrivingIn4: "4 分钟后到达",
      roomBGuestArrivingNow: "客人正在到达",

      roomCHeldForWalkIn: "为临时到店客户保留",
      roomCReadyAfterTurnover: "整理完成，可使用",
      roomCReadyForBooking: "可立即预订",
    },
  },

  /* ===== FLOOR PLAN ===== */
  floorPlan: {
    title: "平面图",
    subtitle: "实时房间可用与使用状态",
    signal: "信号",
    empty: "暂无房间布局。",
    availableAction: "点击分配 / 预订",
    inUseSuffix: "使用中",
    toArrivalSuffix: "即将到达",
    lateByPrefix: "延迟",
    paymentPending: "待付款",
    extended: "已延长",
    hoverBookedBy: "预订人",
    hoverGuest: "客人",
    hoverSource: "来源",
    hoverTime: "时间",
    hoverPayment: "付款",
    hoverNote: "备注",
    hoverAvailableTitle: "可用",
    hoverAvailableSubtitle: "可立即预订",
    paymentPaid: "已付款",
    paymentPendingLabel: "待处理",
    live: "实时",
  },

  /* ===== LEGEND ===== */
  legend: {
    available: "可用",
    reserved: "已预订",
    occupied: "使用中",
  },

  /* ===== ACTIVITY ===== */
  activity: {
    checkinPending: {
      title: "待入住",
      detail: "房间 B · 客人未到达",
    },
    paymentReceived: {
      title: "已收款",
      detail: "会议室 B · $120",
    },

    phase0: {
      item1: {
        title: "待入住",
        detail: "房间 B · 客人未到达",
      },
      item2: {
        title: "10 分钟后到达",
        detail: "John Tan · 房间 B",
      },
      item3: {
        title: "已收款",
        detail: "会议室 B · $120",
      },
      item4: {
        title: "新预订",
        detail: "John Tan（网站）",
      },
      item5: {
        title: "发票逾期",
        detail: "预订 #1023 · 房间 A",
      },
    },

    phase1: {
      item1: {
        title: "即将到达",
        detail: "John Tan · 房间 B，4 分钟后到达",
      },
      item2: {
        title: "前台已提醒",
        detail: "为房间 B 准备入住",
      },
      item3: {
        title: "临时到店客户已预留",
        detail: "房间 C · 保留将在 15 分钟后失效",
      },
      item4: {
        title: "已收款",
        detail: "会议室 B · $120",
      },
      item5: {
        title: "发票逾期",
        detail: "预订 #1023 · 房间 A",
      },
    },

    phase2: {
      item1: {
        title: "入住完成",
        detail: "John Tan · 房间 B 已使用中",
      },
      item2: {
        title: "会话开始",
        detail: "房间 B · 60 分钟预订",
      },
      item3: {
        title: "新预订",
        detail: "房间 A 延长已批准",
      },
      item4: {
        title: "临时保留失效",
        detail: "房间 C 已释放回库存",
      },
      item5: {
        title: "发票逾期",
        detail: "预订 #1023 · 房间 A",
      },
    },

    phase3: {
      item1: {
        title: "需要跟进付款",
        detail: "房间 B · 发票仍未付款",
      },
      item2: {
        title: "会话已延长",
        detail: "房间 A · 已增加 15 分钟",
      },
      item3: {
        title: "入住完成",
        detail: "John Tan · 房间 B 已使用中",
      },
      item4: {
        title: "优先发票提醒",
        detail: "预订 #1041 · 现已到期",
      },
      item5: {
        title: "房间 C 已准备就绪",
        detail: "整理完成",
      },
    },
  },

  /* ===== LIVE ACTIVITY PANEL ===== */
  liveActivity: {
    title: "实时活动",
    subtitle: "最新房间运营与预订事件",
    live: "实时",
    latest: "最新",
    moreSingle: "更多活动",
    morePlural: "更多活动",
    drawerTitle: "全部活动",
    drawerSubtitle: "完整房间运营时间线",
    closeDrawerAriaLabel: "关闭活动面板",
    closeButtonAriaLabel: "关闭",
  },

  /* ===== PRIORITY ===== */
  priority: {
    title: "优先操作",
    subtitle: "基于当前房间信号推荐的下一步操作",
    live: "实时",
    nextCritical: "下一项关键任务：",
    noCritical: "当前暂无关键任务",
    high: "高",
    medium: "中",
    low: "低",
  },

  /* ===== ACTIONS ===== */
  actions: {
    completeCheckin: "完成入住",
    verifyPayment: "确认付款",

    phase0: {
      item1: {
        title: "完成入住（房间 B）",
        note: "客人即将到达",
      },
      item2: {
        title: "确认付款",
        note: "发票仍未付款",
      },
    },

    phase1: {
      item1: {
        title: "准备前台交接",
        note: "房间 B 将在 4 分钟后到达",
      },
      item2: {
        title: "释放未使用的保留",
        note: "房间 C 的临时保留即将失效",
      },
    },

    phase2: {
      item1: {
        title: "确认预订延长",
        note: "房间 A 请求增加 15 分钟",
      },
      item2: {
        title: "开具会话发票",
        note: "房间 B 刚完成入住",
      },
    },

    phase3: {
      item1: {
        title: "收款（房间 B）",
        note: "当前会话的发票已逾期",
      },
      item2: {
        title: "准备下一位到达客户",
        note: "房间 A 即将完成周转",
      },
    },
  },

  /* ===== INVOICE ===== */
    invoice: {
    title: "计费模式",
    selectMode: "选择模式",

    longTerm: "长期租赁",
    longTermNote: "按月计费 · 固定租户",

    shortTerm: "短期预订",
    shortTermNote: "按次计费 · 临时预订",
    },
  demo: {
    todayRooms:
      "今日房务情况：已入住 24 间，6 个到店，3 个离店，2 个清洁中，1 个待维修问题。",

    attention:
      "需关注房间：1203 房待深度清洁，1508 房有维修工单，908 房延迟退房。",

    arrivals:
      "即将到店：今日 6 个入住，其中 2 个提前到店，1 位 VIP 需优先准备。",

    invoice:
      "账单洞察：长住提供稳定收入，短住带来更高周转与运营压力。",

    default:
      "房控演示已就绪。你可以查询房务情况、到店信息、需关注事项、清洁、维修或账单洞察。",
  },
};

export default roomControl;