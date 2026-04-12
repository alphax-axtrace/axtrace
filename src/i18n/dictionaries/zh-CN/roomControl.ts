/* ======================================================================
   src/i18n/dictionaries/zh-CN/roomControl.ts

   PURPOSE
   ----------------------------------------------------------------------
   Simplified Chinese dictionary for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: initial Room Control zh-CN dictionary

   2026-04-12
   - ADD: floor plan section keys
   - ADD: live activity section keys
   - ADD: floor plan live note keys
   - KEEP: 1-to-1 structure with EN dictionary
   ====================================================================== */

const roomControl = {
  title: "房间控制",
  tagline: "实时管理房间运营、预订与待办操作",
  bullets: [
    "监控实时预订与到访情况",
    "以可视化方式追踪房间使用状态",
    "即时处理优先任务",
    "支持灵活的开票模式",
  ],

  floorPlan: {
    title: "平面图",
    subtitle: "实时查看房间可用情况与使用状态",
    signal: "信号",
    empty: "暂无房间布局。",
    availableAction: "点击分配 / 预订",
    inUseSuffix: "使用中",
    toArrivalSuffix: "后到达",
    lateByPrefix: "已延迟",
    paymentPending: "待付款",
    extended: "已延长",
    hoverBookedBy: "预订人",
    hoverGuest: "来访者",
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

  liveActivity: {
    title: "实时动态",
    subtitle: "最新房间运营与预订事件",
    live: "实时",
    latest: "最新",
    moreSingle: "条更多动态",
    morePlural: "条更多动态",
    drawerTitle: "全部动态",
    drawerSubtitle: "完整房间运营时间线",
    closeDrawerAriaLabel: "关闭动态抽屉",
    closeButtonAriaLabel: "关闭",
  },
  legend: {
  available: "可用",
  reserved: "已预订",
  occupied: "使用中",
},
};

export default roomControl;