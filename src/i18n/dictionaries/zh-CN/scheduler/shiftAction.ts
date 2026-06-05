const shiftAction = {
  title: "班次操作",
  subtitle: "查看并管理员工回复",

  waitingForWorkerResponse: "等待员工回复",
  waitingForWorkerResponseHelp:
    "WhatsApp通知已发送，正在等待员工回复。",

  workerConfirmed: "员工已确认",
  workerConfirmedHelp:
    "员工已通过WhatsApp确认此班次。",

  readyToNotify: "准备通知",
  readyToNotifyHelp:
    "已完成分配，可通知员工。",

  retryingWorkerResponse: "重新等待员工回复",
  retryingWorkerResponseHelp:
    "由于之前发送失败，正在重新发送WhatsApp通知。",

  attempt: "尝试",
  attemptOf: "第 {current} 次，共 {total} 次",

  noAttempt: "未尝试",

  pending: "待处理",
  confirmed: "已确认",
  ready: "准备就绪",
  retrying: "重试中",
  unknown: "未知",

  acceptShift: "接受班次",
  acceptShiftHelp:
    "确认该员工执行此班次",

  rejectShift: "拒绝班次",
  rejectShiftHelp:
    "员工无法出勤",

  resendMessage: "重新发送消息",

  replaceWorker: "更换员工",
  replaceWorkerHelp:
    "选择其他符合条件的员工替换当前分配",

  replaceWorkerExpandedHelp:
    "选择新员工后将替换当前分配。",

  expand: "展开",
  close: "关闭",

  expanded: "已展开",
  collapsed: "已收起",

  cancelReplace: "取消更换",

  replacingCurrentWorker:
    "替换中（当前员工）",

  bestMatch: "最佳匹配",
  recommended: "推荐",
  available: "可用",
  score: "评分",

  closestMatchToRoleSkills:
    "最符合岗位与技能要求",

  availableForEntireShift:
    "整个班次均可出勤",

  selectAsReplacement:
    "选择为替代人员",

  alternativeWorkers:
    "候选员工",

  blockedWorkers:
    "受限制员工",

  select: "选择",

  viewAllAlternatives:
    "查看全部 {count} 位候选员工",

  viewAllBlocked:
    "查看全部 {count} 位受限制员工",

  shiftTimeline:
    "班次时间线",

  planned: "已计划",

  assigned: "已分配",

  whatsappSent:
    "WhatsApp已发送",

  waitingForResponse:
    "等待回复",

  now: "当前",

  accepted: "已接受",

  completed: "已完成",

  currentAssignment:
    "当前分配",

  currentWorker:
    "当前员工",

  shiftContext:
    "班次信息",

  outlet: "门店",

  role: "岗位",

  date: "日期",

  time: "时间",

  slotId: "班次ID",

  zone: "区域",

  actionsInfo:
    "操作信息",

  maxAttempts:
    "最大尝试次数",

  currentAttempt:
    "当前尝试次数",

  dispatchState:
    "发送状态",

  allowedActions:
    "允许操作",

  assignedBy:
    "分配人",

  lastUpdated:
    "最后更新",

  auditTrail:
    "审计记录",

  viewAll:
    "查看全部",

  whatsappSentAttempt:
    "WhatsApp已发送（第 {attempt} 次）",

  assignedToWorker:
    "已分配给 {worker}",

  manualSlotCreated:
    "手动创建班次",

  bySystem:
    "系统",

  bySupervisor:
    "主管",

  removeShift:
    "移除班次",

  removeShiftHelp:
    "从排班中移除此班次",

  tip:
    "接受 / 拒绝 后，系统将根据您的操作自动更新班次状态。",

  searchWorkerPlaceholder:
    "搜索员工编号、姓名、雇主、准证类型...",

  completedAutoRemark:
    "班次结束后自动标记为完成",

  needsSupervisorFollowUp:
    "需要主管跟进",

  needsSupervisorFollowUpHelp:
    "此班次在下一步操作前需要主管审核。",

  workerRejected:
    "员工已拒绝",

  workerRejectedHelp:
    "员工拒绝了此班次，需要主管跟进。",

  alreadyNotified:
    "已通知",

  alreadyNotifiedHelp:
    "该分配已通知员工。",

  actionUnavailable:
    "操作不可用",

  actionUnavailableHelp:
    "此操作当前受发送规则限制。",

  dispatchUnavailable:
    "发送不可用",

  dispatchUnavailableHelp:
    "此分配的发送状态不可用。",

  needsReview:
    "需要审核",

  rejected:
    "已拒绝",

  alreadyNotifiedBadge:
    "已通知",

  blocked:
    "已限制",

  notCompleted:
    "未完成",

  offDisplayOnly:
    "OFF日",

  offDisplayOnlyHelp:
    "此为OFF班次，仅供显示。",

  offDisplayOnlyBadge:
    "OFF",

  displayOnly:
    "仅显示",

  displayOnlyBadge:
    "仅显示",

  displayOnlyShift:
    "仅显示班次",

  displayOnlyShiftHelp:
    "此班次无需员工回复。",
};

export default shiftAction;