
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import tailwindcss from "@tailwindcss/vite";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import fs from "node:fs";
import path from "path";
import process from "node:process";

import { fileURLToPath } from "url";
import { checkViteEnv, formatEnvErrors } from "./scripts/checkViteEnv.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Fonts every page renders above the fold. The browser only finds them after
// it has downloaded and parsed the CSS; a preload starts them in parallel.
// Names are hashed at build time, so the tags are added from the final bundle.
const PRELOAD_FONTS = [/dm-sans-latin-opsz-normal.*\.woff2$/, /geist-latin-wght-normal.*\.woff2$/];

const preloadFonts = () => ({
  name: "preload-fonts",
  transformIndexHtml: {
    order: "post",
    handler(html, ctx) {
      if (!ctx.bundle) return html; // dev server: nothing hashed to point at
      return Object.keys(ctx.bundle)
        .filter((file) => PRELOAD_FONTS.some((re) => re.test(file)))
        .map((file) => ({
          tag: "link",
          attrs: { rel: "preload", href: `/${file}`, as: "font", type: "font/woff2", crossorigin: "" },
          injectTo: "head",
        }));
    },
  },
});

// Every page's first API call waits for this connection, so it opens with the HTML.
const preconnectApi = (apiUrl) => ({
  name: "preconnect-api",
  transformIndexHtml: () => (apiUrl ? [{ tag: "link", attrs: { rel: "preconnect", href: new URL(apiUrl).origin, crossorigin: "use-credentials" }, injectTo: "head" }] : []),
});

// `vite preview` answers every route with the home page's prerendered index.html.
// Vercel serves dist/<route>/index.html (cleanUrls) and rewrites the rest to /spa
// (vercel.json). Match it, or local Lighthouse runs measure the wrong HTML.
const previewLikeVercel = () => ({
  name: "preview-like-vercel",
  configurePreviewServer(server) {
    const outDir = path.resolve(__dirname, server.config.build.outDir);
    server.middlewares.use((req, _res, next) => {
      const [pathname, query = ""] = req.url.split("?");
      if (pathname === "/" || path.extname(pathname) || pathname.startsWith("/api/")) return next();
      const route = pathname.replace(/\/$/, "");
      const page = path.join(outDir, route, "index.html");
      const file = page.startsWith(outDir) && fs.existsSync(page) ? `${route}/index.html` : "/spa.html";
      req.url = `${file}${query && `?${query}`}`;
      next();
    });
  },
});

// package name -> vendor chunk. Everything else is split by Vite as usual.
const VENDOR_CHUNKS = {
  react: "vendor-react",
  "react-dom": "vendor-react",
  scheduler: "vendor-react",
  "react-router": "vendor-react",
  "react-router-dom": "vendor-react",
  "framer-motion": "vendor-motion",
  motion: "vendor-motion",
  "motion-dom": "vendor-motion",
  "motion-utils": "vendor-motion",
  "react-icons": "vendor-icons",
  sonner: "vendor-toast",
  "react-hook-form": "vendor-forms",
};

// A production build with a broken VITE_ variable would ship a bundle whose every
// request goes to the wrong place, so it fails here, before anything is bundled.
// `npm run build` runs vite twice (client, then the SSR prerender): both check, but
// only the client run prints warnings, so they appear once. Dev never fails.
function guardViteEnv({ command, mode, isSsrBuild }) {
  const { errors, warnings } = checkViteEnv(loadEnv(mode, process.cwd(), "VITE_"), { mode });
  const fatal = command === "build" ? errors : [];
  if (!isSsrBuild) for (const message of [...warnings, ...(command === "build" ? [] : errors)]) console.warn(`[env] ${message}`);
  if (fatal.length) throw new Error(formatEnvErrors(fatal, mode));
}

// Vercel sets VERCEL_GIT_COMMIT_SHA at build time; the API reports the same SHA
// from Render, so frontend and backend errors share one release in Sentry.
const RELEASE = process.env.VERCEL_GIT_COMMIT_SHA || "";

// Source maps are built and uploaded only when SENTRY_AUTH_TOKEN is set (Vercel),
// then deleted so they are never served. Without the token the build is unchanged.
const uploadSourceMaps = (isSsrBuild) => Boolean(process.env.SENTRY_AUTH_TOKEN) && !isSsrBuild;

export default defineConfig(({ command, mode, isSsrBuild }) => {
  guardViteEnv({ command, mode, isSsrBuild });
  const sourcemaps = uploadSourceMaps(isSsrBuild);
  return {
    plugins: [
      react(),
      tailwindcss(),
      preloadFonts(),
      previewLikeVercel(),
      preconnectApi(loadEnv(mode, process.cwd(), "VITE_").VITE_API_BASE_URL),
      sourcemaps &&
        sentryVitePlugin({
          org: "vahoha",
          project: "vahoha-web",
          url: "https://de.sentry.io",
          authToken: process.env.SENTRY_AUTH_TOKEN,
          release: RELEASE ? { name: RELEASE } : undefined,
          sourcemaps: { filesToDeleteAfterUpload: ["./dist/**/*.map"] },
          telemetry: false,
        }),
    ].filter(Boolean),
    define: {
      "import.meta.env.VITE_APP_VERSION": JSON.stringify(RELEASE),
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        "@shared": path.resolve(__dirname, "./shared"),
      },
    },
    // The challenge test runner worker loads sucrase on demand (TypeScript mode).
    // A dynamic import inside a worker needs ES output; the default (iife) cannot split code.
    worker: { format: "es" },
    build: {
      sourcemap: sourcemaps ? "hidden" : false,
      cssMinify: true,
      rollupOptions: {
        // Vendor splitting is client-only; the SSR prerender build keeps deps external.
        output: isSsrBuild ? {} : {
          // Function form, matched on the module's node_modules path: the object
          // form also pulls a package's shared deps into its chunk, which put
          // react/jsx-runtime in vendor-motion and made every page preload it.
          manualChunks(id) {
            const pkg = id.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1];
            if (!pkg) return undefined;
            return VENDOR_CHUNKS[pkg];
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  };
});
