export function buildAuthApiUrl(path: string): string {
  const base = process.env.AUTH_GATEWAY_BASE_URL?.trim() || "";
  if (!base) {
    throw new Error("Missing AUTH_GATEWAY_BASE_URL");
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalizedPath}`;
}