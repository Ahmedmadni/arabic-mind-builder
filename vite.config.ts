import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  vite: {
    plugins: [
      VitePWA({
        registerType: "autoUpdate",

        includeAssets: ["favicon.ico", "robots.txt", "apple-touch-icon.png"],

        manifest: {
          name: "Brainy Arabic Boost",
          short_name: "Brainy",
          description: "منصة تفاعلية لتطوير اللغة العربية والمهارات العقلية",

          start_url: "/",
          scope: "/",

          display: "standalone",
          orientation: "portrait-primary",

          theme_color: "#071426",
          background_color: "#020817",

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

          globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,avif,woff,woff2}"],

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
