/** Supplied by Vite at build time; unit tests or isolated imports can omit it. */
export const CURRENT_BUILD_VERSION =
  typeof __BRAINY_BUILD_VERSION__ === "string" ? __BRAINY_BUILD_VERSION__ : "";

const VALID_BUILD_VERSION = /^[a-f0-9]{16}$/;

export function parsePublishedBuildVersion(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const version = (value as Record<string, unknown>).version;
  return typeof version === "string" && VALID_BUILD_VERSION.test(version)
    ? version
    : null;
}

/** Fail closed: server error pages or volatile ETag values must not show update UI. */
export function isNewBuildAvailable(current: string, remotePayload: unknown): boolean {
  const remote = parsePublishedBuildVersion(remotePayload);
  return VALID_BUILD_VERSION.test(current) && remote !== null && remote !== current;
}
