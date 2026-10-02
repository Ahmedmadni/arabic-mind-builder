import type { CapacitorConfig } from "@capacitor/cli";
import { resolveAndroidHost } from "./src/lib/androidHost";

const config: CapacitorConfig = {
  appId: "com.ahmedelmadni.brainy",
  appName: "Brainy",
  webDir: "www",
  android: {
    allowMixedContent: false,
    // Keeps the native back button navigating web history instead of closing the app.
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: "https",
    // SSR currently needs an accessible HTTPS host. Release builds require an owned domain.
    url: resolveAndroidHost(process.env.BRAINY_APP_URL, process.env.BRAINY_RELEASE === "true"),
    cleartext: false,
    errorPath: "offline.html", // Local fallback when the hosted app is unreachable.
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: "#050b14",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
      splashImmersive: false,
    },
  },
};

export default config;
