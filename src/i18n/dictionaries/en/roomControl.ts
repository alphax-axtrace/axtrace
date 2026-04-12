/* ======================================================================
   src/i18n/dictionaries/en/roomControl.ts

   PURPOSE
   ----------------------------------------------------------------------
   English dictionary for Room Control MVP.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-11
   - ADD: initial Room Control EN dictionary

   2026-04-12
   - ADD: floor plan section keys
   - ADD: live activity section keys
   - ADD: floor plan live note keys
   - KEEP: 1-to-1 structure for future zh-CN parity
   ====================================================================== */

const roomControl = {
  title: "Room Control",
  tagline: "Live room operations, bookings, and actions",
  bullets: [
    "Monitor live bookings and arrivals",
    "Track room usage visually",
    "Act on priority tasks instantly",
    "Support flexible invoice models",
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
  hoverAvailableSubtitle: "可用于新的预订或现场分配。",
  paymentPaid: "已付款",
  paymentPendingLabel: "待处理",
},

  liveActivity: {
    title: "Live Activity",
    subtitle: "Latest room operations and booking events",
    live: "Live",
    latest: "Latest",
    moreSingle: "more activity item",
    morePlural: "more activity items",
    drawerTitle: "All Activity",
    drawerSubtitle: "Full room operations timeline",
    closeDrawerAriaLabel: "Close activity drawer",
    closeButtonAriaLabel: "Close",
  },
};

export default roomControl;