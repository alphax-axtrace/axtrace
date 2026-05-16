import AvailabilityMobilePage from "@/components/portal/agents/workforceAvailability/sections/AvailabilityMobilePage";

type PageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function AvailabilityPage({
  params,
}: PageProps) {
  const { token } = await params;

  return <AvailabilityMobilePage token={token} />;
}