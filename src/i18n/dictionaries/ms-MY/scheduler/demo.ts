const demo = {
  default: {
    badge: "Demo",
    title: "Gambaran jadual mingguan",
    subtitle:
      "Lihat dan urus peruntukan tenaga kerja mingguan dengan keterlihatan penuh.",

    kpi: {
      primary: {
        label: "Liputan",
        value: "Seimbang",
      },
      secondary: {
        label: "Keterlihatan",
        value: "Sepanjang Minggu",
      },
      highlight: {
        label: "Fokus",
        value: "Kejelasan operasi",
      },
    },

    microcopy: "",

    cards: {
      coverage: {
        label: "Liputan",
        hint: "Syif ditugaskan berbanding jumlah syif",
      },
      openShift: {
        label: "Syif Terbuka",
        hint: "Belum ditugaskan",
      },
      attention: {
        label: "Perlu Perhatian",
        hint: "Jurang atau risiko kritikal",
      },
      confidence: {
        label: "Keyakinan",
        hint: "Anggaran AI",
      },
    },
  },

  coverage: {
    badge: "Kisah Liputan",

    title: "Liputan tenaga kerja mingguan yang seimbang",

    subtitle:
      "Tunjukkan bagaimana penjadual memberikan gambaran jelas tentang liputan mingguan serta mengenal pasti jurang dan lebihan tenaga kerja.",

    kpi: {
      primary: {
        label: "Kesihatan Liputan",
        value: "Seimbang",
      },
      secondary: {
        label: "Keterlihatan Perancang",
        value: "Sepanjang Minggu",
      },
      highlight: {
        label: "Fokus",
        value: "Kejelasan peruntukan mingguan",
      },
    },

    microcopy:
      "Fahami liputan mingguan dengan pantas",

    cards: {
      coverage: {
        label: "Kesihatan Liputan",
        hint: "Keseimbangan tenaga kerja",
      },
      openShift: {
        label: "Jurang Terbuka",
        hint: "Kekurangan liputan",
      },
      attention: {
        label: "Risiko",
        hint: "Kurang / terlebih peruntukan",
      },
      confidence: {
        label: "Kestabilan",
        hint: "Keyakinan perancangan",
      },
    },
  },

  dispatch: {
    badge: "Penghantaran",

    title: "Respons syif hari yang sama lebih pantas",

    subtitle:
      "Tunjukkan bagaimana syif terbuka, penugasan semula pantas dan keterlihatan operasi mengurangkan kelewatan koordinasi.",

    kpi: {
      primary: {
        label: "Kelajuan Respons",
        value: "< 10 min",
      },
      secondary: {
        label: "Keterlihatan Syif Terbuka",
        value: "Langsung",
      },
      highlight: {
        label: "Fokus",
        value: "Penugasan semula pantas",
      },
    },

    microcopy:
      "Fokus pada pemulihan syif masa nyata",

    cards: {
      coverage: {
        label: "Kelajuan Respons",
        hint: "Masa untuk menugaskan",
      },
      openShift: {
        label: "Terbuka Sekarang",
        hint: "Jurang segera",
      },
      attention: {
        label: "Mendesak",
        hint: "Memerlukan tindakan",
      },
      confidence: {
        label: "Keyakinan Penghantaran",
        hint: "Kesediaan masa nyata",
      },
    },
  },

  fulfillment: {
    badge: "Pemenuhan",

    title: "Keyakinan pemenuhan syif yang lebih kukuh",

    subtitle:
      "Tunjukkan bagaimana keterlihatan perancang dan liputan pekerja yang tersusun meningkatkan keyakinan kadar pemenuhan sepanjang minggu.",

    kpi: {
      primary: {
        label: "Keyakinan Pemenuhan",
        value: "Tinggi",
      },
      secondary: {
        label: "Konsistensi Liputan",
        value: "Stabil",
      },
      highlight: {
        label: "Fokus",
        value: "Jaminan penyelesaian",
      },
    },

    microcopy:
      "Pastikan semua syif dipenuhi",

    cards: {
      coverage: {
        label: "Kadar Pemenuhan",
        hint: "Kelengkapan penugasan",
      },
      openShift: {
        label: "Belum Dipenuhi",
        hint: "Baki slot",
      },
      attention: {
        label: "Jurang",
        hint: "Memerlukan pemenuhan",
      },
      confidence: {
        label: "Keyakinan Pemenuhan",
        hint: "Kebarangkalian penyelesaian",
      },
    },
  },
};

export default demo;