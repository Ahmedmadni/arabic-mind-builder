const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Resolve the public callback origin used by email confirmation and OAuth.
 *
 * Production can provide VITE_BRAINY_AUTH_REDIRECT_URL so Android/web auth
 * callbacks no longer depend on whichever host happens to render the page.
 * The value is intentionally restricted to a clean origin to avoid leaking
 * auth material through paths, query strings, fragments, or embedded creds.
 */
export function resolveAuthRedirect(
  configuredUrl: string | undefined,
  currentOrigin: string,
): string {
  const candidate = configuredUrl?.trim() || currentOrigin.trim();
  let url: URL;

  try {
    url = new URL(candidate);
  } catch {
    throw new Error("Brainy auth redirect must be a valid URL.");
  }

  const isLocalDev = url.protocol === "http:" && localHosts.has(url.hostname);
  if (url.protocol !== "https:" && !isLocalDev) {
    throw new Error("Brainy auth redirect must use HTTPS outside local development.");
  }

  if (
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("Brainy auth redirect must be a clean origin with no path, query, fragment or credentials.");
  }

  return url.origin;
}
