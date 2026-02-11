export const APPS = [
  {
    key: "tracey",
    name: "TRACEY Bot",
    type: "chatbot",
    envKey: "DIFY_APP_TRACEY_KEY",
    prompts: ["axtrace ai traceability benefits", "what is ai traceability for axtrace", "axtrace pricing plan"],
  },
  {
    key: "hr",
    name: "HR Bot",
    type: "chatbot",
    envKey: "DIFY_APP_HR_KEY",
    prompts: ["hr policy", "referral program", "hr terms and conditions"],
  },
  {
    key: "finance_flow",
    name: "Finance Demo Bot",
    type: "chatbot",
    envKey: "DIFY_APP_FINANCE_FLOW_KEY",
    prompts: ["Check AP", "Check AR"], // ✅ like your preview
  },
  {
    key: "seo_flow",
    name: "AI SEO Demo Bot",
    type: "chatbot",
    envKey: "DIFY_APP_SEO_FLOW_KEY",
    prompts: ["Generate meta title + description", "Create FAQ schema", "Rewrite for SEO"],
  },
] as const;

export type AppDef = (typeof APPS)[number];
export type AppKey = AppDef["key"];
export type AppType = AppDef["type"];

export function getAppDef(appKey: AppKey): AppDef {
  const app = APPS.find((a) => a.key === appKey);
  if (!app) throw new Error(`Unknown appKey: ${appKey}`);
  return app;
}
