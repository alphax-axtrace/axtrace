/* ======================================================================
   src/components/portal/agents/claims/content.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-24
   - ADD: hybrid agent content module for Claims
   - ADD: localized welcome content for en and zh-CN
   - ADD: localized quick prompts for en and zh-CN
   - KEEP: local-first fallback model for staging stability
   - KEEP: no DB dependency in MVP
   - KEEP: pure content module only (no UI logic)
   ====================================================================== */

import type { AppLanguage } from "@/i18n/config";

export type AgentWelcomeContent = {
  title: string;
  tagline: string;
  bullets: string[];
  cta: string;
};

export type AgentContent = {
  welcome: AgentWelcomeContent;
  prompts: string[];
};

export const claimsContent: Record<AppLanguage, AgentContent> = {
  en: {
    welcome: {
      title: "Claims Agent",
      tagline:
        "AI-assisted claims processing with validation, audit and workflow visibility.",
      bullets: [
        "Review claims and identify missing information.",
        "Validate claims against policy and business rules.",
        "Track approval status and audit trail.",
        "Assist faster claims resolution with AI insights.",
      ],
      cta: "Tip: Use the quick prompts below to explore claims scenarios.",
    },
    prompts: [
      "Show me pending claims",
      "Which claims are missing documents?",
      "Summarize high-risk claims",
      "Show recent claim approvals",
    ],
  },

  "zh-CN": {
    welcome: {
      title: "理赔代理",
      tagline: "通过 AI 辅助理赔处理，实现校验、审计与流程可视化。",
      bullets: [
        "查看理赔并识别缺失信息。",
        "根据规则校验理赔内容。",
        "跟踪审批状态与审计记录。",
        "利用 AI 提升理赔处理效率。",
      ],
      cta: "提示：使用下方快捷问题探索理赔场景。",
    },
    prompts: [
      "查看待处理理赔",
      "哪些理赔缺少文件？",
      "总结高风险理赔",
      "查看最近审批记录",
    ],
  },
};