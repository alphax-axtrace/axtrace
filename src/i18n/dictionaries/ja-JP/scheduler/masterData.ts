const masterData = {
  title: "マスタデータ",
  tabs: {
    workers: "従業員",
    outlets: "拠点",
    requirements: "要件",
  },
  outlets: {
    title: "拠点マスター",
    recordsLoaded: "{{count}} 件の LOCATION レコードを読込済み",
    addOutlet: "+ 拠点追加",
    searchPlaceholder: "拠点名またはIDで検索...",
  },
  requirements: {
    title: "要件",
    recordsLoaded: "{{count}} 件の要件レコードを読み込みました",
  },
  badges: {
    masterData: "マスターデータ",
    requiresReview: "要確認",
  },
  workers: {
    title: "従業員",
    subtitle: "MVPシェル検証用の参照専用従業員マスターデータ。",
    addWorker: "+ 従業員追加",
    empty: "従業員が見つかりません。",
    fixedOutlet: "固定",
    floater: "フローター",
    fourDay: "4日勤務",
    fiveDay: "5日勤務",
    sixDay: "6日勤務",
    columns: {
      workerName: "従業員名",
      workerId: "従業員ID",
      employmentType: "雇用区分",
      assignmentMode: "配置",
      workingPackage: "勤務体系",
      status: "状態",
      preferredLocation: "希望拠点",
      reliability: "信頼性",
      skills: "スキル",
      actions: "操作",
      worker: "従業員",
      name: "氏名",
      phoneNumber: "電話番号",
      fixedLocation: "固定拠点",
      joinDate: "入社日",
      endDate: "終了日",
      preferredLanguage: "優先言語",
      gender: "性別",
      type: "区分",
      fixedShifts: "固定シフト",
    },
    status: {
      active: "有効",
      inactive: "無効",
    },
    readiness: {
      title: "従業員準備状況",
      activeWorkers: "有効な従業員",
      requireReview: "名の従業員がスケジュール前に確認を必要とします。",
      filterRisk: "リスク従業員を表示 →",
    },
    kpis: {
      active: "有効",
      inactive: "無効",
      watch: "注意",
      risk: "リスク",
    },
    languages: {
      en: "英語",
      zh: "中国語",
      ms: "マレー語",
    },
    outlets: {
      moreCount: "+{{count}}",
      searchPlaceholder: "拠点を検索...",
      noOutletFound: "拠点が見つかりません",
      primary: "主要",
      noFixedOutlet: "固定拠点なし",
    },
    searchPlaceholder:
      "従業員名、ID、電話番号、拠点、スキルで検索...",
    indexed: "件の従業員をインデックス済み",
    filters: {
      title: "フィルター",
      subtitle: "従業員レコードを絞り込み、確認を効率化します。",
      apply: "適用",

      collapse: "フィルターを閉じる",
      expand: "フィルターを開く",
      employment: "雇用区分",
      status: "状態",
      reliability: "信頼性",
      preferredLocation: "希望拠点",

      allTypes: "すべての区分",
      fullTime: "フルタイム",
      partTime: "パートタイム",

      allStatuses: "すべての状態",
      allSignals: "すべてのシグナル",
      allLocations: "すべての拠点",
      all: "すべて"
    },

    quickFilters: {
      title: "クイックフィルター",
      activeOnly: "有効のみ",
      inactiveOnly: "無効のみ",
      riskOnly: "リスクのみ",
    },
    reliability: {
      good: "信頼可",
      warning: "注意",
      risk: "リスク",
    },
    records: {
      title: "従業員レコード",
      subtitle:
        "従業員レコード、適格性、管理シグナルを確認します。",
    },
    noSkillsRecorded: "登録済みスキルなし",
    emptyStates: {
      noWorkersTitle: "従業員がまだ登録されていません",
      noWorkersDescription:
        "このテナントでは従業員マスターデータがまだ利用できません。最初の従業員を追加して、人員基盤を構築してください。",
      noMatchingTitle: "一致する従業員がありません",
      noMatchingDescription:
        "現在の検索条件とフィルターに一致する従業員がありません。検索条件を広げるか、フィルターを解除してください。",
      clearFilters: "フィルター解除",
    },
    errors: {
      load: "従業員の読み込みに失敗しました。",
      save: "従業員の保存に失敗しました。",
      disable: "従業員の無効化に失敗しました。",
      requiredNameAndId: "従業員名と従業員IDは必須です。",
      createAvailabilityLinkFailed: "勤務可能時間リンクの作成に失敗しました。",
      availabilityLinkMissing: "勤務可能時間リンクが見つかりません。",
      sendAvailabilityRequestFailed: "勤務可能時間リクエストの送信に失敗しました。",
      phoneMissing: "電話番号が未登録です",
    },
    drawer: {
      profile: "従業員プロフィール",
      profileSubtitle:
        "人員管理のための構造化された従業員詳細ビュー。",
      scheduling: "スケジューリング",
      eligible: "スケジュール対象",
      excluded: "スケジュール対象外",
      governance: "管理",
      skillsRecorded: "登録済みスキル",
      profileOverview: "プロフィール概要",
      profileOverviewSubtitle:
        "従業員の基本情報と管理者向け参照項目。",
      employmentMatching: "雇用・マッチング",
      employmentMatchingSubtitle:
        "配置、管理者確認、従業員マッチングに使用される属性。",
      workerId: "従業員ID",
      employment: "雇用区分",
      permitType: "許可種別",
      preferredLanguage: "優先言語",
      employer: "雇用主",
      paymentType: "支払区分",
      school: "学校",
      phone: "電話",
      preferredLocations: "希望拠点",
      joinDate: "入社日",
      endDate: "終了日",
      gender: "性別",
      schedulingStatus: "スケジュール状態",
      reliabilityDiscipline: "信頼性・規律",
      reliabilityScore: "信頼性スコア",
      reliabilityDisciplineSubtitle:
        "人員管理と確認のための管理サマリー。",
      complaints: "苦情",
      noResponse: "未応答",
      attendance: "出勤",
      notes: "備考",
      notesSubtitle:
        "人員対応のための管理者メモと補足情報。",
      noRemarks: "管理者メモは登録されていません。",
      timeline: "活動タイムライン",
      timelineSubtitle:
        "管理者が素早く確認できる最近の従業員管理シグナル。",
      editWorker: "従業員編集",
      disabling: "無効化中...",
      disable: "無効化",
      availability: "可用性",
      availabilitySubtitle: "最新の提出済み勤務可能情報。",
      loadingAvailability: "可用性を読み込み中...",
      noAvailabilitySubmitted: "可用性はまだ提出されていません。",
    },
    form: {
      fixedAssignments: {
        title: "固定配置",
        subtitle:
          "この従業員の固定拠点、シフト、勤務日を設定します。",

        empty: "固定配置はまだ追加されていません。",

        add: "配置を追加",
        remove: "配置を削除",

        fields: {
          outlet: "拠点",
          shift: "シフト",
          day: "曜日",
          manualTime: "手動時間",
        },

        placeholders: {
          outlet: "拠点を選択",
        },
      },
      header: {
        newWorker: "新規従業員",
        workerProfile: "従業員プロフィール",
        createTitle: "従業員プロフィール作成",
        editTitle: "従業員プロフィール編集",
        subtitle:
          "雇用、マッチング、連絡準備状況のための構造化された従業員マスターデータ編集画面。",
      },

      sections: {
        fixedAssignmentShifts: {
          title: "固定配置シフト",
          subtitle: "フルタイム従業員向けの定期固定拠点シフトを設定します。",
        },
        basic: {
          title: "基本情報",
          subtitle: "従業員の基本情報と管理項目。",
        },
        employment: {
          title: "雇用情報",
          subtitle:
            "雇用情報、許可種別、雇用主、連絡項目。",
        },
        matching: {
          title: "マッチング情報",
          subtitle:
            "拠点希望、スキル、従業員マッチング属性。",
        },
        preferences: {
          title: "設定",
          subtitle: "店舗の希望、スキル、および従業員マッチング属性。",
        },

        compensation: {
          title: "給与情報",
          subtitle: "給与マスターデータ用の従業員給与情報。",
        },
        notes: {
          title: "備考",
          subtitle:
            "管理者専用の補足情報、運用メモ、特記事項。",
        },
      },

      fields: {
        workerName: "従業員名",
        workerId: "従業員ID",
        status: "状態",
        employmentType: "雇用区分",
        permitType: "ビザ種類",
        employer: "雇用主",
        paymentType: "支払区分",
        school: "学校",
        phone: "電話",
        joinDate: "入社日",
        endDate: "終了日",
        remarks: "備考",
        skills: "スキル",
        preferredLocations: "希望拠点",
        preferredLanguage: "優先言語",
        assignmentMode: "割り当てモード",
        address: "住所 / エリア",
        referral: "紹介元",
        payType: "給与形態",
        hourly: "時給",
        monthly: "月給",
        daily: "日給",
        hourlyRate: "時給",
        dailySalary: "日給",
        monthlySalary: "月給",
        workingPackage: "勤務パッケージ",
        annualLeaveEntitlementDays: "年次有給休暇",
        medicalLeaveEntitlementDays: "病気休暇",
        salaryEffectiveDate: "給与適用開始日",
      },

      hints: {
        lockedInEditMode: "編集モードではロックされています",
        adminOnly: "管理ワークフローでのみ表示",
        skillsImproveMatching: "スケジュールのマッチング品質に使用",
        firstTagPrimary: "最初のタグが主要項目になります",
        autoGenerated: "自動生成",
      },

      placeholders: {
        workerName: "従業員名を入力",
        workerId: "従業員IDを入力",
        permitType: "ビザ種類を選択",
        employer: "雇用主を選択",
        paymentType: "支払方法を選択",
        school: "学校を選択",
        phone: "+65 91234567",
        remarks: "管理者メモまたは従業員メモを入力",
        typeLocation: "場所を入力して Enter を押してください",
        addAnotherLocation: "別の場所を追加",
        typeSkill: "スキルを入力して Enter を押してください",
        addAnotherSkill: "別のスキルを追加",
        selectLanguage: "言語を選択",
        selectGender: "性別を選択",
        selectPayType: "給与形態を選択",
        address: "住所を選択",
        referral: "例: ABC",
        hourlyRate: "例: 7.50",
        dailySalary: "例: 100",
        monthlySalary: "例: 2800",
        workingPackage: "例: 週6日勤務",
        annualLeaveEntitlementDays: "例: 7",
        medicalLeaveEntitlementDays: "例: 14",
      },

      actions: {
        createWorker: "従業員作成",
        saveChanges: "変更を保存",
        addShift: "シフト追加",
        removeShift: "シフト削除",
        viewProfile: "プロフィール表示",
        copyAvailabilityLink: "勤務可能時間リンクをコピー",
        requestAvailability: "勤務可能時間を依頼",
        enable: "有効化",
      },

      footer: {
        createHint: "シフトを割り当てる前に、整った従業員プロフィールを作成してください。",
        editHint: "変更内容は従業員マスタープロフィールに反映されます。",
      },

      language: {
        english: "英語",
        chinese: "中国語",
        malay: "マレー語",
        tamil: "タミル語",
      },

      gender: {
        male: "男性",
        female: "女性",
      },

      primary: "主要",
      add: "追加",
      addMore: "さらに追加...",
      preferredLocationsHelp:
        "最初のタグは、バックエンド互換性のため主要希望拠点として使用されます。",
      skillsHelp:
        "スキルは従業員とシフトのマッチング品質、および将来の推奨精度を向上させます。",
      removeItemAria: "{{item}} を削除",
    },
    profile: {
      actions: {
        backToWorkers: "従業員一覧へ戻る",
        more: "その他",
      },
      tabs: {
        overview: "概要",
        availability: "勤務可能時間",
        employment: "雇用情報",
        assignments: "割り当て",
        payroll: "給与",
        auditLog: "監査ログ",
        documents: "書類",
        notes: "メモ",
      },
      sections: {
        latestAvailability: "最新の勤務可能時間（今後7日間）",
        fixedAssignment: "固定割り当て",
        timeline: "タイムライン（最新イベント）",
      },
      fields: {
        workerType: "従業員タイプ",
        assignmentMode: "割り当てモード",
        workingPackage: "勤務パッケージ",
        phoneNumber: "電話番号",
        primaryOutlet: "主店舗",
        fixedShifts: "固定シフト",
      },
      status: {
        goodReliability: "信頼性良好",
        canBeScheduled: "勤務割り当て可能",
        cannotBeScheduled: "勤務割り当て不可",
        noFixedShifts: "固定シフトは設定されていません。",
        noSupervisorNotes: "管理者メモはありません。",
        mvpPlaceholder: "MVPプレースホルダー",
      },
    }
  },
  scheduleGeneration: {
    confirmTitle: "スケジュール自動生成",
    confirmWeek: "週",
    confirmDescription:
      "カバレッジ要件と固定割り当てを使用してドラフトスケジュールを生成しますか？",
    successTitle: "スケジュールを生成しました",
    failedTitle: "スケジュール生成失敗",
    failedDescription: "スケジュールの生成に失敗しました。",
    tenantOrDateMissing: "テナントまたは対象週が指定されていません。",
    generated: "生成済み",
    fixedWorkerAssignments: "固定スタッフ割り当て",
    miscCrewAssignments: "Misc Crew 割り当て",
    undo: "元に戻す",
    undoLoading: "元に戻しています...",
    undoConfirm: "最後に Auto Assign で生成したスケジュールを元に戻しますか？",
    undoSuccess: "自動割り当てを元に戻しました",
    removed: "削除済み",
    undoFailed: "Auto Assign の取り消しに失敗しました",
    skipped: "スキップ",
    refreshing: "更新中",
    waitForRefresh: "スケジューラーを更新中です。ボードの準備が完了してからもう一度お試しください。",
  },
};

export default masterData;
