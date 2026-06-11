// ms-MY
const mdm = {
  outlets: {
    modal: {
      createTitle: "Cipta Outlet",
      editTitle: "Edit Outlet",
      eyebrow: "Data Induk Outlet",
      subtitle:
        "Mengurus data induk LOCATION untuk Scheduler, WhatsApp, Payroll dan Control Tower.",
      close: "Tutup",
      cancel: "Batal",
      save: "Simpan Outlet",
    },

    sections: {
      basic: "Maklumat Asas",
      location: "Alamat / Maklumat Geo",
      locationSubtitle: "Alamat, negara, zon masa dan rujukan poskod.",
      operating: "Maklumat Operasi",
      operatingSubtitle:
        "Hari operasi, waktu operasi dan slot operasi per baris Excel.",
      requirement: "Maklumat Keperluan",
      requirementSubtitle:
        "Kemahiran, jumlah pekerja dan nota keperluan daripada fail sumber.",
      alias: "Alias Carian",
      requirementSubtitleMatching:
        "Keutamaan outlet, kemahiran dan atribut padanan pekerja.",
      coverage: "Keperluan Liputan",
      coverageSubtitle: "Konfigurasi liputan tenaga kerja operasi.",
    },
    coverage: {
      add: "Tambah Liputan",
      remove: "Buang",
      startTime: "Masa Mula",
      endTime: "Masa Tamat",
      skill: "Kemahiran",
      gender: "Keperluan Jantina",
      requiredWorkers: "Bilangan Pekerja",
      days: "Hari Operasi",
      notConfigured: "Keperluan liputan belum dikonfigurasikan.",
      selectSkill: "Pilih kemahiran",
    },
    basic: {
      outletName: "Nama Outlet",
      outletId: "ID Outlet",
      status: "Status",
      rawName: "Nama Asal",
      country: "Negara",
      timeZone: "Zon Waktu",
      postalCode: "Poskod",
      postalLabel: "Label Poskod",
      address: "Alamat",
      operatingDays: "Hari Operasi",
      startTime: "Masa Mula",
      endTime: "Masa Tamat",
      operatingSlots: "Slot Operasi",
      requiredWorkers: "Bilangan Pekerja Diperlukan",
      requiredSkill: "Kemahiran Diperlukan",
      requiredSkills: "Kemahiran Diperlukan",
      genderRequirement: "Keperluan Jantina",
      rawRequirementNotes: "Nota Keperluan Asal",
      searchAliases: "Alias Carian",
      outlet: "Outlet",
      start: "Mula",
      end: "Tamat",
      days: "Hari",
      skill: "Kemahiran",
    },
    placeholders: {
      address: "Contoh: 19 Purvis St, Singapore 188598",
      requiredSkill: "Contoh: DW",
      requiredSkills: "DW, KH, CS",
      operatingDays: "ISN-AHD",
      genderRequirement: "lelaki & perempuan",
      startTime: "10:00",
      endTime: "22:00",
      searchAliases: "IFM, Chin Chin, Nama Restoran",
      operatingSlots: "Isnin hingga Ahad | 10:00-22:00 | DW | lelaki & perempuan",
      rawRequirementNotes:
        "Cuci pinggan, juruwang, keperluan lelaki/perempuan",
      typeSkill: "Taip kemahiran dan tekan Enter",
      addAnotherSkill: "Tambah kemahiran lain",
    },
    country: {
      sg: "Singapura",
      my: "Malaysia",
      cn: "China",
    },
    timezone: {
      sg: "Asia/Singapore",
      my: "Asia/Kuala_Lumpur",
      cn: "Asia/Shanghai",
    },
  },

  status: {
    active: "Aktif",
    inactive: "Tidak Aktif",
  },

  gender: {
    any: "Semua",
    male: "Lelaki",
    female: "Perempuan",
  },

  salary: {
    sectionTitle: "Maklumat Gaji",
    sectionSubtitle: "Profil gaji pekerja untuk data induk penggajian.",
    payType: "Jenis Gaji",
    hourly: "Setiap Jam",
    monthly: "Bulanan",
    daily: "Harian",
    hourlyRate: "Kadar Setiap Jam",
    dailySalary: "Gaji Harian",
    monthlySalary: "Gaji Bulanan",
    workDaysPerWeek: "Hari Bekerja / Minggu",
    annualLeaveEntitlementDays: "Cuti Tahunan",
    medicalLeaveEntitlementDays: "Cuti Sakit",
  },

  salaryPlaceholders: {
    hourlyRate: "Contoh: 7.50",
    dailySalary: "Contoh: 100",
    monthlySalary: "Contoh: 2800",
    workDaysPerWeek: "Contoh: 6",
    annualLeaveEntitlementDays: "Contoh: 7",
    medicalLeaveEntitlementDays: "Contoh: 14",
  },
};

export default mdm;