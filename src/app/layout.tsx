import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import ThemeBootstrap from "../components/portal/theme/ThemeBootstrap";
import AmplifyBootstrap from "./amplify-bootstrap";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { normalizeLanguage } from "@/i18n/config";
import { resolveTenant, resolveRequestHost } from "@/tenants/resolveTenant";
import { resolveRequestContext } from "@/lib/auth/resolveRequestContext";

/* ======================================================================
   src/app/layout.tsx

   CHANGELOG
   ----------------------------------------------------------------------
   2026-03-05
   - iOS viewport safe-area fix

   2026-03-05 (latest)
   - Dynamic browser tab title (ChatGPT/Notion style):
       AxTrace • <Tenant> • <Environment>
   - Uses resolveRequestHost(await headers()) for Amplify / CloudFront safety

   2026-03-23
   - ADD: LanguageProvider at app root for multilingual MVP
   - FIX: ensure useI18n() can be used safely inside portal/settings tree
   - NOTE: provider is added without changing existing theme/bootstrap flow

   2026-03-23 (mobile-safe update)
   - FIX: initialize language from cookie on server to avoid hydration mismatch
   - CHANGE: remove browser auto-detect dependency from first render

   2026-04-01
   - FIX: use resolveRequestContext as single source of truth for tenant resolution
   - REMOVE: layout-local session parsing and host policy logic
   - ADD: normalize shared tenant fallback (app/shared/public → null)
   - KEEP: metadata host/title resolution unchanged
   - KEEP: hydration-safe language initialization unchanged
   ====================================================================== */

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function titleCaseTenant(s: string): string {
  const t = s.trim();
  if (!t) return "App";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Prevent shared tenants from leaking overrides
 */
function normalizeEffectiveTenantId(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;

  if (
    normalized === "app" ||
    normalized === "shared" ||
    normalized === "public" ||
    normalized === "default"
  ) {
    return null;
  }

  return normalized;
}

export async function generateMetadata(): Promise<Metadata> {
  const h = await headers();

  const host = resolveRequestHost(h);
  const url = `https://${host}`;

  const { tenant, env } = resolveTenant(host, url);

  const tenantName = titleCaseTenant(tenant);
  const envLabel = env === "staging" ? "Staging" : "";

  const title = envLabel
    ? `AxTrace • ${tenantName} • ${envLabel}`
    : `AxTrace • ${tenantName}`;

  return {
    title,
    description: "AI Traceability & Data Trust Platform | AX Trace",
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const cookieLanguage = cookieStore.get("ax_lang")?.value;
  const initialLanguage = normalizeLanguage(cookieLanguage);

  /**
   * ✅ SINGLE SOURCE OF TRUTH
   */
  const requestContext = await resolveRequestContext();

  /**
   * ✅ Prevent shared tenant override leakage
   */
  const tenantId = normalizeEffectiveTenantId(
    requestContext.resolvedTenantId
  );

  return (
    <html lang={initialLanguage} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <AmplifyBootstrap />
        <ThemeBootstrap />
        <LanguageProvider
          initialLanguage={initialLanguage}
          tenantId={tenantId}
        >
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}