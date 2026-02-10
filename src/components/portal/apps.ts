export const APPS = [
  {
    key: "tracey",
    name: "TRACEY Bot",
    type: "chatbot",
    envKey: "DIFY_APP_TRACEY_KEY",
  },
  {
    key: "hr",
    name: "HR Bot",
    type: "chatbot",
    envKey: "DIFY_APP_HR_KEY",
  },
  {
    key: "finance_flow",
    name: "Finance Demo Chatflow",
    type: "chatbot",
    envKey: "DIFY_APP_FINANCE_FLOW_KEY",
  },
  {
    key: "seo_flow",
    name: "AI SEO Demo Chatflow",
    type: "chatbot",
    envKey: "DIFY_APP_SEO_FLOW_KEY",
  },
] as const;

export type AppKey = (typeof APPS)[number]["key"];
export type AppDef = (typeof APPS)[number]; // ✅ union of all app objects
export type AppType = AppDef["type"]; // "chatbot" | "chatflow"

export function getAppDef(appKey: AppKey): AppDef {
  const app = APPS.find((a) => a.key === appKey);
  if (!app) throw new Error(`Unknown appKey: ${appKey}`);
  return app;
}
