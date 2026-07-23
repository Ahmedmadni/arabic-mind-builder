// @Lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).

import { defineConfig } from "@Lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  vite: {
    plugins: [
      VitePWA({
        registerType: "autoUpdate",

        includeAssets: [
          "favicon.ico",
          "robots.txt",
          "apple-touch-icon.png",
        ],

        manifest: {
          name: "Arabic Mind Builder",
          short_name: "Mind Builder",

          description: "Arabic Mind Builder",

          start_url: "/",
          scope: "/",

          display: "standalone",
          orientation: "portrait-primary",

          theme_color: "#0b0b0f",
          background_color: "#0b0b0f",

          lang: "ar",
          dir: "rtl",

          icons: [
            {
              src: "/pwa-192x192.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "any maskable",
            },
            {
              src: "/pwa-512x512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any maskable",
            },
          ],
        },

        workbox: {
          cleanupOutdatedCaches: true,

          navigateFallback: "/",

          globPatterns: [
            "**/*.{js,css,html,ico,png,svg,webp,avif,woff,woff2}",
          ],

          navigateFallbackDenylist: [/^\/api\//],

          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,

              handler: "CacheFirst",

              options: {
                cacheName: "google-fonts",

                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },

                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },

        devOptions: {
          enabled: true,
        },
      }),
    ],
  },

  tanstackStart: {
    server: {
      entry: "server",
    },
  },
});