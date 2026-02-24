export const ASSET_DEMO = {
  installed_assets: [
    // =========================
    // 🇸🇬 Singapore
    // =========================
    {
      equipment_id: "EQ-SG-001",
      brand: "Grundfos",
      model: "CRN10-4",
      serial_number: "GF-SG-77821",
      customer: "Sembcorp Utilities",
      country: "Singapore",
      install_date: "2022-05-12",
      warranty_expiry: "2026-05-12",
      last_service_date: "2025-09-01",
    },
    {
      equipment_id: "EQ-SG-002",
      brand: "Grundfos",
      model: "CRN15-3",
      serial_number: "GF-SG-55109",
      customer: "ST Engineering",
      country: "Singapore",
      install_date: "2023-01-10",
      warranty_expiry: "2026-07-10",
      last_service_date: "2025-10-10",
    },
    {
      equipment_id: "EQ-SG-003",
      brand: "Grundfos",
      model: "CRN10-4",
      serial_number: "GF-SG-99231",
      customer: "Sembcorp Utilities",
      country: "Singapore",
      install_date: "2022-11-05",
      warranty_expiry: "2026-04-01",
      last_service_date: "2025-07-18",
    },
    {
      equipment_id: "EQ-SG-004",
      brand: "Grundfos",
      model: "CRN20-5",
      serial_number: "GF-SG-44221",
      customer: "Keppel Infrastructure",
      country: "Singapore",
      install_date: "2021-09-20",
      warranty_expiry: "2026-03-15",
      last_service_date: "2025-06-12",
    },

    // =========================
    // 🇲🇾 Malaysia
    // =========================
    {
      equipment_id: "EQ-MY-001",
      brand: "Grundfos",
      model: "CRN15-3",
      serial_number: "GF-MY-88211",
      customer: "Petronas Chemicals",
      country: "Malaysia",
      install_date: "2023-03-10",
      warranty_expiry: "2026-03-10",
      last_service_date: "2025-08-14",
    },
    {
      equipment_id: "EQ-MY-002",
      brand: "Grundfos",
      model: "CRN10-4",
      serial_number: "GF-MY-11902",
      customer: "Top Glove",
      country: "Malaysia",
      install_date: "2022-06-22",
      warranty_expiry: "2026-05-30",
      last_service_date: "2025-09-02",
    },
    {
      equipment_id: "EQ-MY-003",
      brand: "Grundfos",
      model: "CRN20-5",
      serial_number: "GF-MY-77123",
      customer: "Petronas Chemicals",
      country: "Malaysia",
      install_date: "2021-12-18",
      warranty_expiry: "2026-02-28",
      last_service_date: "2025-05-09",
    },

    // =========================
    // 🇹🇭 Thailand
    // =========================
    {
      equipment_id: "EQ-TH-001",
      brand: "Grundfos",
      model: "CRN10-4",
      serial_number: "GF-TH-66122",
      customer: "Thai Oil",
      country: "Thailand",
      install_date: "2022-04-01",
      warranty_expiry: "2026-06-01",
      last_service_date: "2025-09-11",
    },
    {
      equipment_id: "EQ-TH-002",
      brand: "Grundfos",
      model: "CRN15-3",
      serial_number: "GF-TH-22991",
      customer: "PTT Chemicals",
      country: "Thailand",
      install_date: "2023-02-11",
      warranty_expiry: "2026-08-01",
      last_service_date: "2025-11-01",
    },
  ],

  // =========================
  // Inventory (Aging distribution WOW)
  // =========================
  inventory: [
    { sku: "VAC-R5-0160", country: "Thailand", stock_qty: 18, aging_days: 240, unit_cost: 5200 },
    { sku: "GF-CRN10-4", country: "Singapore", stock_qty: 3, aging_days: 40, unit_cost: 4200 },
    { sku: "SEAL-GF-778", country: "Malaysia", stock_qty: 2, aging_days: 130, unit_cost: 180 },
    { sku: "CRN15-3-KIT", country: "Singapore", stock_qty: 6, aging_days: 190, unit_cost: 3100 },
    { sku: "CRN20-5-MOTOR", country: "Malaysia", stock_qty: 4, aging_days: 260, unit_cost: 8900 },
    { sku: "VALVE-PT-440", country: "Thailand", stock_qty: 11, aging_days: 75, unit_cost: 850 },
    { sku: "BEARING-X12", country: "Singapore", stock_qty: 15, aging_days: 300, unit_cost: 220 },
    { sku: "SEAL-GF-900", country: "Malaysia", stock_qty: 9, aging_days: 210, unit_cost: 260 },
  ],

  // =========================
  // Spare Batch Exposure
  // =========================
  spare_batch: {
    batch_id: "SEAL-2025-034",
    supplier: "Grundfos Denmark",
    part_number: "GF-SEAL-778",
    equipment_models: ["CRN10-4", "CRN15-3", "CRN20-5"],
    certificate_url: "https://mock.axtrace.ai/certs/seal-2025-034.pdf",
    risk_level: "Medium",
  },
};