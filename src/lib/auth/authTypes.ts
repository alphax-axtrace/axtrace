export type SessionUser = {
  userId: string;
  email?: string | null;
  displayName?: string | null;
  tenantId?: string | null;
};

export type UserProfile = {
  userId: string;
  email?: string | null;
  displayName?: string | null;
  tenantId?: string | null;
  roles?: string[];
  permissions?: string[];
  modules?: string[];
};

export type GatewayBootstrapResponse = {
  ok: boolean;
  sessionUser?: SessionUser | null;
  userProfile?: UserProfile | null;
  reason?: string;
};