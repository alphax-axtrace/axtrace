const workforceInsight = {
  title: "Wawasan Tenaga Kerja",
  subtitle: "Pandangan prestasi operasi tenaga kerja",

  weekLabel: "Minggu {{date}}",
  dataSource: "Berdasarkan snapshot jadual",
  loading: "Memuatkan wawasan tenaga kerja...",

  banner: {
    expand: "Kembangkan",
    hide: "Sembunyikan",
  },

  filters: {
    worker: "Pekerja",
    allWorkers: "Semua Pekerja",
    searchWorker: "Cari pekerja",

    outlet: "Outlet",
    allOutlets: "Semua Outlet",
    searchOutlet: "Cari outlet",

    selected: "Dipilih",
    available: "Tersedia",

    employmentAll: "Semua Jenis Pekerjaan",
    fullTime: "Sepenuh Masa",
    partTime: "Separuh Masa",

    active: "Aktif",
    inactive: "Tidak Aktif",
    statusAll: "Semua Status",

    sortScoreHigh: "Skor Tertinggi",
    sortScoreLow: "Skor Terendah",
    sortNameAsc: "Nama A–Z",
    sortNameDesc: "Nama Z–A",

    disciplineActive: "Penapis disiplin aktif",
    attentionActive: "Penapis perhatian aktif",
    watchActive: "Penapis pemerhatian aktif",
  },
  kpi: {
    workers: "Pekerja",
    hours: "Jam",
    shifts: "Syif",
    avgHours: "Purata Jam / Syif",
    discipline: "Disiplin",
    attention: "Perlu Tindakan",
    watch: "Pantau",

    workersHint: "Jumlah pekerja aktif dalam minggu dipilih",
    hoursHint: "Jumlah jam produktif direkodkan",
    shiftsHint: "Jumlah syif yang ditugaskan",
    avgHoursHint: "Purata jam bagi setiap syif",
    disciplineHint: "Insiden berkaitan disiplin",
    attentionHint: "Pekerja di bawah ambang stabil",
    watchHint: "Pekerja yang memerlukan pemantauan lanjut",
  },

  rankingTitle: "Kedudukan Pekerja",

  table: {
    worker: "Pekerja",
    hours: "Jam",
    shifts: "Syif",
    discipline: "Disiplin",
    score: "Skor",
  },

  drawer: {
    traceTitle: "Jejak Syif",
    productivity: "Produktiviti",
    utilization: "Penggunaan",
    stability: "Kestabilan",
    disciplinePenalty: "Penalti Disiplin",
    status: "Status",

    workerDetail: "Butiran Pekerja",
    totalHours: "Jumlah Jam",
    totalShifts: "Jumlah Syif",
    finalScore: "Skor Akhir",

    scoreBreakdownTitle: "Pecahan Skor",
    scoreBreakdownSubtitle:
      "Skor ini dibina berdasarkan sumbangan, penggunaan, kestabilan dan kesan disiplin.",

    productivityHint:
      "Mengukur sumbangan berdasarkan jam kerja dan syif produktif.",
    utilizationHint:
      "Menunjukkan sejauh mana pekerja digunakan dalam minggu dipilih.",
    stabilityHint:
      "Memberi ganjaran kepada penjadualan yang lebih stabil merentasi lokasi.",
    disciplinePenaltyHint: "Menolak skor apabila terdapat insiden disiplin.",

    disciplineAlertTitle: "Insiden disiplin dikesan",
    disciplineAlertSubtitle:
      "Ini memberi kesan kepada skor operasi dan kebolehpercayaan pekerja.",
    disciplineAlertHint:
      "Disyorkan untuk menyemak corak kehadiran dan membuat susulan jika berulang.",
    statusReasonDiscipline: "Didorong oleh insiden disiplin",

    howScoringWorksTitle: "Cara pengiraan skor",
    formulaTitle: "Formula",
    howScoringWorksProductivity: "Jam produktif menyumbang sehingga 50 mata.",
    howScoringWorksUtilization:
      "Setiap syif produktif menyumbang 2 mata, maksimum 25.",
    howScoringWorksStability:
      "Kestabilan bermula pada 15 dan berkurang jika pekerja merentasi lebih banyak lokasi.",
    howScoringWorksDiscipline: "Setiap insiden disiplin menolak 5 mata.",

    statusStable: "Stabil",
    statusWatch: "Pantau",
    statusAttention: "Perlu Tindakan",

    traceCount: "{{count}} syif",
    traceCountSuffix: "syif",
    impact: "Kesan",
  },

  insights: {
    summary: "{{shifts}} syif ditugaskan kepada {{workers}} pekerja aktif.",

    sections: {
      topPerformer: "Pekerja Terbaik",
      statusMix: "Komposisi Status",
      discipline: "Disiplin",
      shiftLoad: "Beban Syif",
      recommendation: "Cadangan",
    },

    topPerformerDesc:
      "{{name}} mendahului dengan skor {{score}} dan {{hours}} jam bekerja.",

    statusMixDesc:
      "{{stable}} stabil, {{watch}} pantau, {{attention}} perlu tindakan.",

    disciplineDesc: "Tiada insiden disiplin direkodkan dalam minggu semasa.",

    disciplineDescWithCount:
      "{{count}} insiden disiplin direkodkan dalam minggu semasa.",

    shiftLoadDesc:
      "{{count}} syif dengan purata {{avg}} jam dan jumlah {{total}} jam.",

    noTopPerformer: "Tiada data pekerja terbaik tersedia.",

    recommendationAttention:
      "Semak {{count}} pekerja dalam status perlu tindakan terlebih dahulu.",

    recommendationHighLoad:
      "{{count}} pekerja membawa beban tinggi. Pertimbangkan pengagihan semula.",

    recommendationUnderUtilized:
      "{{count}} pekerja kelihatan kurang digunakan. Pertimbangkan pengagihan semula.",

    recommendationHealthy:
      "Agihan tenaga kerja kelihatan sihat secara keseluruhan.",
  },
};

export default workforceInsight;
