const masterData = {
  title: "主数据",
  tabs: {
    workers: "员工",
    outlets: "门店",
    requirements: "需求",
  },
  outlets: {
    title: "门店主数据",
    recordsLoaded: "已加载 {{count}} 条 LOCATION 记录",
    addOutlet: "+ 新增门店",
    searchPlaceholder: "搜索门店名称或ID...",
  },
  requirements: {
    title: "需求配置",
    recordsLoaded: "已加载 {{count}} 条需求记录",
  },
  badges: {
    masterData: "主数据",
    requiresReview: "需要审核",
  },
  workers: {
    title: "员工",
    subtitle: "用于 MVP 外壳验证的只读员工主数据。",
    addWorker: "+ 新增员工",
    empty: "未找到员工。",
    fixedOutlet: "固定",
    floater: "机动",
    fourDay: "4 天",
    fiveDay: "5 天",
    sixDay: "6 天",
    columns: {
      workerName: "员工姓名",
      workerId: "员工ID",
      employmentType: "雇佣类型",
      assignmentMode: "分配方式",
      workingPackage: "工作套餐",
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
      endDate: "结束日期",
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
      activeWorkers: "启用员工",
      requireReview: "名员工在排班前需要审核。",
      filterRisk: "筛选风险员工 →",
    },
    kpis: {
      active: "启用",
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
    searchPlaceholder:
      "按员工姓名、ID、电话、地点或技能搜索...",
    indexed: "名员工已索引",
    filters: {
      title: "筛选",
      subtitle: "优化员工记录以便更快审核。",
      apply: "应用",

      collapse: "收起筛选",
      expand: "展开筛选",
      employment: "雇佣",
      status: "状态",
      reliability: "可靠性",
      preferredLocation: "偏好地点",

      allTypes: "所有类型",
      fullTime: "全职",
      partTime: "兼职",

      allStatuses: "全部状态",
      allSignals: "全部信号",
      allLocations: "全部地点",
      all: "全部"
    },

    quickFilters: {
      title: "快捷筛选",
      activeOnly: "仅启用",
      inactiveOnly: "仅停用",
      riskOnly: "仅风险",
    },
    reliability: {
      good: "可靠",
      warning: "关注",
      risk: "风险",
    },
    records: {
      title: "员工记录",
      subtitle:
        "查看员工记录、资格状态和治理信号。",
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
      requiredNameAndId: "员工姓名和员工ID为必填项。",
      createAvailabilityLinkFailed: "创建可排班时间链接失败。",
      availabilityLinkMissing: "找不到可排班时间链接。",
      sendAvailabilityRequestFailed: "发送可排班时间请求失败。",
      phoneMissing: "未填写电话号码",
    },
    drawer: {
      profile: "员工档案",
      profileSubtitle:
        "用于人力治理的结构化员工详情视图。",
      scheduling: "排班",
      eligible: "可参与排班",
      excluded: "已排除排班",
      governance: "治理",
      skillsRecorded: "已记录技能",
      profileOverview: "档案概览",
      profileOverviewSubtitle:
        "员工核心身份信息与管理者参考字段。",
      employmentMatching: "雇佣与匹配",
      employmentMatchingSubtitle:
        "用于排位、管理审核和员工匹配的属性。",
      workerId: "员工ID",
      employment: "雇佣",
      permitType: "准证类型",
      preferredLanguage: "首选语言",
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
      reliabilityScore: "可靠性评分",
      reliabilityDisciplineSubtitle:
        "用于人力管控和审核的治理摘要。",
      complaints: "投诉",
      noResponse: "未回复",
      attendance: "出勤",
      notes: "备注",
      notesSubtitle:
        "用于人力处理的管理备注和上下文说明。",
      noRemarks: "暂无管理备注。",
      timeline: "活动时间线",
      timelineSubtitle:
        "便于管理者快速查看的近期员工治理信号。",
      editWorker: "编辑员工",
      disabling: "停用中...",
      disable: "停用",
      availability: "可用性",
      availabilitySubtitle: "员工最新提交的可用性。",
      loadingAvailability: "正在加载可用性...",
      noAvailabilitySubmitted: "尚未提交可用性。",
    },
    form: {
      fixedAssignments: {
        title: "固定分配",
        subtitle:
          "为此员工设置固定门店、班次和工作日。",

        empty: "尚未添加固定分配。",

        add: "添加分配",
        remove: "移除分配",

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
          title: "固定分配班次",
          subtitle:
            "为全职员工配置周期性固定门店班次。",
        },
        basic: {
          title: "基本信息",
          subtitle: "员工核心身份信息与管理控制。",
        },
        employment: {
          title: "雇佣信息",
          subtitle:
            "雇佣身份、准证、雇主与沟通字段。",
        },
        matching: {
          title: "匹配信息",
          subtitle:
            "门店偏好、技能与员工匹配属性。",
        },
        preferences: {
          title: "偏好设置",
          subtitle: "门店偏好、技能及员工匹配属性。",
        },
        compensation: {
          title: "薪资信息",
          subtitle: "用于薪资管理的员工薪资资料。",
        },
        notes: {
          title: "备注",
          subtitle:
            "仅供管理层使用的上下文、运营备注或特殊说明。",
        },
      },

      fields: {
        workerName: "员工姓名",
        workerId: "员工ID",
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
        preferredLanguage: "首选语言",
        assignmentMode: "分配模式",
        address: "地址 / 区域",
        referral: "推荐来源",
        payType: "薪资类型",
        hourly: "时薪",
        monthly: "月薪",
        daily: "日薪",
        hourlyRate: "时薪",
        dailySalary: "日薪",
        monthlySalary: "月薪",
        workingPackage: "工作套餐",
        annualLeaveEntitlementDays: "年假",
        medicalLeaveEntitlementDays: "病假",
        salaryEffectiveDate: "薪资生效日期",
      },

      hints: {
        lockedInEditMode: "编辑模式下锁定",
        adminOnly: "仅在管理流程中可见",
        skillsImproveMatching: "用于提升排班匹配质量",
        firstTagPrimary: "第一个标签将作为主要项",
        autoGenerated: "自动生成",
      },

      placeholders: {
        workerName: "输入员工姓名",
        workerId: "输入员工编号",
        permitType: "选择准证类型",
        employer: "选择雇主",
        paymentType: "选择付款类型",
        school: "选择学校",
        phone: "+65 91234567",
        remarks: "添加主管备注或员工备注",
        typeLocation: "输入地点并按 Enter",
        addAnotherLocation: "添加其他地点",
        typeSkill: "输入技能并按 Enter",
        addAnotherSkill: "添加其他技能",
        selectLanguage: "选择语言",
        selectGender: "选择性别",
        selectPayType: "选择薪资类型",
        address: "选择地址",
        referral: "例如：ABC",
        hourlyRate: "例如：7.50",
        dailySalary: "例如：100",
        monthlySalary: "例如：2800",
        workingPackage: "例如：6天制",
        annualLeaveEntitlementDays: "例如：7",
        medicalLeaveEntitlementDays: "例如：14",
      },

      actions: {
        createWorker: "创建员工",
        saveChanges: "保存更改",
        addShift: "新增班次",
        removeShift: "移除班次",
        viewProfile: "查看",
        copyAvailabilityLink: "复制可排班链接",
        requestAvailability: "发送可排班请求",
        enable: "启用",
      },

      footer: {
        createHint: "在分配班次前先创建清晰的员工档案。",
        editHint: "更改将更新员工主数据档案。",
      },

      language: {
        english: "英文",
        chinese: "中文",
        malay: "马来文",
        tamil: "泰米尔文",
      },

      gender: {
        male: "男",
        female: "女",
      },

      primary: "主要",
      add: "添加",
      addMore: "继续添加...",
      preferredLocationsHelp:
        "第一个标签将作为主要偏好地点，以兼容后端处理。",
      skillsHelp:
        "技能可提升员工与班次匹配质量及未来推荐准确度。",
      removeItemAria: "移除 {{item}}",
    },
    profile: {
      actions: {
        backToWorkers: "返回员工列表",
        more: "更多",
      },
      tabs: {
        overview: "概览",
        availability: "可排班时间",
        employment: "雇佣信息",
        assignments: "排班分配",
        payroll: "薪资",
        auditLog: "审计日志",
        documents: "文件",
        notes: "备注",
      },
      sections: {
        latestAvailability: "最近可排班时间（未来7天）",
        fixedAssignment: "固定分配",
        timeline: "时间线（最近活动）",
      },
      fields: {
        workerType: "员工类型",
        assignmentMode: "分配模式",
        workingPackage: "工作套餐",
        phoneNumber: "电话号码",
        primaryOutlet: "主要门店",
        fixedShifts: "固定班次",
      },
      status: {
        goodReliability: "可靠性良好",
        canBeScheduled: "可排班",
        cannotBeScheduled: "不可排班",
        noFixedShifts: "未配置固定班次。",
        noSupervisorNotes: "暂无主管备注。",
        mvpPlaceholder: "MVP 占位内容",
      },
    }
  },
  scheduleGeneration: {
    confirmTitle: "自动生成排班",
    confirmWeek: "周次",
    confirmDescription:
      "根据覆盖需求和固定分配生成草稿排班？",
    successTitle: "排班已生成",
    failedTitle: "排班生成失败",
    failedDescription: "生成排班失败。",
    tenantOrDateMissing: "缺少租户或排班周次。",
    generated: "已生成",
    fixedWorkerAssignments: "固定员工分配",
    miscCrewAssignments: "开放班次分配",
    undo: "撤销",
    undoLoading: "撤销中...",
    undoConfirm: "撤销上一次 Auto Assign 生成的排班？",
    undoSuccess: "自动排班已回滚",
    removed: "已移除",
    undoFailed: "撤销 Auto Assign 失败",
    skipped: "已跳过",
    refreshing: "刷新中",
    waitForRefresh: "排班系统正在刷新，请在看板准备完成后再试。",
  },
};

export default masterData;
