const controlTowerValidationGuide = {
  qualityValidationGuide: "Panduan Pengesahan Kualiti",

  qualityValidationStep1Title: "1. Pilih Pusat Kerja atau Produk",
  qualityValidationStep1Description:
    "Pilih pusat kerja daripada jadual pengesahan dan kembangkan untuk menyiasat produk tertentu.",

  qualityValidationStep2Title: "2. Gunakan Penapis Pengesahan",
  qualityValidationStep2Description:
    "Penapis pilihan termasuk Julat Tarikh dan Pesanan Pengeluaran (PO).",

  qualityValidationStep3Title: "3. Semak Bukti Jejak",
  qualityValidationStep3Description:
    "Semak Peratus Kualiti, Kuantiti OK, Kuantiti NG, Laporan MES, Pesanan Pengeluaran dan Bukti Mentah MES.",

  qualityValidationStep4Title: "4. Sahkan Dengan MES",
  qualityValidationStep4Description:
    "Bandingkan Ringkasan Pesanan Pengeluaran, Bukti Mentah MES dan rekod CSV.",

  qualityValidationStep5Title: "5. Eksport Untuk Audit",
  qualityValidationStep5Description:
    "Eksport bukti MES ke CSV untuk semakan dan audit.",

  qualityFormulaTitle: "Formula Kualiti",
  qualityFormulaDescription:
    "Kualiti (%) = Kuantiti OK ÷ (Kuantiti OK + Kuantiti NG) × 100.",

  performanceValidationGuide: "Panduan Pengesahan Prestasi",

  performanceValidationStep1Title: "1. Pilih Pusat Kerja atau PO",
  performanceValidationStep1Description:
    "Pilih pusat kerja dan gunakan carian PO untuk menyiasat Pesanan Pengeluaran tertentu.",

  performanceValidationStep2Title: "2. Gunakan Penapis Prestasi",
  performanceValidationStep2Description:
    "Gunakan Julat Tarikh dan Pesanan Pengeluaran (PO) untuk menapis bukti prestasi.",

  performanceValidationStep3Title: "3. Semak Bukti HMLV",
  performanceValidationStep3Description:
    "Semak Output Sebenar, UPH Standard, Masa Pengeluaran Ideal, Masa Operasi dan Prestasi %.",

  performanceValidationStep4Title: "4. Sahkan UPH Standard atau Masa Kitaran",
  performanceValidationStep4Description:
    "Pastikan produk atau Pesanan Pengeluaran mempunyai rujukan UPH Standard atau Masa Kitaran yang sah.",

  performanceValidationStep5Title: "5. Eksport Untuk Audit",
  performanceValidationStep5Description:
    "Eksport bukti atau cipta kes pengesahan apabila data tidak sepadan dengan MES atau ERP.",

  performanceFormulaTitle: "Formula Prestasi HMLV",
  performanceFormulaDescription:
    "Prestasi (%) = Masa Pengeluaran Ideal ÷ Masa Operasi × 100. Masa Pengeluaran Ideal = Σ(Output Sebenar ÷ UPH Standard).",
};

export default controlTowerValidationGuide;
