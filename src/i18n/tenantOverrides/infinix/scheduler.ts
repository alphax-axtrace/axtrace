/* ======================================================================
   src/i18n/tenantOverrides/infinix/scheduler.ts
   ====================================================================== */

import type { TenantLanguageOverrideRegistry } from "../../tenantOverrides";

const infinixSchedulerOverrides: TenantLanguageOverrideRegistry = {
  en: {
    scheduler: {
      boardUI: {
        worker: "Crew",
      },
    },
  },

  "zh-CN": {
    scheduler: {
      boardUI: {
        worker: "员工",
      },
    },
  },

  "ms-MY": {
    scheduler: {
      boardUI: {
        worker: "Krew",
      },
    },
  },

  "th-TH": {
    scheduler: {
      boardUI: {
        worker: "ลูกเรือ",
      },
    },
  },

  "ja-JP": {
    scheduler: {
      boardUI: {
        worker: "クルー",
      },
    },
  },
};

export default infinixSchedulerOverrides;
