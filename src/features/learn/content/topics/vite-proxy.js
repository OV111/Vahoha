// Same shape as node-config-env.js (learn_topics). Vite dev-server proxy for
// local full-stack development.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "vite-proxy",
  title: "Vite proxy: same-origin API calls in development",
  mystery: "App worked on localhost:5173; every fetch to localhost:5000 died with CORS — in production the same code worked because both shared one domain. What did the dev server lack?",
  minutes: 25,
  lang: "js",
  requires: ["cors", "http-basics"],

  shortAnswer:
    "In dev, the Vite server (port 5173) and Express API (port 5000) are different origins, so browser CORS rules apply. Vite's server.proxy forwards matching request paths to the API — the browser calls '/api/...' on :5173, Vite relays it to :5000, and the browser sees a same-origin response. No CORS headers needed in dev, and the code you ship is identical to production where a real reverse proxy does the same job.",

  ideas: [
    { id: "cors-dev", text: "Different ports = different origins → browser blocks cross-origin fetches without CORS headers" },
    { id: "proxy-config", text: "server.proxy in vite.config maps a path prefix (e.g. '/api') to the API target (http://localhost:5000)" },
    { id: "same-origin", text: "With the proxy, the browser only ever talks to :5173 — cookies, auth headers and CORS all behave like production" },
    { id: "ws-proxy", text: "WebSocket endpoints need ws: true in the proxy config or the upgrade fails" },
    { id: "prod-parity", text: "Dev proxy and prod reverse proxy (nginx/Vercel/Render) do the same job — configure both, keep them in sync" },
    { id: "env-target", text: "The proxy target can read env vars — point dev at staging APIs without code changes" },
  ],

  misconceptions: [
    {
      id: "cors-prod",
      belief: "If it needs CORS in dev, production needs it too",
      correction: "Production usually serves frontend and API behind one domain (or a CDN rewrite), so requests are same-origin and CORS never fires. The dev proxy recreates that same-origin setup locally.",
    },
    {
      id: "disable-cors",
      belief: "Just disable CORS in the browser / use a CORS-anywhere proxy",
      correction: "Disabling CORS hides real problems and breaks cookies/auth in ways that differ from production. Configure the dev proxy — it matches how prod actually works.",
    },
    {
      id: "proxy-is-api",
      belief: "The Vite proxy runs your Express code",
      correction: "It's a dumb HTTP forwarder — Express still runs on :5000. The proxy only relays requests/responses between browser and API.",
    },
    {
      id: "prefix-strip",
      belief: "The proxy changes your API routes",
      correction: "By default the path passes through unchanged — '/api/posts' arrives at Express as '/api/posts'. Use rewrite only if the API expects a different prefix.",
    },
  ],

  sections: [
    {
      id: "why",
      title: "Why dev needs a proxy at all",
      simpler:
        "Two shops on the same street but different addresses: the browser treats :5173 and :5000 as strangers and demands paperwork (CORS) for every visit. The proxy makes the API a back room of the frontend's own shop.",
      blocks: [
        text(
          "why-1",
          `Origins are scheme + host + port. \`localhost:5173\` (Vite) and \`localhost:5000\` (Express) are **different origins** — so a browser fetch from the app to the API is cross-origin and needs CORS approval.

In production this rarely matters: Vercel/nginx/Render typically serve the SPA and proxy \`/api\` to the backend under ONE domain — same-origin, no CORS.

The Vite dev server can do the same trick locally:

\`\`\`
Browser → http://localhost:5173/api/posts  (same origin as the app!)
              ↓ Vite proxy forwards
           http://localhost:5000/api/posts  (Express)
\`\`\`

Result: no CORS headers needed, cookies behave normally, and your frontend code uses relative \`/api/...\` URLs — identical to what production serves.`,
        ),
        {
          id: "why-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Origin check, simulated",
          source: `const app = { origin: "http://localhost:5173" };
const api = { origin: "http://localhost:5000" };

function isCrossOrigin(from, to) { return from !== to; }

console.log("direct call:", isCrossOrigin(app.origin, api.origin));
// with proxy the browser only ever talks to app.origin —
// the forward to api.origin happens server-side, invisible to CORS
console.log("via proxy:", isCrossOrigin(app.origin, app.origin));`,
          output: ["direct call: true", "via proxy: false"],
        },
        question(
          "q-origin",
          "cors-dev",
          "Why does localhost:5173 → localhost:5000 trigger CORS?",
          {
            port: "Different ports make different origins — the browser enforces same-origin policy",
            host: "localhost is treated as a remote host",
            https: "One uses HTTP and the other HTTPS",
          },
          "port",
          "Origin = scheme + host + port. :5173 and :5000 differ, so fetch is cross-origin.",
        ),
        question(
          "q-prod",
          "prod-parity",
          "Why does the same code work in production without CORS?",
          {
            proxy: "Production serves both behind one domain — requests are same-origin",
            cors: "Production disables CORS entirely",
            cdn: "CDN blocks the preflight",
          },
          "proxy",
          "A reverse proxy/CDN routes /api under the app's domain — same-origin, no CORS needed.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "proxy-config",
      title: "The proxy config",
      simpler:
        "It's a mail-forwarding rule: 'anything addressed to /api gets handed to the API's address.' Three lines in vite.config do it.",
      blocks: [
        text(
          "config-1",
          `In \`vite.config.js\`:

\`\`\`js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
\`\`\`

What each piece does:

- \`"/api"\` — the path prefix to intercept; everything starting with it forwards.
- \`target\` — where to send it (your Express server).
- \`changeOrigin\` — rewrites the Host header to the target's; needed when the API virtual-hosts or checks Host.
- Path passes through **unchanged** by default — Express still sees \`/api/posts\`.

For multiple services:

\`\`\`js
proxy: {
  "/api": { target: "http://localhost:5000", changeOrigin: true },
  "/ws":  { target: "ws://localhost:5000", ws: true },  // websockets!
}
\`\`\``,
        ),
        question(
          "q-path",
          "proxy-config",
          "Browser requests '/api/posts'. What path does Express receive?",
          {
            same: "/api/posts — the prefix passes through unchanged",
            strip: "/posts — proxy removes '/api'",
            full: "http://localhost:5000/api/posts",
          },
          "same",
          "Default proxying forwards the path verbatim; rewrite is opt-in if your API expects a different prefix.",
        ),
        question(
          "q-ws",
          "ws-proxy",
          "Socket.IO on the same Express server — what extra config does it need?",
          {
            ws: "A proxy entry with ws: true (and ws:// target)",
            none: "Nothing — it works automatically",
            cors: "CORS headers on the socket",
          },
          "ws",
          "WebSocket upgrades need explicit ws: true — plain HTTP proxying doesn't carry the upgrade handshake.",
          { difficulty: 2 },
        ),
        question(
          "q-config",
          "proxy-config",
          "What does the '/api' key in server.proxy actually match?",
          {
            prefix: "Any request path starting with '/api'",
            exact: "Only the exact path '/api'",
            host: "Requests to the host api.example.com",
          },
          "prefix",
          "The key is a path prefix — '/api/posts', '/api/users' all forward to the target.",
        ),
        {
          id: "config-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Prefix matching decides what forwards",
          source: `const proxy = { "/api": "http://localhost:5000" };

function forwards(path) {
  return Object.keys(proxy).some((p) => path.startsWith(p));
}

for (const p of ["/api/posts", "/api", "/apix", "/posts", "/health"])
  console.log(p, "->", forwards(p) ? "API" : "app");`,
          output: [
            "/api/posts -> API",
            "/api -> API",
            "/apix -> API",
            "/posts -> app",
            "/health -> app",
          ],
        },
        realCase(
          "config-case",
          "The /apix that hit the API",
          "A team proxied '/api' but their frontend also served a static route '/apix/report'. Every visit to that page got forwarded to Express — which 404'd — instead of serving the static file.",
          "One internal page was permanently broken in dev.",
          "Proxy keys are plain string prefixes — '/apix' starts with '/api' so it matched.",
          "Renamed the static route and switched the proxy key to a more specific prefix; also noted the gotcha for future route naming.",
        ),
      ],
    },
    {
      id: "usage",
      title: "Using it from the app",
      simpler:
        "Your fetch calls look exactly like production: relative '/api/...' paths. The proxy is invisible — that's the point.",
      blocks: [
        text(
          "usage-1",
          `With the proxy configured, the frontend uses plain relative URLs:

\`\`\`js
// Works in dev (via proxy) AND prod (via the real reverse proxy)
const res = await fetch("/api/posts");
const res2 = await api.get("/api/users/me"); // axios baseURL can be ''
\`\`\`

For Axios, set \`baseURL: ""\` or omit it — relative paths resolve against the page origin (:5173 in dev, your domain in prod), and the proxy/reverse-proxy handles the rest.

Env-driven targets for non-local APIs:

\`\`\`js
proxy: {
  "/api": {
    target: process.env.API_TARGET || "http://localhost:5000",
    changeOrigin: true,
  },
}
\`\`\`

Point \`API_TARGET\` at staging to develop against real data — no code changes, no CORS config on the API.`,
        ),
        question(
          "q-relative",
          "same-origin",
          "With the proxy, what should api call URLs look like?",
          {
            rel: "Relative paths like '/api/posts' — same as production",
            abs: "Absolute 'http://localhost:5000/api/posts'",
            env: "Hardcoded per-environment URLs",
          },
          "rel",
          "Relative URLs work in dev (proxy) and prod (reverse proxy) identically — no env-specific code.",
        ),
        question(
          "q-env",
          "env-target",
          "How do you point the dev proxy at a staging API without code changes?",
          {
            env: "Read the target from an env var: process.env.API_TARGET || localhost",
            edit: "Edit vite.config each time",
            flag: "Pass a CLI flag every run",
          },
          "env",
          "vite.config runs in Node — process.env works there, so the target can come from your shell/.env.",
        ),
        realCase(
          "usage-case",
          "The env var that broke staging",
          "A team used VITE_API_URL=http://localhost:5000 in dev and forgot to set it in staging builds — the deployed app tried to call localhost from users' browsers.",
          "Staging API calls all failed; only local dev worked.",
          "Environment-specific absolute URLs baked into the bundle — dev and prod diverged.",
          "Switched to relative /api paths + dev proxy; production's reverse proxy handles routing, and no env var can be forgotten.",
        ),
      ],
    },
    {
      id: "debug",
      title: "When it doesn't work",
      simpler:
        "The proxy is three lines but three things commonly break it: wrong prefix, missing ws flag, or the API not actually listening where you pointed.",
      blocks: [
        text(
          "debug-1",
          `Checklist when proxied calls fail:

1. **Prefix mismatch** — proxy key \`"/api"\` only matches paths starting \`/api\`. A call to \`/posts\` bypasses it entirely.
2. **API down** — verify \`curl http://localhost:5000/api/health\` answers before blaming the proxy.
3. **WebSockets** — need \`ws: true\` and a \`ws://\` target.
4. **Path the API expects** — if Express mounts routes at \`/posts\` not \`/api/posts\`, add \`rewrite: (p) => p.replace(/^\\/api/, "")\`.
5. **Restart Vite** — proxy config is read at server start; edits need a restart (not HMR).`,
        ),
        question(
          "q-rewrite",
          "proxy-config",
          "Express mounts posts at '/posts' but the frontend calls '/api/posts'. Fix?",
          {
            rewrite: "Add rewrite: (p) => p.replace(/^\\/api/, '') to strip the prefix",
            move: "Move Express routes under /api",
            cors: "Enable CORS on Express",
          },
          "rewrite",
          "rewrite transforms the path before forwarding — strip '/api' so Express sees '/posts'. Alternatively mount Express under /api consistently.",
          { difficulty: 3 },
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Local dev with separate Vite (:5173) and Express (:5000) ports",
      "Avoiding CORS config on the API for development",
      "Keeping frontend URLs relative ('/api/...') identical to production",
      "Proxying websockets with ws: true",
    ],
    avoid: [
      "Disabling browser CORS or using public CORS proxies",
      "Hardcoding http://localhost:5000 in frontend code or VITE_ vars",
      "Expecting proxy edits to hot-reload — restart the dev server",
    ],
  },

  explain: {
    prompt: "How does the Vite dev proxy let your frontend call the API without CORS?",
    modelAnswer:
      "localhost:5173 and localhost:5000 are different origins (port differs), so browser fetches between them are cross-origin and need CORS headers. In production this rarely matters because a reverse proxy or CDN serves /api under the app's domain — same-origin. Vite's server.proxy recreates that locally: configure server.proxy with '/api' → { target: 'http://localhost:5000', changeOrigin: true } and the browser calls relative '/api/...' paths on :5173; Vite forwards them server-side to Express, so the browser only ever sees same-origin responses — no CORS, cookies and auth headers work normally. Paths pass through unchanged by default (add rewrite to strip prefixes), websockets need ws: true, and the target can come from env vars for staging APIs. The payoff: frontend code uses identical relative URLs in dev and prod, and no environment-specific API URL can be forgotten in a build.",
  },

  reviewQuestions: [
    reviewQuestion("r-origin", "cors-dev", "Why CORS in dev but not prod?", { port: "Different ports = different origins in dev; prod serves both under one domain", cors: "Prod disables CORS", bug: "It's a dev bug" }, "port", "The dev proxy recreates prod's same-origin setup."),
    reviewQuestion("r-config", "proxy-config", "The minimal proxy config needs…", { key: "A path prefix key + target + changeOrigin", cors: "CORS headers", rewrite: "Always a rewrite" }, "key", "'/api': { target, changeOrigin: true } is the core."),
    reviewQuestion("r-path", "proxy-config", "Does '/api' get stripped before Express?", { no: "No — path passes through unchanged by default", yes: "Yes, always", auto: "Only for GET" }, "no", "rewrite is opt-in."),
    reviewQuestion("r-ws", "ws-proxy", "WebSockets through the proxy need…", { ws: "ws: true and a ws:// target", none: "Nothing", cors: "CORS on the socket" }, "ws", "Upgrade handshakes need explicit proxying."),
    reviewQuestion("r-url", "same-origin", "Frontend API calls should be…", { rel: "Relative '/api/...' paths", abs: "Absolute localhost URLs", env: "Per-env hardcoded URLs" }, "rel", "Relative paths work identically in dev and prod."),
  ],

  summary: [
    "Different ports = different origins → dev fetches need CORS",
    "server.proxy '/api' → target forwards requests server-side; browser stays same-origin",
    "Paths pass through unchanged; rewrite strips prefixes if needed",
    "WebSockets need ws: true; restart Vite after config edits",
    "Use relative '/api' URLs — identical to production's reverse proxy",
  ],

  sources: [
    { label: "Vite — Server Options (proxy)", url: "https://vite.dev/config/server-options" },
    { label: "Vite — Server Middleware Mode", url: "https://vite.dev/guide/api-javascript" },
    { label: "MDN — CORS", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS" },
  ],
};
