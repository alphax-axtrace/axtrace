/* ======================================================================
   src/i18n/dictionaries/ms-MY/workforceInsight.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-16
   - INIT: workforce insight labels (1-1 with en)

   2026-04-16 (drawer + KPI completion)
   - ADD: KPI hint labels
   - ADD: missing drawer formulaTitle
   - ADD: missing drawer traceCountSuffix
   - KEEP: 1-1 structure with en
   ====================================================================== */

const workforceInsight = {
  title: "Wawasan Tenaga Kerja",
  subtitle: "Pandangan operasi prestasi pekerja",

  weekLabel: "Minggu {{date}}",
  dataSource: "Berdasarkan snapshot jadual",

  kpi: {
    workers: "Pekerja",
    hours: "Jam",
    shifts: "Syif",
    avgHours: "Purata Jam / Syif",
    discipline: "Disiplin",

    workersHint: "Jumlah pekerja aktif dalam minggu dipilih",
    hoursHint: "Jumlah jam produktif direkodkan",
    shiftsHint: "Jumlah syif yang ditugaskan",
    avgHoursHint: "Purata jam bagi setiap syif",
    disciplineHint: "Insiden berkaitan disiplin",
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
      "Skor ini dibina daripada sumbangan, penggunaan, kestabilan, dan kesan disiplin.",

    productivityHint:
      "Mengukur sumbangan kerja berdasarkan jam produktif dan syif produktif.",
    utilizationHint:
      "Menunjukkan sejauh mana pekerja digunakan dalam minggu yang dipilih.",
    stabilityHint:
      "Memberi ganjaran kepada jadual yang lebih stabil merentas lebih sedikit outlet.",
    disciplinePenaltyHint:
      "Menolak skor apabila terdapat insiden berkaitan disiplin.",
    disciplineAlertTitle: "Insiden disiplin dikesan",
    disciplineAlertSubtitle: "Ini memberi kesan kepada skor operasi dan kebolehpercayaan pekerja.",
    disciplineAlertHint: "Disyorkan untuk menyemak corak kehadiran dan membuat susulan jika berulang.",
    statusReasonDiscipline: "Didorong oleh insiden disiplin",
    howScoringWorksTitle: "Cara skor dikira",
    formulaTitle: "Formula",
    howScoringWorksProductivity:
      "Jam produktif menyumbang sehingga 50 mata.",
    howScoringWorksUtilization:
      "Setiap syif produktif menyumbang 2 mata, dihadkan kepada 25.",
    howScoringWorksStability:
      "Kestabilan bermula pada 15 dan berkurang apabila pekerja diagihkan ke lebih banyak outlet.",
    howScoringWorksDiscipline:
      "Setiap isu disiplin menolak 5 mata.",

    statusStable: "Stabil",
    statusWatch: "Perlu Pantau",
    statusAttention: "Perlu Tindakan",

    traceCount: "{{count}} syif",
    traceCountSuffix: "syif",
  },
  insights: {
    summary: "{{shifts}} syif telah dijadualkan merentasi {{workers}} pekerja aktif.",

    sections: {
      topPerformer: "Prestasi Terbaik",
      statusMix: "Campuran Status",
      discipline: "Disiplin",
      shiftLoad: "Beban Syif",
      recommendation: "Cadangan",
    },

    topPerformerDesc:
      "{{name}} mendahului dengan skor {{score}} dan {{hours}}j jam bekerja.",

    statusMixDesc:
      "{{stable}} stabil, {{watch}} perhatian, {{attention}} amaran.",

    disciplineDesc:
      "Tiada insiden disiplin direkodkan pada minggu semasa.",

    shiftLoadDesc:
      "{{count}} syif telah dijadualkan dengan purata {{avg}}j setiap syif dan jumlah {{total}}j direkodkan.",

    recommendationAttention:
      "Semak {{count}} pekerja dalam status amaran terlebih dahulu.",
  }
};

export default workforceInsight;