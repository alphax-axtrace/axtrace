const controlTowerValidationQueue = {
  validationQueue: {
    title: "验证队列",
    subtitle: "查看需要人工确认的验证案例。",

    queue: {
      empty: "未找到验证案例。",
      loading: "正在加载验证案例...",
      error: "无法加载验证案例。",
      allCases: "全部案例",
      caseCount: "{count} 个案例",
    },

    stats: {
      all: "全部",
      open: "未处理",
      inReview: "审核中",
      resolved: "已解决",
      closed: "已关闭",
      critical: "严重",
      high: "高",
      medium: "中",
      low: "低",
    },

    domain: {
      quality: "质量",
      performance: "性能",
      availability: "可用性",
    },

    status: {
      open: "打开",
      inReview: "审核中",
      resolved: "已解决",
      closed: "已关闭",
    },

    severity: {
      low: "低",
      medium: "中",
      high: "高",
      critical: "严重",
    },
    issueType: {
      MISSING_STANDARD_UPH: "缺少标准UPH",
      ERP_MAPPING_REVIEW_REQUIRED: "需要审核ERP映射",
      LOW_MAPPING_CONFIDENCE: "映射置信度低",
      QUALITY_REASON_REQUIRED: "需要填写质量原因",
    },
    type: {
      control: "控制塔",
      system: "系统",
      finance: "财务",
      ops: "运营",
    },

    fields: {
      status: "状态",
      domain: "领域",
      severity: "严重程度",
      plant: "工厂",
      issueType: "问题类型",
      component: "组件",
      validationNotes: "验证备注",
      assignedTo: "负责人",
      createdAt: "创建时间",
      mo: "制造工单",
      product: "产品",
      workCenter: "工作中心",
      process: "工序",
      output: "产出数量",
      runtime: "运行时间",
      uph: "UPH",
      selectedCase: "已选案例",
    },

    actions: {
      refresh: "刷新",
      loadMore: "加载更多",
      clearFilters: "清除筛选",
      generatePerformanceCases: "生成绩效验证案例",
      generating: "生成中...",
    },

    performance: {
      inlineFix: "性能修正",
      enterUph: "输入UPH",
      previewPerformance: "性能预览",
      applyScope: "应用范围",
      scopeGroup: "产品 + 工序 + 工作中心",
      scopeMo: "仅此生产订单（PO）",
      affectedCases: "受影响案例",
      apply: "确认并替换",
      resolutionGroup: "已为产品 / 工序 / 工作中心组合确认标准UPH。",
      resolutionMo: "已为此生产订单（PO）确认标准UPH。",
    },
  },
};

export default controlTowerValidationQueue;
