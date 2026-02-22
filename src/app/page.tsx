import PortalRoot, { type UiVariant } from "@/components/portal/PortalRoot";

type Params = {
  ui?: string; // legacy
  mode?: string; // investor
};

function toVariant(p?: Params): UiVariant {
  const mode = (p?.mode || "").toLowerCase();
  if (mode === "operational") return "workspace";
  if (mode === "conversational") return "classic";

  const ui = (p?.ui || "").toLowerCase();
  if (ui === "workspace") return "workspace";
  if (ui === "classic") return "classic";

  // ✅ Investor demo default:
  return "workspace";
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const params = await searchParams;

  const initialVariant: UiVariant = toVariant(params);

  return <PortalRoot initialVariant={initialVariant} />;
}