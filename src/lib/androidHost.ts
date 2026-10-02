/** Android's SSR shell currently needs a published HTTPS app origin. */
const legacyTestOrigin = "https://brainy-arabic-boost.lovable.app";

/**
 * Builds remain compatible with the existing hosted test deployment. However,
 * a signed production release MUST choose an owned HTTPS domain explicitly,
 * rather than shipping a third-party preview URL or leaking credentials.
 */
export function resolveAndroidHost(envUrl?: string, release = false): string {
  const candidate = envUrl?.trim() || legacyTestOrigin;
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("BRAINY_APP_URL must be a valid HTTPS origin.");
  }
  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.port
  ) {
    throw new Error("BRAINY_APP_URL must be a clean HTTPS origin with no path, port, query or credentials.");
  }
  if (release && (!envUrl?.trim() || url.hostname === "lovable.app" || url.hostname.endsWith(".lovable.app"))) {
    throw new Error("Android release requires BRAINY_APP_URL on an independent, verified HTTPS domain.");
  }
  return url.origin;
}
