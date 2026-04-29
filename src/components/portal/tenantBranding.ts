import { parseTenantInfoFromBrowser } from "./tenantLabel";

export type TenantBranding = {
  name: string;
  logo: string;        // MVP: light logo
  logoDark?: string;   // future optional
  primaryColor?: string;
  logoWidth: number;
  logoHeight: number;
};

const DEFAULT_BRANDING: TenantBranding = {
  name: "AxTrace",
  logo: "/branding/axtrace/logo-light.svg",
  primaryColor: "#2563eb",
  logoWidth: 40,
  logoHeight: 40,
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
      primaryColor: "#4CAF3D",
      logoWidth: 140,
      logoHeight: 40,
    },

    infinix: {
      name: "Infinix",
      logo: "/branding/infinix/logo-light.gif",
      primaryColor: "#00AEEF",
      logoWidth: 110,
      logoHeight: 40,
    },

    alphaxtec: {
      name: "AlphaXtec",
      logo: "/branding/alphaxtec/logo-light.png",
      primaryColor: "#2563eb",
      logoWidth: 140,
      logoHeight: 40,
    },
  };

  return config[key] ?? DEFAULT_BRANDING;
}