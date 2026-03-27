import type { ActiveTab, ThemePref } from "./settings.types";

type SessionShape = {
  tenantId?: string;
  tenant?: string;
  env?: string;
  environment?: string;
};

export function applyThemePref(pref: ThemePref) {
  localStorage.setItem("ax_theme", pref);

  const mode =
    pref === "light" || pref === "dark"
      ? pref
      : (window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ?? false)
        ? "dark"
        : "light";

  document.documentElement.setAttribute("data-theme", mode);
}

export function readSessionTenantInfo(): {
  tenantLabel: string;
  environmentLabel: string | null;
} {
  try {
    const raw = localStorage.getItem("ax_session");
    if (!raw) {
      return {
        tenantLabel: "",
        environmentLabel: null,
      };
    }

    const parsed = JSON.parse(raw) as SessionShape;

    const tenantLabel =
      typeof parsed.tenantId === "string" && parsed.tenantId.trim().length > 0
        ? parsed.tenantId.trim()
        : typeof parsed.tenant === "string" && parsed.tenant.trim().length > 0
          ? parsed.tenant.trim()
          : "";

    const environmentLabel =
      typeof parsed.env === "string" && parsed.env.trim().length > 0
        ? parsed.env.trim()
        : typeof parsed.environment === "string" &&
            parsed.environment.trim().length > 0
          ? parsed.environment.trim()
          : null;

    return {
      tenantLabel,
      environmentLabel,
    };
  } catch {
    return {
      tenantLabel: "",
      environmentLabel: null,
    };
  }
}

export function isSettingsTab(tab: ActiveTab): boolean {
  return tab === "Settings";
}

export function isAccountTab(tab: ActiveTab): boolean {
  return tab === "Account";
}