import AvailabilityMobilePage from "@/components/portal/agents/workforceAvailability/sections/AvailabilityMobilePage";

type PageProps = {
  params: Promise<{
    token: string;
  }>;
  searchParams: Promise<{
    lang?: string;
  }>;
};

export default async function AvailabilityPage({
  params,
  searchParams,
}: PageProps) {
  const { token } = await params;
  const { lang } = await searchParams;

  return (
    <AvailabilityMobilePage
      token={token}
      lang={lang}
    />
  );
}