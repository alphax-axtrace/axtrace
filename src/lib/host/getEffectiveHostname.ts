import { headers } from "next/headers";

type GetEffectiveHostnameInput = {
  requestedHost?: string | null;
  devHost?: string | null;
};

function normalizeHost(value?: string | null): string {
  return (value || "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/:\d+$/, "");
}

function isLocalHost(host: string): boolean {
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0"
  );
}

export function getEffectiveHostname(input: GetEffectiveHostnameInput): string {
  const requestedHost = normalizeHost(input.requestedHost);
  const devHost = normalizeHost(input.devHost);

  const allowDevHostOverride =
    process.env.NODE_ENV !== "production" &&
    isLocalHost(requestedHost) &&
    !!devHost;

  return allowDevHostOverride ? devHost : requestedHost;
}

export async function getRequestHostnameFromHeaders(): Promise<string> {
  const h = await headers();
  const host =
    h.get("x-forwarded-host") ||
    h.get("host") ||
    "localhost";

  return normalizeHost(host);
}