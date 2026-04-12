/* ======================================================================
   src/i18n/dictionaries/ms-MY/welcome.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-12
   - ADD: Bahasa Melayu (ms-MY) 1-to-1 mapping from en/welcome.ts
   - KEEP: exact same keys, no structural changes
   - KEEP: aligned with AxTrace i18n strict parity rule
   ====================================================================== */

const welcome = {
  default: {
    title: "Platform AxTrace",
    tagline: "“Tunjukkan kepada saya apa yang anda ada.”",
    bullets: ["Tanya satu soalan untuk bermula."],
    cta: "Petua: Gunakan prompt pantas di bawah.",
  },

  tracey: {
    title: "Ejen TRACEY",
    tagline: "“Tunjukkan kepada saya apa yang anda ada.”",
    bullets: [
      "Tanya tentang AxTrace: kebolehkesanan, bukti, sumber, harga.",
      "Minta jawapan ringkas + rujukan boleh klik.",
      "Cuba: “Apakah kebolehkesanan AI dan mengapa ia penting?”",
    ],
    cta: "Petua: Gunakan prompt pantas di bawah untuk bermula dengan lebih cepat.",
  },

  asset: {
    title: "Ejen Aset",
    tagline:
      "Keterlihatan pangkalan terpasang untuk pengedar: waranti, pendedahan alat ganti, servis & inventori.",
    bullets: [
      "Cari risiko waranti mengikut jenama/negara/pelanggan.",
      "Jejaki satu batch alat ganti ke aset terpasang yang terjejas (kesediaan panggil balik).",
      "Kenal pasti inventori bergerak perlahan dan cadangan pemindahan merentas ASEAN.",
      "Kenal pasti pelanggan yang perlu penyelenggaraan pada suku tahun hadapan (upsell servis).",
    ],
    cta: "Petua: Gunakan prompt pantas di bawah untuk menjalankan demo dalam 10 saat.",
  },

  hr: {
    title: "Ejen HR",
    tagline:
      "Jawapan HR berdasarkan Akta Pekerjaan Singapura 1968 Bahagian 10 - Hak Cuti Umum, Cuti Tahunan Dan Cuti Sakit",
    bullets: [
      "Tanya tentang hak cuti, cuti tahunan dan kewajipan cuti umum.",
      "Saya akan berikan ringkasan eksekutif yang ringkas dahulu, dengan rujukan seksyen tersedia jika diminta.",
    ],
  },

  finance_flow: {
    title: "Ejen Kewangan",
    tagline: "Nombor, dijelaskan.",
    bullets: [
      "Tanya tentang aliran kerja kewangan, laporan, atau definisi KPI.",
      "Minta “format jadual” apabila anda perlukan output salin-tampal.",
    ],
  },

  seo_flow: {
    title: "Ejen AI SEO",
    tagline: "Tukar kandungan anda ke format HTML SEO",
    bullets: [
      "Jana FAQ + schema, meta title/description, dan seksyen ringkas.",
      "Tampal teks anda untuk menjana halaman HTML SEO bagi hasil terbaik.",
    ],
  },

  scheduler: {
    title: "Ejen Penjadual",
    tagline:
      "Penjadualan tenaga kerja dibantu AI untuk outlet, syif dan pengimbangan keadilan.",
    bullets: [
      "Lihat syif mana yang belum ditugaskan dan sebabnya.",
      "Seimbangkan keadilan antara pekerja sepenuh masa dan separuh masa.",
      "Semak konflik peraturan seperti keperluan latihan, larangan atau had visa.",
      "Gunakan Papan untuk menugaskan pekerja secara manual dan menutup jurang.",
    ],
    cta: "Petua: Gunakan prompt pantas di bawah untuk meneroka demo jadual.",
  },

  claims: {
    title: "Ejen Tuntutan",
    tagline:
      "Pemprosesan tuntutan dibantu AI dengan pengesahan, pengesanan anomali dan kebolehkesanan sedia audit.",
    bullets: [
      "Lihat tuntutan mana yang tidak lengkap, ditolak atau menunggu kelulusan.",
      "Kesan anomali seperti tuntutan pendua, pelanggaran polisi atau dokumen hilang.",
      "Sahkan tuntutan terhadap peraturan polisi, had dan kelayakan.",
      "Gunakan ruang kerja untuk menyemak, meluluskan dan menjejak status tuntutan dari awal hingga akhir.",
    ],
    cta: "Petua: Gunakan prompt pantas di bawah untuk meneroka demo tuntutan.",
  },

  control_tower: {
    title: "Menara Kawalan",
    tagline:
      "Pandangan eksekutif tentang prestasi kilang, risiko, dan keutamaan tindakan.",
    bullets: [
      "Kenal pasti kilang mana yang memerlukan perhatian segera merentas rangkaian.",
      "Lihat di mana risiko output dan masa henti tertumpu terlebih dahulu.",
      "Utamakan tindakan berdasarkan impak operasi, bukan jumlah data mentah.",
      "Gunakan menara kawalan untuk bergerak daripada kesedaran rangkaian ke drill-down kilang.",
    ],
    cta: "Petua: Mulakan dengan paparan rangkaian untuk melihat di mana perhatian diperlukan terlebih dahulu.",
  },
};

export default welcome;