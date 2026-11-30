// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";

type Match = { request: Request; url: URL; sameOrigin: boolean };

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      // Offline support. The worker is registered only by src/lib/pwa-register.ts.
      VitePWA({
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        outDir: "dist/client",
        filename: "sw.js",
        manifest: false,
        workbox: {
          navigateFallback: null,
          globPatterns: ["**/*.{js,css,svg,png,webmanifest,woff2}"],
          runtimeCaching: [
            {
              urlPattern: ({ request, url, sameOrigin }: Match) =>
                sameOrigin &&
                request.mode === "navigate" &&
                url.pathname === "/" &&
                !url.pathname.startsWith("/~oauth"),
              handler: "NetworkFirst",
              options: { networkTimeoutSeconds: 3, matchOptions: { ignoreSearch: true } },
            },
            {
              urlPattern: ({ url, sameOrigin }: Match) =>
                sameOrigin &&
                /^\/assets\/[^/]+-[\w-]+\.(?:js|css|woff2|png|svg|webp)$/.test(url.pathname),
              handler: "CacheFirst",
              options: { cacheName: "built-assets" },
            },
            {
              urlPattern: ({ url, sameOrigin }: Match) =>
                sameOrigin &&
                (url.pathname.startsWith("/api/covers/") || url.pathname.startsWith("/__l5e/")),
              handler: "StaleWhileRevalidate",
              options: { cacheName: "book-covers", expiration: { maxEntries: 400 } },
            },
            {
              urlPattern: ({ url }: Match) =>
                url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com",
              handler: "StaleWhileRevalidate",
              options: { cacheName: "fonts", expiration: { maxEntries: 30 } },
            },
          ],
        },
      }),
    ],
  },
});
