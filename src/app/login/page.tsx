import { resolveRequestContext } from "@/lib/auth/resolveRequestContext";
import LoginPageClient from "./LoginPageClient";

export default async function Page() {
  const context = await resolveRequestContext();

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