import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import ThemeBootstrap from "../components/portal/theme/ThemeBootstrap";
import { resolveTenant, resolveRequestHost } from "@/tenants/resolveTenant";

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

export async function generateMetadata(): Promise<Metadata> {
  // ✅ Next.js (your version): headers() returns Promise<ReadonlyHeaders>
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

/* ✅ Critical iOS viewport fix */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeBootstrap />
        {children}
      </body>
    </html>
  );
}