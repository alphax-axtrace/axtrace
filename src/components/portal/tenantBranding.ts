import { parseTenantInfoFromBrowser } from "./tenantLabel";

export type TenantBranding = {
  name: string;
  logo: string;        // full logo (expanded)
  icon: string;        // 👈 icon-only (collapsed)
  logoDark?: string;   // future optional
  primaryColor?: string;
  logoWidth: number;
  logoHeight: number;
  iconSize: number;    // 👈 size for collapsed
};

const DEFAULT_BRANDING: TenantBranding = {
  name: "AxTrace",
  logo: "/branding/axtrace/logo-light.svg",
  icon: "/branding/axtrace/icon.svg", // 👈 create this
  primaryColor: "#2563eb",
  logoWidth: 40,
  logoHeight: 40,
  iconSize: 28,
};

export function getTenantBrandingFromBrowser(): TenantBranding {
  const { tenant } = parseTenantInfoFromBrowser();
  const key = (tenant || "demo").toLowerCase();

  const config: Record<string, TenantBranding> = {
    demo: DEFAULT_BRANDING,

    axtrace: DEFAULT_BRANDING,

    armstrong: {
      name: "Armstrong",
      logo: "/branding/armstrong/logo-light.png",
      icon: "/branding/armstrong/icon.png", // 👈 extract from logo
      primaryColor: "#4CAF3D",
      logoWidth: 140,
      logoHeight: 40,
      iconSize: 28,
    },

    infinix: {
      name: "Infinix",
      logo: "/branding/infinix/logo-light.gif",
      icon: "/branding/infinix/icon.gif", // 👈 extract from logo
      primaryColor: "#00AEEF",
      logoWidth: 110,
      logoHeight: 40,
      iconSize: 40,
    },

    alphaxtec: {
      name: "AlphaXtec",
      logo: "/branding/alphaxtec/logo-light.png",
      icon: "/branding/alphaxtec/icon.png",
      primaryColor: "#2563eb",
      logoWidth: 140,
      logoHeight: 40,
      iconSize: 33,
    },
  };

  return config[key] ?? DEFAULT_BRANDING;
}