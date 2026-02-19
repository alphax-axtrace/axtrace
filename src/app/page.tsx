import PortalRoot, { type UiVariant } from "@/components/portal/PortalRoot";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ui?: string }>;
}) {
  const params = await searchParams;

  const initialVariant: UiVariant =
    params?.ui === "workspace" ? "workspace" : "classic";

  return <PortalRoot initialVariant={initialVariant} />;
}
