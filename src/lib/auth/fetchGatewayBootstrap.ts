import { buildAuthApiUrl } from "./buildAuthApiUrl";
import type { GatewayBootstrapResponse } from "./authTypes";

export async function fetchGatewayBootstrap(
  accessToken: string
): Promise<GatewayBootstrapResponse> {
  const res = await fetch(buildAuthApiUrl("/auth/login/bootstrap"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
    body: JSON.stringify({}),
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(
      data?.reason ||
        data?.message ||
        "Failed to fetch gateway login bootstrap"
    );
  }

  return data as GatewayBootstrapResponse;
}