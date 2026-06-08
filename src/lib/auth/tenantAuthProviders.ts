export type AuthProvider =
  | "none"
  | "local"
  | "microsoft"
  | "cognito"
  | "entra"
  | "select";

export const TENANT_AUTH_PROVIDERS: Readonly<
  Record<string, AuthProvider>
> = {
  demo: "none",
  armstrong: "cognito",
  alphaxtec: "cognito",
  infinix: "local",
  app: "local",
};
//added
const TENANT_COGNITO_ENABLED: Readonly<
  Record<string, boolean>
> = {
  armstrong: true,
  alphaxtec: true,
  infinix: true,
};

export function resolveAuthProviderForTenant(
  tenantId?: string | null
): AuthProvider {
  const normalizedTenantId = String(tenantId || "")
    .trim()
    .toLowerCase();

  if (!normalizedTenantId) {
    return "select";
  }

  return (
    TENANT_AUTH_PROVIDERS[normalizedTenantId] ??
    "select"
  );
}
export function tenantSupportsCognito(
  tenantId?: string | null
): boolean {
  const normalizedTenantId = String(tenantId || "")
    .trim()
    .toLowerCase();

  return (
    TENANT_COGNITO_ENABLED[
      normalizedTenantId
    ] === true
  );
}