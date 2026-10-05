const vars = {
  BRAINY_APP_URL: process.env.BRAINY_APP_URL,
  VITE_BRAINY_AUTH_REDIRECT_URL: process.env.VITE_BRAINY_AUTH_REDIRECT_URL,
};

function parseOwnedHttpsOrigin(name, raw) {
  const value = raw?.trim();
  if (!value) throw new Error(`${name} is required for a production Android release.`);

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid URL.`);
  }

  const isLovable =
    url.hostname === "lovable.app" || url.hostname.endsWith(".lovable.app");

  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    isLovable ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    url.port
  ) {
    throw new Error(
      `${name} must be an independent clean HTTPS origin with no path, port, query, fragment or credentials.`,
    );
  }

  return url.origin;
}

try {
  const appOrigin = parseOwnedHttpsOrigin("BRAINY_APP_URL", vars.BRAINY_APP_URL);
  const authOrigin = parseOwnedHttpsOrigin(
    "VITE_BRAINY_AUTH_REDIRECT_URL",
    vars.VITE_BRAINY_AUTH_REDIRECT_URL,
  );

  if (appOrigin !== authOrigin) {
    throw new Error(
      "BRAINY_APP_URL and VITE_BRAINY_AUTH_REDIRECT_URL must match for the production Android release.",
    );
  }

  console.log(`Android release origin validated: ${appOrigin}`);
} catch (error) {
  console.error(`::error::${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
