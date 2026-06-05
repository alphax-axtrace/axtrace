const demo = {
  default: {
    badge: "เดโม",
    title: "ภาพรวมตารางรายสัปดาห์",
    subtitle: "ดูและจัดการกำลังคนรายสัปดาห์แบบครบถ้วน",

    kpi: {
      primary: {
        label: "ความครอบคลุม",
        value: "สมดุล",
      },
      secondary: {
        label: "มุมมอง",
        value: "ทั้งสัปดาห์",
      },
      highlight: {
        label: "จุดเน้น",
        value: "ความชัดเจน",
      },
    },

    microcopy: "",

    cards: {
      coverage: {
        label: "ความครอบคลุม",
        hint: "กะที่จัดแล้ว / กะทั้งหมด",
      },
      openShift: {
        label: "กะว่าง",
        hint: "ยังไม่จัดสรร",
      },
      attention: {
        label: "ต้องดูแล",
        hint: "ช่องว่างหรือความเสี่ยง",
      },
      confidence: {
        label: "ความมั่นใจ",
        hint: "ประเมินโดย AI",
      },
    },
  },

  coverage: {
    badge: "ความครอบคลุม",
    title: "กำลังคนสมดุล",
    subtitle: "ช่วยเห็นช่องว่างและภาระงานเกินในแต่ละสัปดาห์",

    kpi: {
      primary: {
        label: "สุขภาพกำลังคน",
        value: "สมดุล",
      },
      secondary: {
        label: "มุมมองผู้วางแผน",
        value: "ทั้งสัปดาห์",
      },
      highlight: {
        label: "จุดเน้น",
        value: "การจัดสรรชัดเจน",
      },
    },

    microcopy: "เห็นความครอบคลุมได้ทันที",

    cards: {
      coverage: {
        label: "สุขภาพกำลังคน",
        hint: "สมดุลกำลังคน",
      },
      openShift: {
        label: "ช่องว่าง",
        hint: "กำลังคนไม่พอ",
      },
      attention: {
        label: "ความเสี่ยง",
        hint: "น้อย / มากเกินไป",
      },
      confidence: {
        label: "เสถียรภาพ",
        hint: "ความมั่นใจแผน",
      },
    },
  },

  dispatch: {
    badge: "การจัดการ",
    title: "ตอบสนองกะได้เร็วขึ้น",
    subtitle: "ลดเวลาประสานงานด้วยกะว่างและการจัดสรรใหม่",

    kpi: {
      primary: {
        label: "ความเร็ว",
        value: "< 10 นาที",
      },
      secondary: {
        label: "กะว่าง",
        value: "เรียลไทม์",
      },
      highlight: {
        label: "จุดเน้น",
        value: "จัดสรรใหม่เร็ว",
      },
    },

    microcopy: "กู้คืนกะแบบเรียลไทม์",

    cards: {
      coverage: {
        label: "ความเร็ว",
        hint: "เวลาในการจัดสรร",
      },
      openShift: {
        label: "ว่างตอนนี้",
        hint: "ช่องว่างเร่งด่วน",
      },
      attention: {
        label: "เร่งด่วน",
        hint: "ต้องดำเนินการ",
      },
      confidence: {
        label: "ความมั่นใจ",
        hint: "พร้อมดำเนินงาน",
      },
    },
  },

  fulfillment: {
    badge: "เติมกะ",
    title: "เพิ่มความมั่นใจในการเติมกะ",
    subtitle: "ช่วยให้ทุกกะมีคนครบตลอดสัปดาห์",

    kpi: {
      primary: {
        label: "ความมั่นใจ",
        value: "สูง",
      },
      secondary: {
        label: "ความสม่ำเสมอ",
        value: "เสถียร",
      },
      highlight: {
        label: "จุดเน้น",
        value: "งานครบ",
      },
    },

    microcopy: "มั่นใจว่าทุกกะมีคนครบ",

    cards: {
      coverage: {
        label: "อัตราเติมกะ",
        hint: "ความครบของการจัดสรร",
      },
      openShift: {
        label: "ยังไม่ครบ",
        hint: "ตำแหน่งที่เหลือ",
      },
      attention: {
        label: "ช่องว่าง",
        hint: "ต้องเติมคน",
      },
      confidence: {
        label: "ความมั่นใจ",
        hint: "โอกาสเติมครบ",
      },
    },
  },
};

export default demo;