const shiftAction = {
  title: "シフト対応",
  subtitle: "従業員応答の確認と管理",

  waitingForWorkerResponse: "従業員応答待ち",
  waitingForWorkerResponseHelp:
    "WhatsApp通知送信済み。従業員の応答を待機中です。",

  workerConfirmed: "従業員承諾済",
  workerConfirmedHelp:
    "従業員がWhatsAppでこのシフトを承諾しました。",

  readyToNotify: "通知準備完了",
  readyToNotifyHelp:
    "割当済み。従業員への通知準備が完了しています。",

  retryingWorkerResponse: "応答再送中",
  retryingWorkerResponseHelp:
    "前回失敗したためWhatsApp通知を再送しています。",

  attempt: "試行",
  attemptOf: "{total}回中 {current}回目",

  noAttempt: "試行なし",

  pending: "保留",
  confirmed: "承諾済",
  ready: "準備完了",
  retrying: "再送中",
  unknown: "不明",

  acceptShift: "シフト承諾",
  acceptShiftHelp:
    "この従業員をシフトへ確定します。",

  rejectShift: "シフト辞退",
  rejectShiftHelp:
    "従業員は対応不可です。",

  resendMessage: "再通知",

  replaceWorker: "従業員変更",
  replaceWorkerHelp:
    "現在の割当従業員を別の対象従業員へ変更します。",

  replaceWorkerExpandedHelp:
    "新しい従業員を選択すると現在の割当を置換します。",

  expand: "展開",
  close: "閉じる",

  expanded: "展開中",
  collapsed: "折りたたみ",

  cancelReplace: "変更取消",

  replacingCurrentWorker:
    "変更対象（現在の従業員）",

  bestMatch: "最適候補",
  recommended: "推奨",
  available: "対応可能",
  score: "スコア",

  closestMatchToRoleSkills:
    "職務・スキル適合度最高",

  availableForEntireShift:
    "全シフト対応可能",

  selectAsReplacement:
    "変更先として選択",

  alternativeWorkers:
    "代替候補",

  blockedWorkers:
    "対象外従業員",

  select: "選択",

  viewAllAlternatives:
    "代替候補をすべて表示 ({count})",

  viewAllBlocked:
    "対象外をすべて表示 ({count})",

  shiftTimeline:
    "シフト履歴",

  planned: "計画",

  assigned: "割当済",

  whatsappSent:
    "WhatsApp送信済",

  waitingForResponse:
    "応答待ち",

  now: "現在",

  accepted: "承諾済",

  completed: "完了",

  currentAssignment:
    "現在の割当",

  currentWorker:
    "現在の従業員",

  shiftContext:
    "シフト情報",

  outlet: "拠点",

  role: "役割",

  date: "日付",

  time: "時間",

  slotId: "スロットID",

  zone: "ゾーン",

  actionsInfo:
    "アクション情報",

  maxAttempts:
    "最大試行回数",

  currentAttempt:
    "現在の試行回数",

  dispatchState:
    "通知状態",

  allowedActions:
    "実行可能アクション",

  assignedBy:
    "割当者",

  lastUpdated:
    "最終更新",

  auditTrail:
    "監査履歴",

  viewAll:
    "すべて表示",

  whatsappSentAttempt:
    "WhatsApp送信済（{attempt}回目）",

  assignedToWorker:
    "{worker}へ割当",

  manualSlotCreated:
    "手動シフト作成",

  bySystem:
    "システム",

  bySupervisor:
    "管理者",

  removeShift:
    "シフト削除",

  removeShiftHelp:
    "このシフトをスケジュールから削除します。",

  tip:
    "承諾・辞退の結果に応じてシフト状態が自動更新されます。",

  searchWorkerPlaceholder:
    "従業員ID・氏名・雇用主・許可種別で検索...",

  completedAutoRemark:
    "シフト終了時刻後に自動完了処理",

  needsSupervisorFollowUp:
    "管理者対応必要",

  needsSupervisorFollowUpHelp:
    "次の対応前に管理者確認が必要です。",

  workerRejected:
    "従業員辞退",

  workerRejectedHelp:
    "従業員がこのシフトを辞退しました。管理者対応が必要です。",

  alreadyNotified:
    "通知済",

  alreadyNotifiedHelp:
    "この割当は既に従業員へ通知済みです。",

  actionUnavailable:
    "操作不可",

  actionUnavailableHelp:
    "通知ルールにより現在この操作は実行できません。",

  dispatchUnavailable:
    "通知不可",

  dispatchUnavailableHelp:
    "この割当では通知状態が利用できません。",

  needsReview:
    "要確認",

  rejected:
    "辞退",

  alreadyNotifiedBadge:
    "通知済",

  blocked:
    "対象外",

  notCompleted:
    "未完了",

  offDisplayOnly:
    "OFF日",

  offDisplayOnlyHelp:
    "OFFシフトです。表示専用です。",

  offDisplayOnlyBadge:
    "OFF",

  displayOnly:
    "表示専用",

  displayOnlyBadge:
    "表示専用",

  displayOnlyShift:
    "表示専用シフト",

  displayOnlyShiftHelp:
    "このシフトは従業員応答を必要としません。",
};

export default shiftAction;