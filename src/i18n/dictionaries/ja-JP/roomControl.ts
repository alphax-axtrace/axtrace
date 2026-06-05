const roomControl = {
  title: "ルーム管理",
  tagline: "客室運用、予約、対応状況をリアルタイム管理",
  bullets: [
    "予約と到着状況を確認",
    "客室利用状況を可視化",
    "優先対応をすぐに実行",
    "柔軟な請求モデルに対応",
  ],

  kpis: {
    todayBookings: {
      label: "本日の予約",
      note: "昨日比 +1",
      noteUp1: "昨日比 +1",
      noteUp2: "昨日比 +2",
    },
    roomsInUse: {
      label: "使用中の部屋",
      note: "稼働率 75%",
      note75: "稼働率 75%",
      note83: "稼働率 83%",
    },
    pendingCheckins: {
      label: "チェックイン待ち",
      note: "到着対応中",
      noteArrivingSoon: "まもなく2件到着",
      noteArrivingNow: "1件到着中",
      noteCheckedIn: "1件チェックイン完了",
      noteAllProcessed: "すべての到着処理が完了",
    },
    unpaidBookings: {
      label: "未払い予約",
      note: "未処理請求",
      note1Overdue: "1件期限超過",
      note2Overdue: "2件期限超過",
    },
  },

  rooms: {
    a: "ルームA",
    b: "ルームB",
    c: "ルームC",

    notes: {
      roomAInUse75: "使用中 · 75%",
      roomAInUse82: "使用中 · 82%",
      roomAExtended15: "延長 · +15分",
      roomAAwaitingPayment: "支払待ち",
      roomANextBooking20: "次の予約まで20分",

      roomBCheckedInStarted: "チェックイン済 · 利用開始",
      roomBInUsePaymentPending: "使用中 · 支払待ち",
      roomBArrivingIn10: "10分後に到着",
      roomBArrivingIn4: "4分後に到着",
      roomBGuestArrivingNow: "ゲスト到着中",

      roomCHeldForWalkIn: "当日受付用に確保",
      roomCReadyAfterTurnover: "清掃後利用可能",
      roomCReadyForBooking: "予約可能",
    },
  },

  floorPlan: {
    title: "フロアマップ",
    subtitle: "客室の空き状況と使用状況",
    signal: "シグナル",
    empty: "客室レイアウトがありません。",
    availableAction: "タップして割当 / 予約",
    inUseSuffix: "使用中",
    toArrivalSuffix: "到着まで",
    lateByPrefix: "遅延",
    paymentPending: "支払待ち",
    extended: "延長",
    hoverBookedBy: "予約者",
    hoverGuest: "ゲスト",
    hoverSource: "経路",
    hoverTime: "時間",
    hoverPayment: "支払",
    hoverNote: "備考",
    hoverAvailableTitle: "空室",
    hoverAvailableSubtitle: "予約可能",
    paymentPaid: "支払済",
    paymentPendingLabel: "未払い",
    live: "ライブ",
  },

  legend: {
    available: "空室",
    reserved: "予約済",
    occupied: "使用中",
  },

  activity: {
    checkinPending: {
      title: "チェックイン待ち",
      detail: "ルームB · ゲスト未到着",
    },
    paymentReceived: {
      title: "支払受領",
      detail: "会議室B · $120",
    },

    phase0: {
      item1: {
        title: "チェックイン待ち",
        detail: "ルームB · ゲスト未到着",
      },
      item2: {
        title: "10分後に到着",
        detail: "John Tan · ルームB",
      },
      item3: {
        title: "支払受領",
        detail: "会議室B · $120",
      },
      item4: {
        title: "新規予約",
        detail: "John Tan（Webサイト）",
      },
      item5: {
        title: "請求期限超過",
        detail: "予約 #1023 · ルームA",
      },
    },

    phase1: {
      item1: {
        title: "まもなく到着",
        detail: "John Tan · ルームBまで4分",
      },
      item2: {
        title: "フロント通知済",
        detail: "ルームBのチェックイン準備",
      },
      item3: {
        title: "当日受付枠を確保",
        detail: "ルームC · 15分後に期限切れ",
      },
      item4: {
        title: "支払受領",
        detail: "会議室B · $120",
      },
      item5: {
        title: "請求期限超過",
        detail: "予約 #1023 · ルームA",
      },
    },

    phase2: {
      item1: {
        title: "チェックイン完了",
        detail: "John Tan · ルームB 使用中",
      },
      item2: {
        title: "利用開始",
        detail: "ルームB · 60分予約",
      },
      item3: {
        title: "新規予約",
        detail: "ルームA 延長承認",
      },
      item4: {
        title: "当日受付枠期限切れ",
        detail: "ルームCを在庫に戻しました",
      },
      item5: {
        title: "請求期限超過",
        detail: "予約 #1023 · ルームA",
      },
    },

    phase3: {
      item1: {
        title: "支払フォローが必要",
        detail: "ルームB · 請求未払い",
      },
      item2: {
        title: "利用延長",
        detail: "ルームA · 15分追加",
      },
      item3: {
        title: "チェックイン完了",
        detail: "John Tan · ルームB 使用中",
      },
      item4: {
        title: "優先請求リマインダー",
        detail: "予約 #1041 · 期限到来",
      },
      item5: {
        title: "ルームC 利用可能",
        detail: "清掃完了",
      },
    },
  },

  liveActivity: {
    title: "ライブ履歴",
    subtitle: "最新の客室運用と予約イベント",
    live: "ライブ",
    latest: "最新",
    moreSingle: "件の履歴をさらに表示",
    morePlural: "件の履歴をさらに表示",
    drawerTitle: "すべての履歴",
    drawerSubtitle: "客室運用タイムライン",
    closeDrawerAriaLabel: "履歴パネルを閉じる",
    closeButtonAriaLabel: "閉じる",
  },

  priority: {
    title: "優先対応",
    subtitle: "現在の客室シグナルに基づく推奨対応",
    live: "ライブ",
    nextCritical: "次の重要対応:",
    noCritical: "現在、重要対応はありません",
    high: "高",
    medium: "中",
    low: "低",
  },

  actions: {
    completeCheckin: "チェックイン完了",
    verifyPayment: "支払確認",

    phase0: {
      item1: {
        title: "チェックイン完了（ルームB）",
        note: "ゲストがまもなく到着",
      },
      item2: {
        title: "支払確認",
        note: "請求が未払いです",
      },
    },

    phase1: {
      item1: {
        title: "フロント引継ぎ準備",
        note: "ルームB到着まで4分",
      },
      item2: {
        title: "未使用枠を解除",
        note: "ルームCの一時確保がまもなく期限切れ",
      },
    },

    phase2: {
      item1: {
        title: "予約延長を確認",
        note: "ルームAで15分延長依頼",
      },
      item2: {
        title: "利用請求書を発行",
        note: "ルームBがチェックイン完了",
      },
    },

    phase3: {
      item1: {
        title: "支払回収（ルームB）",
        note: "利用中セッションの請求が期限超過",
      },
      item2: {
        title: "次の到着準備",
        note: "ルームAがまもなく清掃切替",
      },
    },
  },

  invoice: {
    title: "請求モード",
    selectMode: "モード選択",
    longTerm: "長期レンタル",
    longTermNote: "月次請求 · 固定テナント",
    shortTerm: "短期予約",
    shortTermNote: "セッション単位 · 都度予約",
  },

  demo: {
    todayRooms:
      "本日の客室運用: 使用中24室、到着6件、出発3件、清掃中2件、保留中のメンテナンス1件。",
    attention:
      "要対応の部屋: 1203号室は特別清掃待ち、1508号室はメンテナンスチケットあり、908号室はチェックアウト遅延。",
    arrivals:
      "本日の到着予定: チェックイン6件。うち早着2件、優先準備が必要なVIPゲスト1件。",
    invoice:
      "請求インサイト: 長期滞在は安定した定期収益を生み、短期滞在は高回転と運用負荷を生みます。",
    default:
      "ルーム管理デモの準備ができています。客室運用、到着、要対応、清掃、メンテナンス、請求インサイトについて質問できます。",
  },
};

export default roomControl;