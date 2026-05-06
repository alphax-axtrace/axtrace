/* ======================================================================
   src/components/portal/agents/scheduler_v2/demo/schedulerV2DemoData.ts

   PURPOSE
   ----------------------------------------------------------------------
   Scheduler v2 demo master data.

   Holds mock data shaped like current DynamoDB master data.

   CHANGELOG
   ----------------------------------------------------------------------
   2026-05-06
   - ADD: extracted scheduler v2 demo master data from CalendarView
   - ADD: LOCATION / POSITION / WORKER / WORKER_LOCATION / WORKER_POSITION /
     SHIFT_REQUIREMENT / SHIFT_TEMPLATE mock data
   ====================================================================== */

import type {
  SchedulerV2DayKey,
  SchedulerV2LocationMaster,
  SchedulerV2PositionMaster,
  SchedulerV2ShiftRequirement,
  SchedulerV2ShiftTemplate,
  SchedulerV2WorkerLocation,
  SchedulerV2WorkerMaster,
  SchedulerV2WorkerPosition,
} from "../types";

export const SCHEDULER_V2_DAY_KEYS: SchedulerV2DayKey[] = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
];

export const SCHEDULER_V2_LOCATION_MASTERS: SchedulerV2LocationMaster[] = [
  {
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    location_label: "IHM - Sukiya - AMK Hub (AMK)",
    location_name_raw: "IHM - Sukiya - AMK Hub (AMK)",
    tenant_id: "INFINIX",
    country_code: "SG",
    time_zone: "Asia/Singapore",
    record_status: "ACTIVE",
    postal_district_code: "D20",
    postal_district_label: "Ang Mo Kio / Bishan / Thomson",
    search_aliases: [
      "IHM - Sukiya - AMK Hub (AMK)",
      "IHM SUKIYA AMK HUB AMK",
      "IHM Sukiya AMK Hub (AMK)",
      "Sukiya",
    ],
  },
  {
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    location_label: "IHM - Saboten - Millenia Walk",
    location_name_raw: "IHM - Saboten - Millenia Walk",
    tenant_id: "INFINIX",
    country_code: "SG",
    time_zone: "Asia/Singapore",
    record_status: "ACTIVE",
    postal_district_code: "D01",
    postal_district_label: "Raffles Place / Marina / Cecil",
    search_aliases: [
      "IHM - Saboten - Millenia Walk",
      "IHM SABOTEN MILLENIA WALK",
      "Saboten",
    ],
  },
];

export const SCHEDULER_V2_POSITION_MASTERS: SchedulerV2PositionMaster[] = [
  {
    position_id: "DW",
    position_label: "DW",
    active: true,
  },
  {
    position_id: "CASHIER",
    position_label: "Cashier",
    active: true,
  },
  {
    position_id: "KITCHEN",
    position_label: "Kitchen",
    active: true,
  },
  {
    position_id: "SUPERVISOR",
    position_label: "Supervisor",
    active: true,
  },
];

export const SCHEDULER_V2_WORKER_MASTERS: SchedulerV2WorkerMaster[] = [
  {
    worker_id: "DA_FT_TWP_CHAMITH_AAC_HOUGANG",
    worker_code: "W000001",
    worker_person_name: "CHAMITH",
    employer: "DA",
    employment_type: "full_time",
    permit_type: "TWP",
    active: true,
    phone: "+6585861022",
    preferred_language: "en",
    status: "available",
    avatar: "C",
    is_schedulable: true,
  },
  {
    worker_id: "DA_FT_TWP_KASEN_AAC_ORCHARD",
    worker_code: "W000002",
    worker_person_name: "KASEN",
    employer: "DA",
    employment_type: "full_time",
    permit_type: "TWP",
    active: true,
    phone: "+6500000002",
    preferred_language: "en",
    status: "available",
    avatar: "K",
    is_schedulable: false,
  },
  {
    worker_id: "DA_FT_TWP_HENG_AAC_MILLENIA",
    worker_code: "W000003",
    worker_person_name: "HENG",
    employer: "DA",
    employment_type: "full_time",
    permit_type: "TWP",
    active: true,
    phone: "+6500000003",
    preferred_language: "zh-CN",
    status: "no_response_risk",
    avatar: "H",
    is_schedulable: false,
  },
  {
    worker_id: "DA_PT_STUDENT_ALI_AAC_ORCHARD",
    worker_code: "W000004",
    worker_person_name: "ALI",
    employer: "DA",
    employment_type: "part_time",
    permit_type: "STUDENT",
    active: true,
    phone: "+6500000004",
    preferred_language: "en",
    status: "available",
    avatar: "A",
    is_schedulable: true,
  },
  {
    worker_id: "DA_PT_STUDENT_WEI_AAC_MILLENIA",
    worker_code: "W000005",
    worker_person_name: "WEI",
    employer: "DA",
    employment_type: "part_time",
    permit_type: "STUDENT",
    active: true,
    phone: "+6500000005",
    preferred_language: "zh-CN",
    status: "on_leave",
    avatar: "W",
    is_schedulable: true,
  },
  {
    worker_id: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    worker_code: "W000006",
    worker_person_name: "RINA",
    employer: "DA",
    employment_type: "part_time",
    permit_type: "STUDENT",
    active: true,
    phone: "+6500000006",
    preferred_language: "en",
    status: "available",
    avatar: "R",
    is_schedulable: true,
  },
];

export const SCHEDULER_V2_WORKER_LOCATIONS: SchedulerV2WorkerLocation[] = [
  {
    worker_id: "DA_FT_TWP_CHAMITH_AAC_HOUGANG",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    active: true,
  },
  {
    worker_id: "DA_FT_TWP_KASEN_AAC_ORCHARD",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    active: true,
  },
  {
    worker_id: "DA_FT_TWP_HENG_AAC_MILLENIA",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_ALI_AAC_ORCHARD",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_WEI_AAC_MILLENIA",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    active: true,
  },
];

export const SCHEDULER_V2_WORKER_POSITIONS: SchedulerV2WorkerPosition[] = [
  {
    worker_id: "DA_FT_TWP_CHAMITH_AAC_HOUGANG",
    position_id: "DW",
    active: true,
  },
  {
    worker_id: "DA_FT_TWP_KASEN_AAC_ORCHARD",
    position_id: "SUPERVISOR",
    active: true,
  },
  {
    worker_id: "DA_FT_TWP_HENG_AAC_MILLENIA",
    position_id: "SUPERVISOR",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_ALI_AAC_ORCHARD",
    position_id: "DW",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_ALI_AAC_ORCHARD",
    position_id: "CASHIER",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_WEI_AAC_MILLENIA",
    position_id: "DW",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    position_id: "CASHIER",
    active: true,
  },
  {
    worker_id: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    position_id: "DW",
    active: true,
  },
];

export const SCHEDULER_V2_SHIFT_REQUIREMENTS: SchedulerV2ShiftRequirement[] = [
  {
    requirement_id: "REQ__SUKIYA__MON__DW__001",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "DW",
    dayOffset: 0,
    startTime: "09:00",
    endTime: "17:00",
    requiredCount: 1,
    ordinal: 1,
  },
  {
    requirement_id: "REQ__SUKIYA__WED__DW__001",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "DW",
    dayOffset: 2,
    startTime: "14:00",
    endTime: "22:00",
    requiredCount: 1,
    ordinal: 1,
  },
  {
    requirement_id: "REQ__SUKIYA__THU__CASHIER__001",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "CASHIER",
    dayOffset: 3,
    startTime: "18:00",
    endTime: "22:00",
    requiredCount: 1,
    ordinal: 1,
  },
  {
    requirement_id: "REQ__SUKIYA__FRI__DW__001",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "DW",
    dayOffset: 4,
    startTime: "18:00",
    endTime: "22:00",
    requiredCount: 1,
    ordinal: 1,
  },
  {
    requirement_id: "REQ__SABOTEN__MON__DW__001",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    position_id: "DW",
    dayOffset: 0,
    startTime: "09:00",
    endTime: "17:00",
    requiredCount: 1,
    ordinal: 1,
  },
  {
    requirement_id: "REQ__SUKIYA__TUE__CASHIER__001",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "CASHIER",
    dayOffset: 1,
    startTime: "10:00",
    endTime: "18:00",
    requiredCount: 1,
    ordinal: 1,
  },
  {
    requirement_id: "REQ__SABOTEN__SAT__DW__001",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    position_id: "DW",
    dayOffset: 5,
    startTime: "10:00",
    endTime: "18:00",
    requiredCount: 1,
    ordinal: 1,
  },
];

export const SCHEDULER_V2_SHIFT_TEMPLATES: SchedulerV2ShiftTemplate[] = [
  {
    workerId: "DA_FT_TWP_CHAMITH_AAC_HOUGANG",
    workerName: "CHAMITH",
    requirement_id: "REQ__SUKIYA__MON__DW__001",
    dayOffset: 0,
    startTime: "09:00",
    endTime: "17:00",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "DW",
    status: "accepted",
    attempts: 1,
    ordinal: 1,
  },
  {
    workerId: "DA_FT_TWP_CHAMITH_AAC_HOUGANG",
    workerName: "CHAMITH",
    requirement_id: "REQ__SUKIYA__WED__DW__001",
    dayOffset: 2,
    startTime: "14:00",
    endTime: "22:00",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "DW",
    status: "pending",
    attempts: 1,
    ordinal: 1,
  },
  {
    workerId: "DA_PT_STUDENT_ALI_AAC_ORCHARD",
    workerName: "ALI",
    requirement_id: "REQ__SUKIYA__THU__CASHIER__001",
    dayOffset: 3,
    startTime: "18:00",
    endTime: "22:00",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "CASHIER",
    status: "conflict",
    attempts: 1,
    ordinal: 1,
  },
  {
    workerId: "DA_PT_STUDENT_ALI_AAC_ORCHARD",
    workerName: "ALI",
    requirement_id: "REQ__SUKIYA__FRI__DW__001",
    dayOffset: 4,
    startTime: "18:00",
    endTime: "22:00",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "DW",
    status: "pending",
    attempts: 1,
    ordinal: 1,
  },
  {
    workerId: "DA_PT_STUDENT_WEI_AAC_MILLENIA",
    workerName: "WEI",
    requirement_id: "REQ__SABOTEN__MON__DW__001",
    dayOffset: 0,
    startTime: "09:00",
    endTime: "17:00",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    position_id: "DW",
    status: "on_leave",
    attempts: 0,
    ordinal: 1,
  },
  {
    workerId: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    workerName: "RINA",
    requirement_id: "REQ__SUKIYA__TUE__CASHIER__001",
    dayOffset: 1,
    startTime: "10:00",
    endTime: "18:00",
    location_id: "IHM_SUKIYA_AMK_HUB_AMK",
    position_id: "CASHIER",
    status: "accepted",
    attempts: 1,
    ordinal: 1,
  },
  {
    workerId: "DA_PT_STUDENT_RINA_AAC_ORCHARD",
    workerName: "RINA",
    requirement_id: "REQ__SABOTEN__SAT__DW__001",
    dayOffset: 5,
    startTime: "10:00",
    endTime: "18:00",
    location_id: "IHM_SABOTEN_MILLENIA_WALK",
    position_id: "DW",
    status: "accepted",
    attempts: 1,
    ordinal: 1,
  },
];