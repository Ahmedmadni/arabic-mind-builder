import { GENERATED_BUILD_VERSION } from "./generatedBuildId";

/** Generated during Vite build; the checked-in placeholder stays empty for tests. */
export const CURRENT_BUILD_VERSION = GENERATED_BUILD_VERSION;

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
