/* ======================================================================
   src/i18n/dictionaries/zh-CN/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-27 (full board coverage)
   - ADD: missing labels from SchedulerWeeklyBoard
   - ADD: pagination / header / empty states / drag hints
   - FIX: eliminate ALL English leakage in scheduler board
   - RESULT: 100% zh-CN coverage for Scheduler MVP

   2026-03-27 (workspace view i18n expansion)
   - ADD: workflow / insights / tooltips / toast / audit / errors keys
   - ADD: workspace messages / notify keys for SchedulerWorkspaceView
   - KEEP: existing lang pack structure unchanged

   2026-03-27 (workspace shell add-on)
   - ADD: shell header labels and descriptions
   - ADD: reload / back / calendar / master data labels
   - ADD: workspace shell load / tenant resolution errors
   - KEEP: existing keys unchanged
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "排班助手",
  weeklySchedule: "每周排班",
  coverage: "覆盖率",
  confidence: "置信度",
  rerun: "重新运行",
  autoAssign: "自动分配",
  publish: "发布",
  confirmNotify: "确认并通知",
  noShift: "无班次",
  board: "看板",
  shifts: "班次",
  workers: "员工",
  fairness: "公平性",
  conflicts: "冲突",
  insights: "洞察",

  /* ===== SHELL / HEADER ===== */
  calendar: "排班日历",
  masterDataLabel: "主数据",
  backToWorkspace: "返回工作区",
  masterDataDescription: "当前租户的排班主数据：",
  workspaceDescription: "当前租户的每周排班工作区：",
  reloadData: "重新加载数据",

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "生成",
    fix: "调整",
    publish: "发布",
    confirm: "确认",
  },

  /* ===== BOARD ===== */
  boardUI: {
    shift: "班次",
    outlet: "门店",
    worker: "员工",
    workers: "员工",

    assign: "分配",
    assigned: "已分配",
    unassigned: "未分配",

    openShift: "待分配班次",
    openShifts: "待分配班次",

    off: "休息",
    noShift: "无班次",

    dragHint: "拖拽以移动或交换（同一天）",
    dropHere: "拖到这里分配",
    sameDayOnly: "仅限同一天",
    differentDay: "不同日期",

    drawerTitle: "分配待分配班次",
    drawerSubtitle: "请选择最合适的员工，并继续处理下一个班次。",
    nextShift: "下一个班次",

    focusedDay: "当前聚焦日",

    empty: {
      noWorkers: "没有符合当前搜索条件的员工",
      noShifts: "暂无可分配班次",
      noMatch: "没有匹配的班次",
      noWorkersFilter: "没有员工符合当前筛选条件",
      tryAdjust: "请尝试调整搜索或筛选条件",
    },

    status: {
      allCovered: "已全部覆盖",
      needAttention: "需要关注",
      noUrgentIssues: "暂无紧急问题",
    },

    today: "今天",
    focused: "聚焦",
  },

  /* ===== NAV ===== */
  navigation: {
    previousWeek: "上一周",
    nextWeek: "下一周",
    thisWeek: "本周",
    today: "今天",
  },

  /* ===== HEADER / META ===== */
  header: {
    worker: "员工",
    assignedSlots: "已分配班次",
    openShifts: "待分配班次",
    page: "页",
    of: "共",
  },

  /* ===== FILTER ===== */
  filters: {
    searchWorker: "搜索员工姓名或编号",
    searchShift: "搜索门店 / 班次",
  },

  /* ===== PAGINATION ===== */
  pagination: {
    previous: "上一页",
    next: "下一页",
    showing: "显示",
  },

  /* ===== ACTION LABELS ===== */
  actions: {
    assignOpenShift: "分配班次",
    rerun: "重新运行",
  },

  /* ===== STATUS ===== */
  status: {
    ready: "就绪",
    unavailable: "不可用",
    assigning: "分配中...",
    publishing: "发布中...",
    sending: "发送中...",
    rerunning: "重新运行中...",
    loadingPreview: "加载预览中...",
  },

  /* ===== WORKSPACE (CONFIG PANEL) ===== */
  workspace: {
    config: "配置",
    week: "周",
    cutoff: "截止",
    remaining: "剩余未分配",

    dateRange: "日期范围",
    dateRangeDescription: "选择排班周范围",
    range: "范围",
    rangeHelper: "按周选择（周一至周日）",
    displayOnlyMode: "仅展示模式",

    tenant: "租户",
    locked: "已锁定",

    filters: "筛选",
    filterDescription: "筛选排班看板与待分配班次",

    workerType: "员工类型",
    zone: "区域",
    outlet: "门店",
    status: "状态",
    all: "全部",

    rules: "规则",
    rulesDescription: "排班约束规则",

    enforceTrainedOutlet: "仅允许已培训门店",
    enforceTrainedOutletHelper: "仅允许已培训员工分配到该门店",

    enforceBannedOutlet: "禁止门店限制",
    enforceBannedOutletHelper: "避免分配到被禁止的门店",

    enforceHalalRule: "清真规则",
    enforceHalalRuleHelper: "遵守清真门店相关规则",

    enforceStudentCap: "学生上限",
    enforceStudentCapHelper: "限制学生员工的分配数量",

    weights: "权重",
    weightsDescription: "调节排班评分优先级",

    fairnessHelper: "平衡员工工作分配",
    distance: "距离",
    distanceHelper: "考虑员工与门店距离",
    discipline: "纪律",
    disciplineHelper: "优先纪律评分更高员工",

    actions: "操作",
    actionsDescription: "执行排班操作",

    loadDemo: "加载示例数据",
    generateSlots: "生成班次",

    aiModelEstimate: "AI 模型估算",
    unassigned: "未分配",

    messages: {
      highRisk: "高风险未分配班次",
      remaining: "仍有待分配班次",
      ready: "排班状态良好，可发布",
    },

    notify: {
      description: "您即将通知员工最新已发布的排班。",
      ready: "可通知（按员工）",
      skipped: "已跳过（按员工）",
      sent: "已发送",
      failed: "失败",
      warning: "只有在您确认后，通知才会真正发送。",
      none: "没有可发送对象",
      noPhone: "无电话号码",
      reason: "原因",
      missingTenantOrDate: "缺少租户或日期范围",
      previewFailed: "预览失败",
    },

    datePicker: {
      selectWeek: "选择周次",
      selectedRange: "已选范围",
      quickSelect: "快速选择",
      clickDateToSelectWeek: "点击任意日期以选择周一至周日",
      openWeeklyDatePicker: "打开每周日期选择器",
      weeklySelectionHelper: "按周选择（周一至周日）",

      thisWeek: "本周",
      thisWeekHelper: "当前周一至周日",

      nextWeek: "下周",
      nextWeekHelper: "即将到来的周一至周日",

      previousWeek: "上周",
      previousWeekHelper: "上一完整周",

      thisMonth: "本月",
      thisMonthHelper: "当前整月",

      lastMonth: "上月",
      lastMonthHelper: "上一个月范围",
      selectedWeek: "已选周",
    },

    admin: {
      title: "排班管理",
      description: "查看主数据并生成排班",
      workspaceTitle: "排班工作区",
      workspaceDescription: "规划、查看和调整排班",
      backToAdmin: "返回管理页",

      loading: "加载中...",
      generating: "生成中...",
      generateSchedule: "生成排班",

      scheduleStatus: "排班状态",

      masterData: "主数据",
      schedulesTable: "排班表",

      viewMasterData: "查看主数据",
      viewSchedulesTable: "查看排班表",

      searchMasterData: "搜索主数据",
      searchWorkersOutlet: "搜索员工 / 门店",

      pending: "待确认",
      confirmed: "已确认",
      declined: "已拒绝",
      allResponse: "全部回应",

      addWorker: "新增员工",
      editSelected: "编辑选中",
      delete: "删除",

      save: "保存",
      cancel: "取消",

      active: "启用",
      inactive: "停用",

      fullTime: "全职",
      partTime: "兼职",

      na: "-",

      workerLabel: "员工标签",
      workerLabelAutoGenerated: "自动生成",
      workerNo: "员工编号",
      workerName: "员工姓名",

      employer: "雇主",
      permitType: "准证类型",
      paymentType: "支付类型",
      preferredLocation: "偏好地点",

      phone: "电话",
      remark: "备注",

      selectEmployer: "选择雇主",
      selectPermitType: "选择准证类型",
      selectPaymentType: "选择支付类型",
      selectPreferredLocation: "选择偏好地点",

      workerNameRequired: "请输入员工姓名",
      workerTypeRequired: "请选择员工类型",

      workerNoExists: "员工编号已存在: {code}",

      deleteWorkerConfirm: "确认删除 {name}？",
      failedToDeleteWorker: "删除员工失败",
      failedToSaveWorker: "保存员工失败",

      failedToLoadMasterData: "加载主数据失败",
      failedToLoadResults: "加载排班结果失败",
      failedToGenerateSchedule: "生成排班失败",

      noMasterDataMatch: "没有匹配的主数据",
      noAssignmentsMatch: "没有匹配的排班记录",

      defaultRangeHelper: "默认范围为当前周（周一至周日）",

      outlets: "门店",
      requirements: "需求",
      availability: "可用性",

      schedules: "排班",

      restaurant: "门店",
      response: "响应",

      resend: "重新发送",
      change: "调整",

      yes: "是",
      no: "否",

      date: "日期",
      name: "名称",
      id: "ID",
      priority: "优先级",
      headcount: "人数",
      skill: "技能",
      available: "可用",
      preferredShift: "偏好班次",
      availabilityRecords: "条记录",

      zone: "区域",
      type: "类型",
    },
  },

  /* ===== DATE RANGE PICKER ===== */
  datePicker: {
    selectWeek: "选择周次",
    selectedRange: "已选范围",
    quickSelect: "快速选择",
    clickDateToSelectWeek: "点击任意日期以选择周一至周日",
    openWeeklyDatePicker: "打开每周日期选择器",
    weeklySelectionHelper: "按周选择（周一至周日）",

    thisWeek: "本周",
    thisWeekHelper: "当前周一至周日",

    nextWeek: "下周",
    nextWeekHelper: "即将到来的周一至周日",

    previousWeek: "上周",
    previousWeekHelper: "上一完整周",

    thisMonth: "本月",
    thisMonthHelper: "当前整月",

    lastMonth: "上月",
    lastMonthHelper: "上一个月范围",
  },

  /* ===== ADMIN ===== */
  admin: {
    title: "排班管理",
    description: "查看主数据并生成排班",
    workspaceTitle: "排班工作区",
    workspaceDescription: "规划、查看和调整排班",
    backToAdmin: "返回管理页",

    loading: "加载中...",
    generating: "生成中...",
    generateSchedule: "生成排班",

    scheduleStatus: "排班状态",

    masterData: "主数据",
    schedulesTable: "排班表",

    viewMasterData: "查看主数据",
    viewSchedulesTable: "查看排班表",

    searchMasterData: "搜索主数据",
    searchWorkersOutlet: "搜索员工 / 门店",

    pending: "待确认",
    confirmed: "已确认",
    declined: "已拒绝",
    allResponse: "全部回应",

    addWorker: "新增员工",
    editSelected: "编辑选中",
    delete: "删除",

    save: "保存",
    cancel: "取消",

    active: "启用",
    inactive: "停用",

    fullTime: "全职",
    partTime: "兼职",

    na: "-",

    workerLabel: "员工标签",
    workerLabelAutoGenerated: "自动生成",
    workerNo: "员工编号",
    workerName: "员工姓名",

    employer: "雇主",
    permitType: "准证类型",
    paymentType: "支付类型",
    preferredLocation: "偏好地点",

    phone: "电话",
    remark: "备注",

    selectEmployer: "选择雇主",
    selectPermitType: "选择准证类型",
    selectPaymentType: "选择支付类型",
    selectPreferredLocation: "选择偏好地点",

    workerNameRequired: "请输入员工姓名",
    workerTypeRequired: "请选择员工类型",

    workerNoExists: "员工编号已存在: {code}",

    deleteWorkerConfirm: "确认删除 {name}？",
    failedToDeleteWorker: "删除员工失败",
    failedToSaveWorker: "保存员工失败",

    failedToLoadMasterData: "加载主数据失败",
    failedToLoadResults: "加载排班结果失败",
    failedToGenerateSchedule: "生成排班失败",

    noMasterDataMatch: "没有匹配的主数据",
    noAssignmentsMatch: "没有匹配的排班记录",

    defaultRangeHelper: "默认范围为当前周（周一至周日）",

    outlets: "门店",
    requirements: "需求",
    availability: "可用性",

    schedules: "排班",

    restaurant: "门店",
    response: "响应",

    resend: "重新发送",
    change: "调整",

    yes: "是",
    no: "否",

    date: "日期",
    name: "名称",
    id: "ID",
    priority: "优先级",
    headcount: "人数",
    skill: "技能",
    available: "可用",
    preferredShift: "偏好班次",
    availabilityRecords: "条记录",

    zone: "区域",
    type: "类型",
  },

  /* ===== TOOLTIPS ===== */
  tooltips: {
    jumpToNextUnassigned: "跳转到下一个未分配班次",
    noOtherUnassignedSlot: "没有其他未分配班次",
    movedToNextOpenShift: "已跳转到下一个待分配班次",
    jumpedToCriticalIssue: "已跳转到关键问题",
    focusMode: "专注模式",
    exitFocusMode: "退出专注模式",
    expandConfigPanel: "展开配置面板",
    collapseConfigPanel: "收起配置面板",
    expandOpenShiftsPanel: "展开待分配班次面板",
    collapseOpenShiftsPanel: "收起待分配班次面板",
    openScheduleConfig: "打开排班配置",
    openShiftsPanel: "打开待分配班次面板",
    noScheduleChangesToPublish: "没有可发布的排班变更",
    publishBeforeNotificationConfirmation: "请先发布排班，再确认通知",
    noWorkersEligibleToNotify: "没有符合通知条件的员工",
    reviewAndConfirmWorkerNotifications: "查看并确认员工通知",
    jumpToFirstCriticalIssue: "跳转到第一个关键问题",
  },

  /* ===== TOAST ===== */
  toast: {
    autoAssignCompleted: "自动分配完成",
    publishedSuccessfully: "发布成功",
    prePublishCheck: "发布前检查",
    whatsAppDispatchCompleted: "WhatsApp 发送完成",
    assignedRecommendedWorker: "已分配推荐员工",
    manualOverrideApplied: "已应用人工覆盖",
    highRiskOverride: "高风险覆盖",
    movedToNextOpenShift: "已跳转到下一个待分配班次",
    jumpedToCriticalIssue: "已跳转到关键问题",
  },

  /* ===== AUDIT ===== */
  audit: {
    scheduleUpdated: "排班已更新",
    manualAssignmentUpdated: "人工分配已更新",
    manualUnassignmentUpdated: "人工取消分配已更新",
    boardMoveSwapUpdated: "看板移动/交换已更新",
    sourceSlot: "来源班次",
    targetWorker: "目标员工",
    day: "日期",
    autoAssign: "自动分配",
    prePublishCheck: "发布前检查",
    publishBlocked: "发布已阻止",
    publishSchedule: "发布排班",
    whatsAppDispatch: "WhatsApp 发送",
    manualAssign: "人工分配",
    manualUnassign: "人工取消分配",
  },

  /* ===== ERRORS ===== */
  errors: {
    tenantRequiredForAutoAssign: "自动分配需要租户 ID",
    autoAssignFailed: "自动分配失败",
    cannotPublishSchedule: "无法发布排班",
    tenantRequiredForPublish: "发布需要租户 ID",
    publishFailed: "发布失败",
    tenantDateRequiredForWhatsApp: "WhatsApp 发送需要租户 ID 和日期范围",
    whatsAppSendFailed: "WhatsApp 发送失败",
    whatsAppDispatchFailed: "WhatsApp 派发失败",
    loadMasterFailed: "加载排班主数据失败。",
    loadScheduleFailed: "加载排班运行状态失败。",
    loadWorkspaceFailed: "加载排班工作区失败。",
    tenantResolutionFailed: "无法从当前域名或 URL 解析租户。",
  },

  /* ===== DAYS ===== */
  days: {
    mon: "周一",
    tue: "周二",
    wed: "周三",
    thu: "周四",
    fri: "周五",
    sat: "周六",
    sun: "周日",
  },

  /* ===== COMMON (SCHEDULER-SCOPED) ===== */
  common: {
    hours: "小时",
    hourShort: "时",
  },

  /* ===== ADMIN SUMMARY ===== */
  adminSummary: {
    pagination: {
      showing: "显示",
      of: "/",
      page: "页",
    },
    actions: {
      prev: "上一页",
      next: "下一页",
    },
    common: {
      yes: "是",
      no: "否",
    },
    sections: {
      workers: "员工",
      outlets: "门店",
      requirements: "合约需求",
      availability: "可上班情况",
    },
    workers: {
      id: "编号",
      name: "姓名",
      type: "类型",
      zone: "区域",
      maxHours: "最高工时",
    },
    outlets: {
      id: "编号",
      name: "名称",
      zone: "区域",
      halal: "清真",
    },
    requirements: {
      outlet: "门店",
      dow: "星期",
      shift: "班次",
      start: "开始",
      end: "结束",
      headcount: "人数",
    },
    availability: {
      workerId: "员工编号",
      date: "日期",
      available: "可上班",
      preferredShift: "偏好班次",
    },
    empty: {
      workers: "暂无员工记录。",
      outlets: "暂无门店记录。",
      requirements: "暂无合约需求记录。",
      availability: "暂无可上班记录。",
    },
  },

  /* ===== MASTER DATA ===== */
  masterData: {
    workers: {
      title: "员工",
      subtitle: "用于 MVP 外壳验证的只读员工主数据。",
      addWorker: "+ 新增员工",
      empty: "未找到员工。",
      columns: {
        workerName: "员工姓名",
        workerId: "员工编号",
        employmentType: "雇佣类型",
        status: "状态",
      },
      status: {
        active: "启用",
        inactive: "停用",
      },
    },
  },
  /* ===== MINI (WECHAT / DOUBAO UI) ===== */
  mini: {
    title: "排班日历",
    subtitle: "微信小程序体验",

    back: "返回",
    toggleLanguage: "切换语言",

    tools: "工具",
    close: "关闭",
    closeToolsSheet: "关闭工具面板",

    toolsTitle: "工具",
    toolsSubtitle: "快捷操作与工作区入口",

    chooseWeek: "选择排班周",
    chooseWeekDescription: "切换当前排班周与日期范围",

    filters: "筛选条件",
    filtersDescription: "查看员工、门店与排班筛选",

    masterData: "主数据",
    masterDataDescription: "进入主数据工作区",

    insights: "排班洞察",
    insightsDescription: "查看覆盖率、风险与建议",

    scheduleConfig: "配置",
    scheduleConfigDescription: "查看当前排班规则与配置",

    refresh: "刷新",
    refreshDescription: "重新加载当前工作区视图",
  },
  /* ===== MINI DETAIL (WECHAT / DOUBAO UI) ===== */
  miniDetail: {
    title: "班次详情",
    subtitle: "查看推荐、置信度与后续操作",

    close: "关闭",
    closeSheet: "关闭详情面板",

    emptyTitle: "未选择详情",
    emptyDescription: "请选择班次或卡片以查看详情",

    shiftDetail: "班次详情",
    outlet: "门店",
    recommendedWorker: "推荐员工",

    aiRecommendation: "AI 推荐",
    confidence: "置信度",
    remarks: "备注",

    keyInsights: "关键信息",
    constraints: "约束条件",

    assign: "分配",
    swap: "调换",
    override: "人工覆盖",

    noRecommendation: "暂无推荐",
    noRecommendationReason: "暂无推荐说明",
    noInsights: "暂无洞察",
    noConstraints: "未发现约束条件",
    notAvailable: "暂无",
  },
  week: {
    this: "本周",
    next: "下周",
    last: "上周",
  },
/* ===== DEMO ===== */
    demo: {
    /* ===== 默认（无故事） ===== */
    default: {
      badge: "演示",
      title: "每周排班总览",
      subtitle: "查看并管理每周人力分配，获得完整可视化。",

      kpi: {
        primary: {
          label: "覆盖率",
          value: "平衡",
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

      /* 🔥 新增：用于 workspace */
      microcopy: "",
      cards: {
        coverage: {
          label: "覆盖率",
          hint: "已分配 vs 总班次",
        },
        openShift: {
          label: "待填班次",
          hint: "未分配数量",
        },
        attention: {
          label: "需关注",
          hint: "紧急或风险班次",
        },
        confidence: {
          label: "置信度",
          hint: "AI 估算",
        },
      },
    },

    /* ===== 覆盖率故事 ===== */
    coverage: {
      badge: "覆盖率场景",
      title: "平衡的每周人力覆盖",
      subtitle: "展示排班如何帮助管理者快速识别人力缺口与过载情况。",

      kpi: {
        primary: {
          label: "覆盖健康度",
          value: "平衡",
        },
        secondary: {
          label: "排班可视性",
          value: "整周",
        },
        highlight: {
          label: "重点",
          value: "每周分配清晰",
        },
      },

      /* 🔥 新增 */
      microcopy: "一目了然掌握整周覆盖情况",
      cards: {
        coverage: {
          label: "覆盖健康度",
          hint: "人力是否均衡",
        },
        openShift: {
          label: "覆盖缺口",
          hint: "未填补班次",
        },
        attention: {
          label: "风险",
          hint: "过载或不足",
        },
        confidence: {
          label: "稳定性",
          hint: "排班可靠度",
        },
      },
    },

    /* ===== 调度故事 ===== */
    dispatch: {
      badge: "调度场景",
      title: "更快的当日班次响应",
      subtitle: "通过开放班次与快速分配，提高运营响应效率。",

      kpi: {
        primary: {
          label: "响应速度",
          value: "< 10 分钟",
        },
        secondary: {
          label: "开放班次可见性",
          value: "实时",
        },
        highlight: {
          label: "重点",
          value: "快速调度",
        },
      },

      /* 🔥 新增 */
      microcopy: "专注实时调度与快速填补",
      cards: {
        coverage: {
          label: "响应速度",
          hint: "分配耗时",
        },
        openShift: {
          label: "当前缺口",
          hint: "即时未填班次",
        },
        attention: {
          label: "紧急",
          hint: "需要立即处理",
        },
        confidence: {
          label: "调度信心",
          hint: "实时准备度",
        },
      },
    },

    /* ===== 履约故事 ===== */
    fulfillment: {
      badge: "履约场景",
      title: "更高的班次履约信心",
      subtitle: "通过结构化覆盖与可视化，提高整体履约稳定性。",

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
          value: "确保完成",
        },
      },

      /* 🔥 新增 */
      microcopy: "确保所有班次顺利完成",
      cards: {
        coverage: {
          label: "完成率",
          hint: "已完成比例",
        },
        openShift: {
          label: "未完成",
          hint: "剩余班次",
        },
        attention: {
          label: "缺口",
          hint: "需补位",
        },
        confidence: {
          label: "履约信心",
          hint: "完成概率",
        },
      },
    },
  },
  quickAdd: {
    title: "快速新增",
    subtitle: "快速建立班次、休息或纪律事件",
    workerSummaryMode: "快速新增模式",

    modeLabel: "类型",
    modeShift: "班次",
    modeOff: "休息",
    modeDisciplineIssue: "纪律事件",

    outletLabel: "门店",
    outletRequiredSuffix: "*",
    outletSearchPlaceholder: "按门店名称或编码搜索",
    outletNotRequired: "纪律事件无需选择门店",
    outletDisabledPlaceholder: "无需门店",
    outletSelected: "已选择",

    startLabel: "开始时间",
    endLabel: "结束时间",

    durationLabel: "快捷时长",
    durationHint: "点击自动填写结束时间",
    duration3: "+3小时",
    duration5: "+5小时",
    duration7: "+7小时",
    duration75: "+7.5小时",
    duration8: "+8小时",
    duration9: "+9小时",
    duration11: "+11小时",
    duration12: "+12小时",

    remarksLabel: "备注",
    remarksPlaceholder: "可选备注",

    footerHint: "快速新增后会立即更新排班板",
    cancelButton: "取消",
    saveButton: "保存",
    savingButton: "保存中...",

    validationRequiredSummary: "请填写必填字段。",
    validationStartRequired: "开始时间为必填项。",
    validationEndRequired: "结束时间为必填项。",
    validationEndAfterStart: "结束时间必须晚于开始时间。",
    validationOutletRequiredForShift: "班次必须选择门店。",
    validationSaveFailed: "暂时无法保存，请稍后再试。",

    quickBadge: "快速",
    recentLabel: "最近",
    recentLoading: "正在加载最近记录...",
    bestMatches: "最佳匹配",
    enterBadge: "回车",
    aiBadge: "智能"
  },
  copiedBadge: "已复制",
  recentUsage: "已使用 {count} 次",

  deleteSlotConfirm: "确认软删除此班次？",
  deleteSlotSuccess: "班次已删除",
  deleteSlotFailed: "删除班次失败。",
  deleteAction: "删除",
  deletingAction: "删除中...",

  copyPrevWeekFailed: "复制上周失败。",
  copyAllNoWorkers: "没有可复制的员工。",
  copyAllFailed: "批量复制失败。",

  addShift: "+ 班次",

  quickAddSpecialOff: "休息",
  quickAddSpecialDisciplineIssue: "纪律事件",
  copyWorkerSkippedCount: "跳过",
  copyWorkerSuccess: "已复制",
  copyWorkerSkipped: "全部跳过",
  copyWorkerNothing: "无可复制",

  copyAllSuccess: "已复制上周",
  copyAllSkipped: "全部跳过",
  copyAllNothing: "无可复制",
  copyAllPartial: "部分复制",

  copyProgressLabel: "正在复用上周排班",
  undoProgressLabel: "正在撤销变更",
  undoSuccess: "已撤销上次复制",
  undoPartial: "部分撤销",
  undoFailed: "撤销失败",
  copyPrevWeek: "复制上周",
  copyPrevWeekLoading: "复制中...",
  copyPrevWeekAll: "复制上周（全部员工）",
  copyPrevWeekAllLoading: "复制中...",
  copyPrevWeekAllProgress: "正在复制上周... {current} / {total} 员工",
  copyPrevWeekAllSuccess: "已复制上周 • {copied} 个班次 • 跳过 {skipped}",
  undoCopy: "撤销",
  undoCopyLoading: "撤销中...",

  sendWhatsapp: "发送 WhatsApp"
};

export default scheduler;