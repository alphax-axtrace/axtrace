/* ======================================================================
   src/components/scheduler/demo/schedulerDemoStoryConfig.ts

   PURPOSE
   ----------------------------------------------------------------------
   Centralized sanitized UI copy for scheduler demo stories.

   DESIGN PRINCIPLES
   ----------------------------------------------------------------------
   - demo-only
   - generic business wording only
   - no customer/person identity exposure
   - supports en / zh-CN presentation
   - UI overlay only
   ====================================================================== */

/* ======================================================================
   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-28
   - ADD: sanitized scheduler demo story config for coverage / dispatch / fulfillment
   - ADD: localized story title / subtitle / KPI labels / CTA labels
   - KEEP: no change to existing scheduler engine or tenant behavior

   2026-03-31
   - REFACTOR: use shared createEnglishFallbackLanguageRecord helper
   - FIX: align nested texts map with AppLanguage expansion
   - KEEP: strict typing only
   ====================================================================== */

import type { AppLanguage } from "@/i18n/config";
import { createEnglishFallbackLanguageRecord } from "@/i18n/createLanguageRecord";
import type { SchedulerDemoStoryKey } from "./resolveSchedulerDemoStory";

export type SchedulerDemoStoryText = {
  title: string;
  subtitle: string;
  primaryActionLabel: string;
  secondaryActionLabel: string;
  tabBoardLabel: string;
  tabOpenLabel: string;
  tabInsightsLabel: string;
  tabConfigLabel: string;
  coverageLabel: string;
  openShiftsLabel: string;
  attentionLabel: string;
  confidenceLabel: string;
};

export type SchedulerDemoStoryConfig = {
  key: SchedulerDemoStoryKey;
  texts: Record<AppLanguage, SchedulerDemoStoryText>;
};

const defaultEnText: SchedulerDemoStoryText = {
  title: "Scheduler Overview",
  subtitle: "AI-assisted planning and execution",
  primaryActionLabel: "Run Scheduler",
  secondaryActionLabel: "Review Plan",
  tabBoardLabel: "Board",
  tabOpenLabel: "Open",
  tabInsightsLabel: "Insights",
  tabConfigLabel: "Config",
  coverageLabel: "Coverage",
  openShiftsLabel: "Open Shifts",
  attentionLabel: "Attention",
  confidenceLabel: "AI Confidence",
};

const defaultZhCNText: SchedulerDemoStoryText = {
  title: "排班总览",
  subtitle: "AI 辅助规划与执行",
  primaryActionLabel: "运行排班",
  secondaryActionLabel: "查看方案",
  tabBoardLabel: "看板",
  tabOpenLabel: "开放",
  tabInsightsLabel: "洞察",
  tabConfigLabel: "设置",
  coverageLabel: "覆盖率",
  openShiftsLabel: "开放班次",
  attentionLabel: "关注项",
  confidenceLabel: "AI 信心",
};

const coverageEnText: SchedulerDemoStoryText = {
  title: "Fulfillment Status",
  subtitle: "Order execution readiness",
  primaryActionLabel: "Auto Assign",
  secondaryActionLabel: "Publish",
  tabBoardLabel: "Overview",
  tabOpenLabel: "Pending",
  tabInsightsLabel: "Insights",
  tabConfigLabel: "Config",
  coverageLabel: "Fulfillment Rate",
  openShiftsLabel: "Pending Orders",
  attentionLabel: "Issues",
  confidenceLabel: "AI Confidence",
};

const coverageZhCNText: SchedulerDemoStoryText = {
  title: "履约状态",
  subtitle: "订单执行准备情况",
  primaryActionLabel: "自动分配",
  secondaryActionLabel: "发布",
  tabBoardLabel: "概览",
  tabOpenLabel: "待处理",
  tabInsightsLabel: "洞察",
  tabConfigLabel: "设置",
  coverageLabel: "履约率",
  openShiftsLabel: "待处理订单",
  attentionLabel: "异常",
  confidenceLabel: "AI 信心",
};

const dispatchEnText: SchedulerDemoStoryText = {
  title: "Pending Shipments",
  subtitle: "Shipments requiring action",
  primaryActionLabel: "Auto Dispatch",
  secondaryActionLabel: "Release",
  tabBoardLabel: "Queue",
  tabOpenLabel: "Urgent",
  tabInsightsLabel: "Insights",
  tabConfigLabel: "Config",
  coverageLabel: "Completion",
  openShiftsLabel: "Pending Shipments",
  attentionLabel: "Urgent",
  confidenceLabel: "AI Confidence",
};

const dispatchZhCNText: SchedulerDemoStoryText = {
  title: "待发货",
  subtitle: "需要处理的发货任务",
  primaryActionLabel: "自动调度",
  secondaryActionLabel: "发布",
  tabBoardLabel: "队列",
  tabOpenLabel: "紧急",
  tabInsightsLabel: "洞察",
  tabConfigLabel: "设置",
  coverageLabel: "完成率",
  openShiftsLabel: "待发货任务",
  attentionLabel: "紧急",
  confidenceLabel: "AI 信心",
};

const fulfillmentEnText: SchedulerDemoStoryText = {
  title: "Exceptions",
  subtitle: "Orders needing follow-up",
  primaryActionLabel: "Resolve",
  secondaryActionLabel: "Confirm",
  tabBoardLabel: "Issues",
  tabOpenLabel: "Blocked",
  tabInsightsLabel: "Insights",
  tabConfigLabel: "Config",
  coverageLabel: "Resolution Rate",
  openShiftsLabel: "Blocked Orders",
  attentionLabel: "Critical",
  confidenceLabel: "AI Confidence",
};

const fulfillmentZhCNText: SchedulerDemoStoryText = {
  title: "异常处理",
  subtitle: "需要跟进的订单",
  primaryActionLabel: "处理",
  secondaryActionLabel: "确认",
  tabBoardLabel: "问题",
  tabOpenLabel: "阻塞",
  tabInsightsLabel: "洞察",
  tabConfigLabel: "设置",
  coverageLabel: "解决率",
  openShiftsLabel: "异常订单",
  attentionLabel: "关键",
  confidenceLabel: "AI 信心",
};

export const SCHEDULER_DEMO_STORY_CONFIG: Record<
  SchedulerDemoStoryKey,
  SchedulerDemoStoryConfig
> = {
  default: {
    key: "default",
    texts: createEnglishFallbackLanguageRecord<SchedulerDemoStoryText>({
      en: defaultEnText,
      "zh-CN": defaultZhCNText,
    }),
  },

  coverage: {
    key: "coverage",
    texts: createEnglishFallbackLanguageRecord<SchedulerDemoStoryText>({
      en: coverageEnText,
      "zh-CN": coverageZhCNText,
    }),
  },

  dispatch: {
    key: "dispatch",
    texts: createEnglishFallbackLanguageRecord<SchedulerDemoStoryText>({
      en: dispatchEnText,
      "zh-CN": dispatchZhCNText,
    }),
  },

  fulfillment: {
    key: "fulfillment",
    texts: createEnglishFallbackLanguageRecord<SchedulerDemoStoryText>({
      en: fulfillmentEnText,
      "zh-CN": fulfillmentZhCNText,
    }),
  },
};

export function getSchedulerDemoStoryText(
  story: SchedulerDemoStoryKey,
  lang: AppLanguage
): SchedulerDemoStoryText {
  const config =
    SCHEDULER_DEMO_STORY_CONFIG[story] ??
    SCHEDULER_DEMO_STORY_CONFIG.default;

  return config.texts[lang] ?? config.texts.en;
}