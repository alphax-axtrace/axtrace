/* ======================================================================
   src/i18n/dictionaries/zh-CN/scheduler.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-09 (FULL EN 1-1 COVERAGE)
   - ADD: full 1-1 mapping from en scheduler.ts
   - FIX: all missing zh-CN keys from i18n check
   - KEEP: exact structure parity with en
   - RESULT: 100% EN ↔ ZH parity target
   ====================================================================== */

const scheduler = {
  /* ===== LEGACY ===== */
  title: "排班",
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

  /* ===== COMMON ===== */
common: {
  hours: "小时",
  hourShort: "时",
  tenant: "租户",
  edit: "编辑",
  disable: "停用",
  previous: "上一页",
  next: "下一页",
  moreActions: "更多操作",
  close: "关闭",
  cancel: "取消",
  saving: "保存中...",
    enable: "启用",
    enabling: "启用中...",
},

  /* ===== DEMO ===== */
  demo: {
    default: {
      badge: "演示",
      title: "每周排班概览",
      subtitle: "全面查看并管理每周人力排班情况。",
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
      microcopy: "",
      cards: {
        coverage: {
          label: "覆盖率",
          hint: "已分配 vs 总班次",
        },
        openShift: {
          label: "空缺班次",
          hint: "剩余未分配",
        },
        attention: {
          label: "需关注",
          hint: "紧急或高风险缺口",
        },
        confidence: {
          label: "置信度",
          hint: "AI 估计",
        },
      },
    },

    coverage: {
      badge: "覆盖故事",
      title: "平衡的每周人力覆盖",
      subtitle: "展示排班器如何让管理者更清晰地查看周覆盖情况，更容易识别缺口与过载。",
      kpi: {
        primary: {
          label: "覆盖健康度",
          value: "平衡",
        },
        secondary: {
          label: "管理者可视性",
          value: "整周",
        },
        highlight: {
          label: "重点",
          value: "每周分配清晰度",
        },
      },
      microcopy: "一眼看懂每周覆盖情况",
      cards: {
        coverage: {
          label: "覆盖健康度",
          hint: "人力平衡",
        },
        openShift: {
          label: "空缺",
          hint: "覆盖缺口",
        },
        attention: {
          label: "风险",
          hint: "不足 / 过量分配",
        },
        confidence: {
          label: "稳定性",
          hint: "计划置信度",
        },
      },
    },

    dispatch: {
      badge: "调度",
      title: "更快响应当日班次",
      subtitle: "展示空缺班次、快速重分配和操作员可视性如何减少协调延迟。",
      kpi: {
        primary: {
          label: "响应速度",
          value: "< 10 分钟",
        },
        secondary: {
          label: "空缺班次可视性",
          value: "实时",
        },
        highlight: {
          label: "重点",
          value: "快速重分配",
        },
      },
      microcopy: "聚焦实时班次补位",
      cards: {
        coverage: {
          label: "响应速度",
          hint: "分配用时",
        },
        openShift: {
          label: "当前空缺",
          hint: "即时缺口",
        },
        attention: {
          label: "紧急",
          hint: "需要处理",
        },
        confidence: {
          label: "调度置信度",
          hint: "实时就绪度",
        },
      },
    },

    fulfillment: {
      badge: "履约",
      title: "更强的班次履约信心",
      subtitle: "展示管理者可视性和结构化员工覆盖如何提升整周填补率信心。",
      kpi: {
        primary: {
          label: "填补信心",
          value: "高",
        },
        secondary: {
          label: "覆盖一致性",
          value: "稳定",
        },
        highlight: {
          label: "重点",
          value: "完成保障",
        },
      },
      microcopy: "确保所有班次都能完成",
      cards: {
        coverage: {
          label: "填补率",
          hint: "分配完整度",
        },
        openShift: {
          label: "未填补",
          hint: "剩余空位",
        },
        attention: {
          label: "缺口",
          hint: "需要履约",
        },
        confidence: {
          label: "履约置信度",
          hint: "完成可能性",
        },
      },
    },
  },

  /* ===== WORKFLOW ===== */
  workflow: {
    generate: "生成",
    fix: "调整",
    publish: "发布",
    confirm: "确认",
  },

  /* ===== BOARD ===== */
  boardUI: {
    addShift: "增班",
    moveHere: "移此",
    showingWorkersTotal: "已显示 {{shown}} / {{total}} 名员工",
    shift: "班次",
    outlet: "门店",
    worker: "员工",
    workers: "员工",

    assign: "分配",
    assigned: "已分配",
    unassigned: "未分配",

    openShift: "空缺班次",
    openShifts: "空缺班次",

    off: "休息",
    noShift: "无班次",

    dragHint: "拖动以移动或交换（仅限同一天）",
    dropHere: "拖放到此处分配",
    sameDayOnly: "仅限同一天",
    differentDay: "不同日期",

    drawerTitle: "分配空缺班次",
    drawerSubtitle: "选择最合适的员工并继续处理下一个班次。",
    nextShift: "下一个班次",

    focusedDay: "聚焦日期",

    empty: {
      noWorkers: "当前搜索下无匹配员工",
      noShifts: "无空缺班次",
      noMatch: "无匹配班次",
      noWorkersFilter: "当前筛选下无匹配员工",
      tryAdjust: "请尝试调整搜索或筛选条件",
      noFixedShifts: "暂无固定班次",
    },

    status: {
      allCovered: "全部已覆盖",
      needAttention: "需要关注",
      noUrgentIssues: "无紧急问题",
    },

    today: "今天",
    focused: "已聚焦",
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
    openShifts: "空缺班次",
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
    loadingMore: "加载中...",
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

  /* ===== WORKSPACE ===== */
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
    filterDescription: "筛选看板和空缺班次",

    workerType: "员工类型",
    zone: "区域",
    outlet: "门店",
    status: "状态",
    all: "全部",

    rules: "规则",
    rulesDescription: "排班约束",

    enforceTrainedOutlet: "仅限已培训门店",
    enforceTrainedOutletHelper: "仅分配给已培训员工",

    enforceBannedOutlet: "禁配门店规则",
    enforceBannedOutletHelper: "避免分配到禁配门店",

    enforceHalalRule: "清真规则",
    enforceHalalRuleHelper: "遵循清真约束",

    enforceStudentCap: "学生上限",
    enforceStudentCapHelper: "限制学生分配",

    weights: "权重",
    weightsDescription: "调整评分优先级",

    fairnessHelper: "平衡工作量",
    distance: "距离",
    distanceHelper: "考虑员工距离",
    discipline: "纪律",
    disciplineHelper: "优先考虑纪律得分",

    actions: "操作",
    actionsDescription: "执行排班操作",

    loadDemo: "加载演示数据",
    generateSlots: "生成班次",

    aiModelEstimate: "AI 估计",
    unassigned: "未分配",

    messages: {
      highRisk: "高风险未分配班次",
      remaining: "仍有班次未分配",
      ready: "排班已准备好发布",
    },

    notify: {
      description: "你即将通知员工。",
      ready: "就绪（员工）",
      skipped: "已跳过（员工）",
      sent: "已发送",
      failed: "失败",
      warning: "仅在确认后才会发送通知。",
      none: "无收件人",
      noPhone: "无电话号码",
      reason: "原因",
      missingTenantOrDate: "缺少租户或日期",
      previewFailed: "预览失败",
    },

    datePicker: {
      selectWeek: "选择周",
      selectedRange: "已选范围",
      quickSelect: "快速选择",
      clickDateToSelectWeek: "点击任意日期以选择周一至周日",
      openWeeklyDatePicker: "打开按周选择器",
      weeklySelectionHelper: "按周选择",

      thisWeek: "本周",
      thisWeekHelper: "当前周一至周日",

      nextWeek: "下周",
      nextWeekHelper: "即将到来的周一至周日",

      previousWeek: "上周",
      previousWeekHelper: "上一完整周",

      thisMonth: "本月",
      thisMonthHelper: "当前月份",

      lastMonth: "上月",
      lastMonthHelper: "上一个月",
      selectedWeek: "已选周",
    },

    admin: {
      title: "排班管理",
      description: "查看主数据并生成排班",
      workspaceTitle: "排班工作区",
      workspaceDescription: "规划、查看并调整排班",
      backToAdmin: "返回管理",

      loading: "加载中...",
      generating: "生成中...",
      generateSchedule: "生成排班",

      scheduleStatus: "排班状态",

      masterData: "主数据",
      schedulesTable: "排班表",

      viewMasterData: "查看主数据",
      viewSchedulesTable: "查看排班",

      searchMasterData: "搜索主数据",
      searchWorkersOutlet: "搜索员工 / 门店",

      pending: "待处理",
      confirmed: "已确认",
      declined: "已拒绝",
      allResponse: "全部回复",

      addWorker: "新增员工",
      editSelected: "编辑所选",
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

      workerNameRequired: "员工姓名必填",
      workerTypeRequired: "员工类型必填",

      workerNoExists: "员工编号已存在：{code}",

      deleteWorkerConfirm: "删除 {name}？",
      failedToDeleteWorker: "删除员工失败",
      failedToSaveWorker: "保存员工失败",

      failedToLoadMasterData: "加载主数据失败",
      failedToLoadResults: "加载排班结果失败",
      failedToGenerateSchedule: "生成排班失败",

      noMasterDataMatch: "无匹配主数据",
      noAssignmentsMatch: "无匹配分配记录",

      defaultRangeHelper: "默认是当前周（周一至周日）",

      outlets: "门店",
      requirements: "需求",
      availability: "可用性",

      schedules: "排班",

      restaurant: "餐厅",
      response: "回复",

      resend: "重发",
      change: "变更",

      yes: "是",
      no: "否",

      date: "日期",
      name: "名称",
      id: "编号",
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
    selectWeek: "选择周",
    selectedRange: "已选范围",
    quickSelect: "快速选择",
    clickDateToSelectWeek: "点击任意日期以选择周一至周日",
    openWeeklyDatePicker: "打开按周选择器",
    weeklySelectionHelper: "按周选择（周一至周日）",

    thisWeek: "本周",
    thisWeekHelper: "当前周一至周日",

    nextWeek: "下周",
    nextWeekHelper: "即将到来的周一至周日",

    previousWeek: "上周",
    previousWeekHelper: "上一完整周",

    thisMonth: "本月",
    thisMonthHelper: "当前月份",

    lastMonth: "上月",
    lastMonthHelper: "上一个月",
  },

  /* ===== ADMIN ===== */
  admin: {
    title: "排班管理",
    description: "查看主数据并生成排班",
    workspaceTitle: "排班工作区",
    workspaceDescription: "规划、查看并调整排班",
    backToAdmin: "返回管理",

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

    pending: "待处理",
    confirmed: "已确认",
    declined: "已拒绝",
    allResponse: "全部回复",

    addWorker: "新增员工",
    editSelected: "编辑所选",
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

    workerNameRequired: "员工姓名必填",
    workerTypeRequired: "员工类型必填",

    workerNoExists: "员工编号已存在：{code}",

    deleteWorkerConfirm: "删除 {name}？",
    failedToDeleteWorker: "删除员工失败",
    failedToSaveWorker: "保存员工失败",

    failedToLoadMasterData: "加载主数据失败",
    failedToLoadResults: "加载排班结果失败",
    failedToGenerateSchedule: "生成排班失败",

    noMasterDataMatch: "无匹配主数据",
    noAssignmentsMatch: "无匹配分配记录",

    defaultRangeHelper: "默认是当前周（周一至周日）",

    outlets: "门店",
    requirements: "需求",
    availability: "可用性",

    schedules: "排班",

    restaurant: "餐厅",
    response: "回复",

    resend: "重发",
    change: "变更",

    yes: "是",
    no: "否",

    date: "日期",
    name: "名称",
    id: "编号",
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
    jumpToNextUnassigned: "跳到下一个未分配项",
    noOtherUnassignedSlot: "没有其他未分配班次",
    movedToNextOpenShift: "已移动到下一个空缺班次",
    jumpedToCriticalIssue: "已跳转到关键问题",
    focusMode: "聚焦模式",
    exitFocusMode: "退出聚焦模式",
    expandConfigPanel: "展开配置面板",
    collapseConfigPanel: "收起配置面板",
    expandOpenShiftsPanel: "展开空缺班次面板",
    collapseOpenShiftsPanel: "收起空缺班次面板",
    openScheduleConfig: "打开排班配置",
    openShiftsPanel: "打开空缺班次面板",
    noScheduleChangesToPublish: "没有可发布的排班变更",
    publishBeforeNotificationConfirmation: "通知前请先发布",
    noWorkersEligibleToNotify: "没有可通知的员工",
    reviewAndConfirmWorkerNotifications: "查看并确认员工通知",
    jumpToFirstCriticalIssue: "跳转到第一个关键问题",
  },

  /* ===== TOAST ===== */
  toast: {
    autoAssignCompleted: "自动分配已完成",
    publishedSuccessfully: "发布成功",
    prePublishCheck: "发布前检查",
    whatsAppDispatchCompleted: "WhatsApp 已发送",
    assignedRecommendedWorker: "已分配推荐员工",
    manualOverrideApplied: "已应用手动覆盖",
    highRiskOverride: "高风险覆盖",
    movedToNextOpenShift: "已移动到下一个空缺班次",
    jumpedToCriticalIssue: "已跳转到关键问题",
  },

  /* ===== AUDIT ===== */
  audit: {
    scheduleUpdated: "排班已更新",
    manualAssignmentUpdated: "手动分配已更新",
    manualUnassignmentUpdated: "手动取消分配已更新",
    boardMoveSwapUpdated: "看板移动/交换已更新",
    sourceSlot: "来源班次",
    targetWorker: "目标员工",
    day: "日期",
    autoAssign: "自动分配",
    prePublishCheck: "发布前检查",
    publishBlocked: "发布被阻止",
    publishSchedule: "发布排班",
    whatsAppDispatch: "WhatsApp 派发",
    manualAssign: "手动分配",
    manualUnassign: "手动取消分配",
  },

  /* ===== ERRORS ===== */
  errors: {
    tenantRequiredForAutoAssign: "自动分配需要租户信息",
    autoAssignFailed: "自动分配失败",
    cannotPublishSchedule: "无法发布排班",
    tenantRequiredForPublish: "发布需要租户信息",
    publishFailed: "发布失败",
    tenantDateRequiredForWhatsApp: "需要租户 + 日期",
    whatsAppSendFailed: "WhatsApp 发送失败",
    whatsAppDispatchFailed: "WhatsApp 派发失败",
    loadMasterFailed: "加载主数据失败",
    loadScheduleFailed: "加载排班失败",
    loadWorkspaceFailed: "加载工作区失败",
    tenantResolutionFailed: "无法解析租户",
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

  /* ===== ADMIN SUMMARY ===== */
  adminSummary: {
    pagination: {
      showing: "显示",
      of: "共",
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
      requirements: "需求",
      availability: "可用性",

      locationSubtitle: "地址、国家、时区与邮区信息。",
      operatingSubtitle: "营业日期、时间及营业时段。",
      requirementSubtitle: "技能、人数及需求备注。",
    },
    workers: {
      id: "编号",
      name: "名称",
      type: "类型",
      zone: "区域",
      maxHours: "最大工时",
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
      available: "可用",
      preferredShift: "偏好班次",
    },
    empty: {
      workers: "没有员工记录。",
      outlets: "没有门店记录。",
      requirements: "没有需求记录。",
      availability: "没有可用性记录。",
    },
  },

  /* ===== MASTER DATA ===== */
  masterData: {
  tabs: {
    workers: "员工",
    outlets: "门店",
    requirements: "需求",
  },
  outlets: {
    title: "门店主数据",
    recordsLoaded: "已加载 {{count}} 条门店记录",
    addOutlet: "+ 新增门店",
    searchPlaceholder: "搜索门店名称或ID...",
  },
    badges: {
      masterData: "主数据",
      requiresReview: "需要审核",
    },
    workers: {
      title: "员工",
      subtitle: "用于 MVP 壳层验证的只读员工主数据。",
      addWorker: "+ 新增员工",
      empty: "未找到员工。",
fixedOutlet: "固定门店",
floater: "流动支援",
fourDay: "4天",
fiveDay: "5天",
sixDay: "6天",
      columns: {
        workerName: "员工姓名",
        workerId: "员工号",
        employmentType: "雇佣类型",
assignmentMode: "分配模式",
workingPackage: "工作制",
        status: "状态",
        preferredLocation: "偏好地点",
        reliability: "可靠性",
        skills: "技能",
        actions: "操作",
        worker: "员工",
        name: "姓名",
        phoneNumber: "电话号码",
        fixedLocation: "固定地点",
        joinDate: "入职日期",
        endDate: "离职日期",
        preferredLanguage: "首选语言",
        gender: "性别",
type: "类型",
fixedShifts: "固定班次",
      },
      status: {
        active: "启用",
        inactive: "停用",
      },
      readiness: {
        title: "员工准备度",
        activeWorkers: "在职员工",
        requireReview: "名员工在排班前需要审核。",
        filterRisk: "筛选风险员工 →",
      },
      kpis: {
        active: "在职",
        inactive: "停用",
        watch: "关注",
        risk: "风险",
      },
languages: {
  en: "英文",
  zh: "中文",
  ms: "马来文",
},
outlets: {
  moreCount: "+{{count}}",
  searchPlaceholder: "搜索门店...",
  noOutletFound: "未找到门店",
  primary: "主要",
  noFixedOutlet: "无固定门店",
},
      searchPlaceholder: "按员工姓名、编号、电话、地点或技能搜索...",
      indexed: "名员工已索引",
      filters: {
        title: "筛选",
        subtitle: "优化员工记录以加快查看",
        apply: "应用筛选",

        collapse: "收起筛选",
        expand: "展开筛选",
        employment: "雇佣类型",
        status: "状态",
        reliability: "可靠性",
        preferredLocation: "偏好地点",

        allTypes: "所有类型",
        fullTime: "全职",
        partTime: "兼职",

        allStatuses: "所有状态",
        allSignals: "所有信号",
        allLocations: "所有地点",
      },

      quickFilters: {
        title: "快捷筛选",
        activeOnly: "仅在职",
        inactiveOnly: "仅非在职",
        riskOnly: "仅风险",
      },
      reliability: {
        good: "可靠",
        warning: "关注",
        risk: "风险",
      },
      records: {
        title: "员工记录",
        subtitle: "查看员工记录、资格状态和治理信号。",
      },
      noSkillsRecorded: "暂无技能记录",
      emptyStates: {
        noWorkersTitle: "还没有员工",
        noWorkersDescription:
          "当前租户还没有员工主数据。请先新增第一位员工以建立人力基础。",
        noMatchingTitle: "没有匹配员工",
        noMatchingDescription:
          "当前搜索和筛选条件下没有匹配员工。请尝试放宽搜索条件或清除筛选。",
        clearFilters: "清除筛选",
      },
      errors: {
        load: "加载员工失败。",
        save: "保存员工失败。",
        disable: "停用员工失败。",
        requiredNameAndId: "员工姓名和员工编号为必填项。",
      },
      drawer: {
        profile: "员工档案",
        profileSubtitle: "用于人力治理的结构化员工详情视图。",
        scheduling: "排班",
        eligible: "可参与排班",
        excluded: "已排除排班",
        governance: "治理",
        skillsRecorded: "技能记录数",
        profileOverview: "档案概览",
        profileOverviewSubtitle: "员工核心身份信息与供管理者参考的字段。",
        employmentMatching: "雇佣与匹配",
        employmentMatchingSubtitle: "用于排位、管理审核和员工匹配的属性。",
        workerId: "员工编号",
        employment: "雇佣类型",
        permitType: "准证类型",
        preferredLanguage: "偏好语言",
        employer: "雇主",
        paymentType: "支付类型",
        school: "学校",
        phone: "电话",
        preferredLocations: "偏好地点",
        joinDate: "入职日期",
        endDate: "结束日期",
        gender: "性别",
        schedulingStatus: "排班状态",
        reliabilityDiscipline: "可靠性与纪律",
        reliabilityDisciplineSubtitle: "用于人力管控和审核的治理摘要。",
        complaints: "投诉",
        noResponse: "未回复",
        attendance: "出勤",
        notes: "备注",
        notesSubtitle: "用于人力处理的管理备注和上下文说明。",
        noRemarks: "暂无管理备注。",
        timeline: "活动时间线",
        timelineSubtitle: "便于管理者快速查看的近期员工治理信号。",
        editWorker: "编辑员工",
        disabling: "停用中...",
        disable: "停用",
availability: "可工作时间",
availabilitySubtitle: "员工最新提交的可工作时间。",
loadingAvailability: "正在加载可工作时间...",
noAvailabilitySubmitted: "尚未提交可工作时间。",
      },

form: {
fixedAssignments: {
  title: "固定分配",
  subtitle:
    "为员工设置固定门店、班次和工作日。",

  empty: "尚未添加固定分配。",

  add: "添加分配",
  remove: "删除分配",

  fields: {
    outlet: "门店",
    shift: "班次",
    day: "日期",
    manualTime: "手动时间",
  },

  placeholders: {
    outlet: "选择门店",
  },
},
  header: {
    newWorker: "新员工",
    workerProfile: "员工档案",
    createTitle: "创建员工档案",
    editTitle: "编辑员工档案",
    subtitle:
      "用于雇佣、匹配与沟通准备度的结构化员工主数据编辑器。",
  },

  sections: {
fixedAssignmentShifts: {
  title: "固定工作班次",
  subtitle: "为全职员工配置固定门店班次。",
},
    basic: {
      title: "基本信息",
      subtitle: "员工核心身份信息与管理控制。",
    },
    employment: {
      title: "雇佣信息",
      subtitle: "雇佣身份、准证、雇主与沟通字段。",
    },
    matching: {
      title: "匹配信息",
      subtitle: "门店偏好、技能与员工匹配属性。",
    },
    preferences: {
      title: "附加偏好",
      subtitle: "用于更好排班上下文的可选员工属性。",
    },
    notes: {
      title: "备注",
      subtitle: "仅供管理层使用的上下文、运营备注或特殊说明。",
    },
  },

  fields: {
    workerName: "员工姓名",
    workerId: "员工编号",
    status: "状态",
    employmentType: "雇佣类型",
    permitType: "准证类型",
    employer: "雇主",
    paymentType: "付款类型",
    school: "学校",
    phone: "电话",
    joinDate: "入职日期",
    endDate: "结束日期",
    remarks: "备注",
    skills: "技能",
    preferredLocations: "偏好地点",
    preferredLanguage: "偏好语言",
    gender: "性别",
  },

  hints: {
    lockedInEditMode: "编辑模式下锁定",
    adminOnly: "仅在管理流程中可见",
    skillsImproveMatching: "用于提升排班匹配质量",
    firstTagPrimary: "第一个标签将作为主要地点",
  },

  placeholders: {
    workerName: "输入员工姓名",
    workerId: "输入员工编号",
    permitType: "选择或新增准证类型",
    employer: "选择或新增雇主",
    paymentType: "选择或新增付款类型",
    school: "选择或新增学校",
    phone: "+65 91234567",
    remarks: "添加管理备注或员工备注",
    typeLocation: "输入地点后按 Enter",
    addAnotherLocation: "添加另一个地点",
    typeSkill: "输入技能后按 Enter",
    addAnotherSkill: "添加另一个技能",
    selectLanguage: "选择语言",
    selectGender: "选择性别",
  },

  actions: {
    createWorker: "创建员工",
    saveChanges: "保存更改",

    addShift: "新增班次",
    removeShift: "删除班次",
  },

  footer: {
    createHint: "在分配班次前先创建清晰的员工档案。",
    editHint: "更改将更新员工主数据档案。",
  },

  language: {
    english: "英语",
    chinese: "中文",
    malay: "马来语",
    tamil: "泰米尔语",
  },

  gender: {
    male: "男",
    female: "女",
  },

  primary: "主要",
  add: "添加",
  addMore: "新增...",
  preferredLocationsHelp:
    "第一个标签将作为主要偏好地点，以兼容后端处理。",
  skillsHelp:
    "技能可提升员工与班次匹配质量及未来推荐准确度。",
  removeItemAria: "移除 {{item}}",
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
    toolsSubtitle: "快捷操作和工作区入口",

    chooseWeek: "选择周",
    chooseWeekDescription: "切换当前排班周和日期范围",

    filters: "筛选",
    filtersDescription: "查看员工、门店和排班筛选条件",

    masterData: "主数据",
    masterDataDescription: "打开主数据工作区",

    insights: "洞察",
    insightsDescription: "查看覆盖率、风险和建议",

    scheduleConfig: "配置",
    scheduleConfigDescription: "查看当前生效的排班规则和设置",

    refresh: "刷新",
    refreshDescription: "重新加载当前工作区视图",
  },

  /* ===== MINI DETAIL (WECHAT / DOUBAO UI) ===== */
  miniDetail: {
    title: "班次详情",
    subtitle: "查看推荐、置信度和后续操作",

    close: "关闭",
    closeSheet: "关闭详情面板",

    emptyTitle: "尚未选择详情",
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
    swap: "交换",
    override: "覆盖",

    noRecommendation: "暂无推荐",
    noRecommendationReason: "暂无推荐原因",
    noInsights: "暂无洞察",
    noConstraints: "未找到约束条件",
    notAvailable: "不适用",
  },

  week: {
    this: "本周",
    next: "下周",
    last: "上周",
  },

  quickAdd: {
    title: "快速新增",
    subtitle: "快速创建班次、休息或纪律问题",
    editTitle: "编辑班次",
    editSubtitle: "快速更新班次、休息或纪律问题",
    workerSummaryMode: "快速新增模式",

    modeLabel: "类型",
    modeShift: "班次",
    modeOff: "休息",
    modeDisciplineIssue: "纪律",

    outletLabel: "门店",
    outletRequiredSuffix: "*",
    outletSearchPlaceholder: "按名称或编号搜索门店",
    outletNotRequired: "纪律问题无需门店",
    outletDisabledPlaceholder: "无需门店",
    outletSelected: "已选择",

    startLabel: "开始时间",
    endLabel: "结束时间",

    durationLabel: "快捷时长",
    durationHint: "点击可自动填充结束时间",
    duration3: "+3小时",
    duration5: "+5小时",
    duration7: "+7小时",
    duration75: "+7.5小时",
    duration8: "+8小时",
    duration9: "+9小时",
    duration11: "+11小时",
    duration12: "+12小时",

    remarksLabel: "备注",
    remarksPlaceholder: "可选说明",

    footerHint: "快速新增会立即更新看板",
    cancelButton: "取消",
    saveButton: "保存",
    savingButton: "保存中...",

    validationRequiredSummary: "请补全必填字段。",
    validationStartRequired: "开始时间必填。",
    validationEndRequired: "结束时间必填。",
    validationEndAfterStart: "结束时间必须晚于开始时间。",
    validationOutletRequiredForShift: "班次必须选择门店。",
    validationSaveFailed: "暂时无法保存，请稍后重试。",

    quickBadge: "快捷",
    recentLabel: "最近",
    recentLoading: "正在加载最近记录...",
    bestMatches: "最佳匹配",
    enterBadge: "回车",
    aiBadge: "AI",
  categoryShift: "班次",
  categoryStandby: "待命",
  categorySchool: "上课",
  categoryOff: "休息",
  categoryDiscipline: "纪律问题",
  },
  quickload: {
exportWhatsapp: "导出 WhatsApp",
exportWhatsappCopied: "已复制",

availabilityExport: {
  fullDay: "全天",
  after: "下午可上班",
  before: "上午可上班",
  off: "休息",
  leave: "请假",
  school: "上课",
  needHelp: "需要协调",
},
employmentAll: "全部员工",
employmentFullTime: "全职",
employmentPartTime: "兼职",
workers: "员工",
outlets: "门店",
copyAvailabilityLink: "复制可上班状态链接",
movingShift: "移动班次",
    title: "快速排班视图",
    month: "月",
    week: "周",
    year: "年",
    groupBy: "分组方式",
    worker: "员工",
    outlet: "门店",
    allWorkers: "全部员工",
    allOutlets: "全部门店",
    off: "休息",
    unassigned: "未分配",
    noData: "暂无数据",
    totalHours: "总工时",
    totalShifts: "班次数",
  boardView: "规划",
  quickLoadView: "运营",
clear: "清除",
selected: "已选择",
searchPlaceholder: "搜索...",
availabilityPrefix: "可上班",
misc: "空缺",
availability: "显示可上班状态",

responseFilter: "回复状态",
responseAll: "全部",
responseResponded: "已回复",
responseNoResponse: "未回复",
  },
  copiedBadge: "已复制",
  recentUsage: "已使用 {count}×",

  deleteSlotConfirm: "软删除这个班次？",
  deleteSlotSuccess: "班次已删除",
  deleteSlotFailed: "删除班次失败。",
  deleteAction: "删除",
  deletingAction: "删除中...",

  copyPrevWeekFailed: "复制上一周失败。",
  copyAllNoWorkers: "没有可复制的员工。",
  copyAllFailed: "批量复制失败。",

  addShift: "+ 班次",

  quickAddSpecialOff: "休息",
  quickAddSpecialDisciplineIssue: "纪律问题",
  copyWorkerSkippedCount: "已跳过",
  copyWorkerSuccess: "已复制",
  copyWorkerSkipped: "全部跳过",
  copyWorkerNothing: "没有可复制内容",

  copyAllSuccess: "已复制上一周",
  copyAllSkipped: "全部跳过",
  copyAllNothing: "没有可复制内容",
  copyAllPartial: "部分复制",

  copyProgressLabel: "复用上周排班中",
  undoProgressLabel: "正在回滚更改",
  undoSuccess: "已回滚上次复制",
  undoPartial: "部分回滚",
  undoFailed: "回滚失败",
  copyPrevWeek: "复制上一周",
  copyPrevWeekLoading: "复制中...",
  copyPrevWeekAll: "复制上一周（全部）",
  copyPrevWeekAllLoading: "复制中...",
  copyPrevWeekAllProgress: "正在复制上一周... {current} / {total} 名员工",
  copyPrevWeekAllSuccess: "已复制上一周 • {copied} 个班次 • {skipped} 个已跳过",

  undoCopy: "撤销",
  undoCopyLoading: "撤销中...",

  sendWhatsapp: "发送 Whatsapp",
mdm: {
  outlets: {
    modal: {
      createTitle: "创建门店",
      editTitle: "编辑门店",
      eyebrow: "门店主数据",
      subtitle:
        "维护 LOCATION 主数据，用于排班、WhatsApp、薪资与控制塔复用。",
      close: "关闭",
      cancel: "取消",
      save: "保存门店",
    },

    sections: {
      basic: "基本信息",
      location: "地址 / 地理信息",
      locationSubtitle: "地址、国家、时区与邮区信息。",
      operating: "营业信息",
      operatingSubtitle: "营业日期、时间及 Excel 行级营业时段。",
      requirement: "需求信息",
      requirementSubtitle: "技能、人数及来源文件的需求备注。",
      alias: "搜索别名",
      requirementSubtitleMatching: "门店偏好、技能及员工匹配属性",
coverage: "覆盖需求",
coverageSubtitle: "营业人力覆盖配置。",
    },
coverage: {
          "add": "新增配置",
          "remove": "移除",
          "startTime": "开始时间",
          "endTime": "结束时间",
          "skill": "技能",
          "gender": "性别要求",
          "requiredWorkers": "岗位需求",
          "days": "营业日期",
          "notConfigured": "尚未配置人力需求。",
          "selectSkill": "选择技能",
},
    fields: {
      outletName: "门店名称",
      outletId: "门店编号",
      status: "状态",
      rawName: "原始名称",
      country: "国家",
      timeZone: "时区",
      postalCode: "邮区代码",
      postalLabel: "邮区名称",
      address: "地址",
      operatingDays: "营业日期",
      startTime: "开始时间",
      endTime: "结束时间",
      operatingSlots: "营业时段",
      requiredWorkers: "需求人数",
      requiredSkill: "主要技能",
      requiredSkills: "技能列表",
      genderRequirement: "性别要求",
      rawRequirementNotes: "原始需求备注",
      searchAliases: "搜索别名",
outlet: "门店",
start: "开始",
end: "结束",
days: "日期",
skill: "技能",
    },

    placeholders: {
      address: "例如：19 Purvis St, Singapore 188598",
      requiredSkill: "例如：DW",
      requiredSkills: "DW, KH, CS",
      operatingDays: "周一至周日",
      genderRequirement: "男女皆可",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM、Chin Chin、门店名称",
      operatingSlots: "周一至周日 | 10:00-22:00 | DW | 男女",
      rawRequirementNotes: "例如：洗碗、收银、男女要求",
      typeSkill: "输入技能并按 Enter",
      addAnotherSkill: "添加另一个技能",
    },

    hints: {
      lockedInEditMode: "编辑模式下不可修改",
      preserveExcelRows: "保留 Excel 行级信息",
      numberOnly: "仅填写数字",
      freeTextFromExcel: "支持 Excel 原始文本输入",
      skillsImproveMatching: "用于提升排班匹配质量",
    },

    footer: {
      createHint: "创建标准门店主数据以供排班复用。",
      editHint: "修改将更新门店主数据。",
    },
      table: {
  outlet: "门店",
  address: "地址",
  operating: "营业信息",
  requirement: "需求",
  status: "状态",
  actions: "操作",
},
help: {
  skills:
    "技能可提升员工与门店的匹配质量，并支持未来推荐准确度",
},
  },

  status: {
    active: "启用",
    inactive: "停用",
  },

  country: {
    sg: "新加坡",
    my: "马来西亚",
    cn: "中国",
  },

  timezone: {
    sg: "亚洲/新加坡",
    my: "亚洲/吉隆坡",
    cn: "亚洲/上海",
  },

  gender: {
    any: "不限",
    male: "男",
    female: "女",
  },

  skills: {
    dw: "洗碗",
    kh: "厨房助手",
    cc: "咖啡店清洁",
    sc: "服务员",
    gw: "洗杯"
  },

},
runtime: {
  liveRuntime: "实时运营",
  title: "运营协调",
  updatedJustNow: "刚刚更新",
  awaiting: "等待回复",
  accepted: "已接受",
  rejected: "已拒绝",
  sent: "已发送",
  offline: "离线",
  noResponse: "未回复",
  noWorkersFound: "未找到员工",
  off: "休息",
  workedThisWeek: "本周工时",
  searchWorker: "搜索员工...",
  unknownOutlet: "未知门店",
  today: "今天",
  selected: "已选",
  clear: "清除",
  filterLabels: {
    outlet: "门店",
    type: "类型",
    workers: "员工",
  },
  filters: {
    pt: "兼职",
    ft: "全职",
    floater: "浮动员工",
    awaiting: "等待回复",
    rejected: "已拒绝",
    all: "全部",
    accepted: "已接受",
  },
  notifyState: {
    sendable: "可发送",
    pending: "等待回复",
    accepted: "已接受",
    unavailable: "不可用",
  },
  tabs: {
    runtime: "运行",
    staffing: "人手",
  },

  workerType:{
    fullTime:"全职",
    partTime:"兼职",
    floater:"机动",
    workPermit:"准证",
    relief:"替班",
  },
},

shiftAction: {
  title: "班次操作",
  subtitle: "查看并管理员工回复",
  waitingForWorkerResponse: "等待员工回复",
  waitingForWorkerResponseHelp: "WhatsApp 通知已发送，正在等待员工回复。",
  workerConfirmed: "员工已确认",
  workerConfirmedHelp: "员工已通过 WhatsApp 确认此分配。",
  readyToNotify: "准备通知",
  readyToNotifyHelp: "分配已设置，可通知员工。",
  retryingWorkerResponse: "正在重试员工回复",
  retryingWorkerResponseHelp: "上一次尝试失败后，正在重新发送 WhatsApp 通知。",
  attempt: "尝试",
  attemptOf: "第 {current} / {total} 次尝试",
  noAttempt: "尚未尝试",
  pending: "待处理",
  confirmed: "已确认",
  ready: "就绪",
  retrying: "重试中",
  unknown: "未知",
  acceptShift: "接受班次",
  acceptShiftHelp: "确认该员工执行此班次",
  rejectShift: "拒绝班次",
  rejectShiftHelp: "员工不可上班",
  resendMessage: "重新发送消息",
  replaceWorker: "替换员工",
  replaceWorkerHelp: "选择另一名符合条件的员工替换当前分配",
  replaceWorkerExpandedHelp: "选择新员工后，将替换当前分配。",
  expand: "展开",
  close: "关闭",
  expanded: "已展开",
  collapsed: "已收起",
  cancelReplace: "取消替换",
  replacingCurrentWorker: "正在替换（当前员工）",
  bestMatch: "最佳匹配",
  recommended: "推荐",
  available: "可上班",
  score: "评分",
  closestMatchToRoleSkills: "最符合岗位与技能要求",
  availableForEntireShift: "整个班次期间均可上班",
  selectAsReplacement: "选择为替代员工",
  alternativeWorkers: "备选员工",
  blockedWorkers: "被阻止员工",
  select: "选择",
  viewAllAlternatives: "查看全部 {count} 名备选员工",
  viewAllBlocked: "查看全部 {count} 名被阻止员工",
  shiftTimeline: "班次时间线",
  planned: "已计划",
  assigned: "已分配",
  whatsappSent: "WhatsApp 已发送",
  waitingForResponse: "等待回复",
  now: "现在",
  accepted: "已接受",
  completed: "已完成",
  currentAssignment: "当前分配",
  currentWorker: "当前员工",
  shiftContext: "班次上下文",
  outlet: "门店",
  role: "岗位",
  date: "日期",
  time: "时间",
  slotId: "班次 ID",
  zone: "区域",
  actionsInfo: "操作信息",
  maxAttempts: "最多尝试次数",
  currentAttempt: "当前尝试次数",
  dispatchState: "派发状态",
  allowedActions: "允许操作",
  assignedBy: "分配人",
  lastUpdated: "最后更新",
  auditTrail: "审计记录",
  viewAll: "查看全部",
  whatsappSentAttempt: "WhatsApp 已发送（第 {attempt} 次尝试）",
  assignedToWorker: "已分配给 {worker}",
  manualSlotCreated: "已创建手动班次",
  bySystem: "由系统",
  bySupervisor: "由主管",
  removeShift: "删除班次",
  removeShiftHelp: "从排班中删除此班次",
  tip: "接受 / 拒绝操作会根据你的操作自动更新班次。",
  searchWorkerPlaceholder: "搜索员工编号、姓名、雇主、准证类型...",
  completedAutoRemark: "班次结束时间后已自动标记为完成",
  needsSupervisorFollowUp: "需要主管跟进",
  needsSupervisorFollowUpHelp: "此班次需要主管审核后才能进行下一步操作。",
  workerRejected: "员工已拒绝",
  workerRejectedHelp: "员工已拒绝此分配，需要主管跟进。",
  alreadyNotified: "已通知",
  alreadyNotifiedHelp: "此分配已通知员工。",
  actionUnavailable: "操作不可用",
  actionUnavailableHelp: "当前操作被派发规则阻止。",
  dispatchUnavailable: "派发不可用",
  dispatchUnavailableHelp: "此分配的派发状态不可用。",
  needsReview: "需要审核",
  rejected: "已拒绝",
  alreadyNotifiedBadge: "已通知",
  blocked: "已阻止",
  notCompleted: "未完成",
  offDisplayOnly: "休息日",
  offDisplayOnlyHelp: "这是休息班次，仅用于展示。",
  offDisplayOnlyBadge: "休息",
  displayOnly: "仅展示",
  displayOnlyBadge: "仅展示",
  displayOnlyShift: "仅展示班次",
  displayOnlyShiftHelp: "此班次不需要员工回复。",
},
};

export default scheduler;