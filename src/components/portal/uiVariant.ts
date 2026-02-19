export type UiVariant = "classic" | "workspace";

export function resolveUiVariant(): UiVariant {
  if (typeof window !== "undefined") {
    const sp = new URLSearchParams(window.location.search);
    const u = sp.get("ui");
    if (u === "classic" || u === "workspace") return u;

    const saved = window.localStorage.getItem("ax_ui");
    if (saved === "classic" || saved === "workspace") return saved;
  }

  const env = process.env.NEXT_PUBLIC_UI_VARIANT;
  if (env === "classic" || env === "workspace") return env;

  return "classic";
}

export function setUiVariant(next: UiVariant) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("ax_ui", next);

  const url = new URL(window.location.href);
  url.searchParams.set("ui", next);
  window.history.replaceState({}, "", url.toString());
}
