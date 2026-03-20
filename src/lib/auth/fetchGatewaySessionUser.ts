import { fetchGatewayBootstrap } from "./fetchGatewayBootstrap";
import type { SessionUser } from "./authTypes";

export async function fetchGatewaySessionUser(
  accessToken: string
): Promise<SessionUser | null> {
  const data = await fetchGatewayBootstrap(accessToken);
  return data.sessionUser ?? null;
}