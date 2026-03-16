import { fetchGatewayBootstrap } from "./fetchGatewayBootstrap";
import type { UserProfile } from "./authTypes";

export async function fetchGatewayUserProfile(
  accessToken: string
): Promise<UserProfile | null> {
  const data = await fetchGatewayBootstrap(accessToken);
  return data.userProfile ?? null;
}