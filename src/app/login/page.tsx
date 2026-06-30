import { resolveRequestContext } from "@/lib/auth/resolveRequestContext";
import LoginPageClient from "./LoginPageClient";

type PageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const resolvedSearchParams = (await searchParams) || {};

  const context = await resolveRequestContext({
    searchParams: resolvedSearchParams,
  });

  return (
    <LoginPageClient
      host={context.host}
      env={context.env}
      authProvider={context.authProvider}
      hostTenantId={context.hostTenantId}
      sharedPortal={context.sharedPortal}
    />
  );
}
