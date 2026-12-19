// Same shape as db-connections.js (learn_topics). Deployment platform choices
// for the MERN frontend (Vercel) and API (Railway/Render).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "deploy-platforms",
  title: "Deploy platforms: Vercel for frontend, Railway/Render for API",
  mystery: "The 'deploy' was a teammate SCPing files to a VPS at 2am before a demo — no rollback, no env parity, and the API crashed on restart because nobody remembered the startup command.",
  minutes: 30,
  lang: "js",
  requires: ["docker-images"],

  shortAnswer:
    "Deploy platforms automate build → deploy → rollback. Vercel hosts the React SPA: connect the repo, it builds on push, serves preview URLs per PR, and injects VITE_* env vars at build time. Railway/Render host the Express API: connect the repo, they detect Node, run npm install + start, provide managed env vars, and restart on crash. The split matters — frontend is static files (CDN), API is a long-running process (needs a server).",

  ideas: [
    { id: "vercel-spa", text: "Vercel serves the built SPA as static files on a CDN — push to master = production deploy, PRs get preview URLs" },
    { id: "railway-api", text: "Railway/Render run your Node process as a service — they handle build, start command, restarts, and managed env vars" },
    { id: "env-vars", text: "Platform env vars replace .env files — set them in the dashboard, they inject at build (VITE_*) or runtime (API)" },
    { id: "preview-deploys", text: "PR preview deployments let you test the real app before merge — Vercel does this automatically per branch" },
    { id: "health-restart", text: "Platforms restart crashed processes and health-check them — your app needs a /health endpoint and a correct start command" },
    { id: "static-vs-server", text: "Frontend = static files (CDN, instant, global); API = long-running process (needs compute, env vars, restart policy)" },
  ],

  misconceptions: [
    {
      id: "one-platform",
      belief: "Deploy the whole MERN app to one platform",
      correction: "The frontend is static files — a CDN (Vercel/Netlify) serves them globally for free. The API is a Node process needing compute, env vars, restarts — a different beast (Railway/Render/Fly). Splitting is standard and cheaper.",
    },
    {
      id: "env-in-code",
      belief: "Put production env vars in the repo or a .env file deployed with the code",
      correction: "Platforms have managed env var stores — set them in the dashboard per environment. Committing .env leaks secrets; the platform injects them at runtime/build.",
    },
    {
      id: "build-local",
      belief: "Build locally and upload the dist/ folder — simpler than connecting the repo",
      correction: "Manual uploads lose preview deploys, rollback, env parity, and CI integration. Connect the repo — every push deploys automatically with the right env vars.",
    },
    {
      id: "api-on-vercel",
      belief: "Vercel can host the Express API too — one platform for everything",
      correction: "Vercel serverless functions aren't a good fit for a long-running Express+Socket.IO+worker app — WebSockets and background jobs need a persistent process (Railway/Render).",
    },
  ],

  sections: [
    {
      id: "vercel",
      title: "Vercel: the frontend CDN",
      simpler:
        "Vercel is a publishing house for your built files — you give it the repo, it builds the React app and puts the static output on a global CDN. Every push is a new edition; every PR gets a preview copy.",
      blocks: [
        text(
          "vercel-1",
          `Vercel deploys the **built SPA** — it runs \`npm run build\` and serves \`dist/\` as static files:

1. Connect the GitHub repo in the Vercel dashboard
2. Set build command (\`npm run build\`) and output dir (\`dist\`)
3. Add env vars — \`VITE_API_URL\` etc. — in project settings
4. Every push to master deploys production; every PR gets a **preview URL**

What you get:

- **Preview deployments** — \`your-app-git-branch.vercel.app\` per PR, real URL to test before merge
- **Instant rollback** — redeploy any previous deployment in one click
- **Edge CDN** — static files served globally, fast everywhere
- **Analytics/headers** — built-in Web Vitals, custom headers config

The catch: Vercel serves **static files only**. Your Express API doesn't belong here — it needs a persistent process.`,
        ),
        question(
          "q-preview",
          "preview-deploys",
          "What does a Vercel preview deployment give you?",
          {
            pr: "A real URL for the PR branch — test the actual app before merging",
            local: "A local dev server",
            mock: "A mocked API",
          },
          "pr",
          "Every branch/PR gets its own deployment URL — reviewers test the real thing, not screenshots.",
        ),
        {
          id: "vercel-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What the browser actually receives",
          source: `// After Vercel builds, the browser gets static files —
// the API URL was baked in at BUILD time from VITE_API_URL
const bundle = {
  apiUrl: "https://api.railway.app", // from VITE_API_URL at build
  // NOTE: this is PUBLIC — view-source shows it to everyone
};

// The browser calls it directly — cross-origin, needs CORS on the API
fetch(bundle.apiUrl + "/api/posts");
console.log("browser calls:", bundle.apiUrl + "/api/posts");`,
          output: ['browser calls: https://api.railway.app/api/posts'],
        },
        question(
          "q-static",
          "static-vs-server",
          "Why can't Vercel host your Express + Socket.IO API?",
          {
            ws: "Serverless functions aren't persistent processes — WebSockets and background workers need a long-running server",
            node: "Vercel doesn't support Node",
            size: "The API is too big",
          },
          "ws",
          "Vercel functions are ephemeral/serverless — Socket.IO, BullMQ workers, and persistent connections need Railway/Render/Fly.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "api",
      title: "Railway/Render: the API service",
      simpler:
        "Railway/Render is a landlord for your Node process — it gives the app a computer, feeds it env vars, restarts it when it crashes, and gives it a public URL. You just connect the repo.",
      blocks: [
        text(
          "api-1",
          `Deploying Express to Railway or Render:

1. **Connect the repo** — platform detects Node, reads package.json
2. **Set the start command** — \`npm start\` or \`node server.js\` (must bind \`process.env.PORT\`, not hardcode 5000)
3. **Add env vars** in the dashboard — \`MONGODB_URI\`, \`JWT_SECRET\`, \`CLIENT_URL\` for CORS
4. **Deploy** — platform builds, runs, assigns a public URL like \`api.up.railway.app\`

Critical details:

- **\`process.env.PORT\`** — platforms inject the port; hardcoding 5000 fails. \`app.listen(process.env.PORT || 5000)\`
- **\`/health\` endpoint** — platforms health-check; a dead endpoint = failed deploys/restarts
- **MongoDB Atlas** — separate service; whitelist the platform's IPs or use 0.0.0.0/0 with strong auth
- **Managed env vars** — set per environment (dev/staging/prod) in the dashboard, never in code

Render has a free tier (sleeps on idle); Railway bills per usage but no sleep. Both work for a MERN API.`,
        ),
        {
          id: "api-code",
          type: "code",
          lang: "js",
          runnable: false,
          caption: "The two lines that make or break a deploy",
          source: `// server.js — must bind the injected port
const PORT = process.env.PORT || 5000; // platform sets PORT
app.listen(PORT, () => console.log(\`API on \${PORT}\`));

// and a health endpoint for platform checks
app.get("/health", (req, res) => res.json({ ok: true, uptime: process.uptime() }));`,
        },
        question(
          "q-port",
          "railway-api",
          "Why must the API listen on process.env.PORT, not hardcode 5000?",
          {
            inject: "Platforms assign the port dynamically — hardcoding fails or collides",
            style: "It's just convention",
            firewall: "Port 5000 is firewalled",
          },
          "inject",
          "Railway/Render inject PORT at runtime — your app must bind it or the platform can't route traffic to it.",
        ),
        question(
          "q-health",
          "health-restart",
          "What does a /health endpoint do for deployment?",
          {
            check: "Platforms ping it to verify the app is alive — drives restart decisions and deploy health",
            metric: "It tracks performance",
            auth: "It authenticates requests",
          },
          "check",
          "Orchestrators health-check the endpoint — a failing /health triggers restart; a missing one means blind deploys.",
        ),
        realCase(
          "api-case",
          "The deploy that 502'd for an hour",
          "An Express app hardcoded app.listen(5000). Railway assigned PORT=8080 and routed traffic there — nothing was listening, so every request 502'd until someone noticed.",
          "Production API down for an hour after 'successful' deploy.",
          "The app ignored the injected PORT env var — bound a fixed port the platform didn't route to.",
          "Changed to app.listen(process.env.PORT || 5000) and added /health — deploys went green immediately.",
        ),
      ],
    },
    {
      id: "env",
      title: "Environment variables on platforms",
      simpler:
        "Platform env vars are the safe deposit box — you put secrets in the dashboard once, the platform hands them to the right build/runtime, and they never touch the repo or the image.",
      blocks: [
        text(
          "env-1",
          `Each platform has an env var store per environment:

\`\`\`
Vercel (frontend):
  VITE_API_URL=https://api.railway.app
  VITE_POSTHOG_KEY=phc_...
  → injected at BUILD time, baked into the JS bundle

Railway (API):
  MONGODB_URI=mongodb+srv://...
  JWT_SECRET=...
  CLIENT_URL=https://app.vercel.app  (for CORS)
  → injected at RUNTIME, never in the bundle
\`\`\`

Rules that matter:

- **\`VITE_*\` = public** — anything with that prefix ships to browsers. Never put secrets there.
- **API secrets stay server-side** — \`JWT_SECRET\`, \`MONGODB_URI\` live only in the API platform's env store.
- **CORS needs the frontend URL** — \`CLIENT_URL\` on the API must match the Vercel domain, or browser calls get blocked.
- **Per-environment values** — preview deploys can point at a staging API; production points at prod.

The flow: Vercel build bakes \`VITE_API_URL\` → browser calls that URL → Railway injects \`CLIENT_URL\` for CORS → API answers. Both sides configured, zero secrets in code.`,
        ),
        question(
          "q-vite-public",
          "env-vars",
          "Why can't you put JWT_SECRET in a VITE_ env var on Vercel?",
          {
            public: "VITE_* vars are inlined into the public JS bundle — anyone can read them",
            slow: "It slows the build",
            cors: "It breaks CORS",
          },
          "public",
          "Vite exposes all VITE_* vars to the browser bundle — secrets there are public. API secrets belong in the API platform's env store.",
          { difficulty: 2 },
        ),
        question(
          "q-cors-url",
          "env-vars",
          "The API's CORS rejects requests from the Vercel frontend. Most likely cause?",
          {
            clienturl: "CLIENT_URL env var on the API doesn't match the Vercel domain",
            vite: "VITE_API_URL is wrong",
            port: "The API is on the wrong port",
          },
          "clienturl",
          "CORS checks the Origin header against the allowlist — CLIENT_URL must include the deployed frontend domain.",
        ),
        {
          id: "env-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Where each env var lives",
          source: `// Frontend (Vercel) — VITE_* baked at BUILD time, public
const viteEnv = { VITE_API_URL: "https://api.railway.app" };

// API (Railway) — runtime env, server-side only, never in bundle
// (injected by the platform at container start, not readable by browsers)
const apiEnv = {
  MONGODB_URI: "set in Railway dashboard",
  JWT_SECRET: "set in Railway dashboard",
  CLIENT_URL: "https://app.vercel.app", // CORS allowlist
};

console.log("public bundle sees:", Object.keys(viteEnv));
console.log("API secrets in bundle?", "never — server-side only");`,
          output: [
            "public bundle sees: [ 'VITE_API_URL' ]",
            "API secrets in bundle? never — server-side only",
          ],
        },
      ],
    },
    {
      id: "workflow",
      title: "The deploy workflow end-to-end",
      simpler:
        "Push to master → Vercel builds frontend, Railway rebuilds API → both go live with their env vars → PRs get previews. You configure once; the platforms handle every push after.",
      blocks: [
        text(
          "workflow-1",
          `The standard MERN deploy pipeline:

\`\`\`
Push to master
  ├─ Vercel: npm run build → deploy dist/ to CDN → app.yourdomain.com
  └─ Railway: npm install → npm start → api.yourdomain.com

Push to feature branch / open PR
  └─ Vercel: preview deploy → branch-xyz.vercel.app (test before merge)
\`\`\`

What 'configured once' means:

- **Vercel**: repo connected, build cmd + output dir set, \`VITE_*\` vars added, custom domain pointed
- **Railway**: repo connected, start cmd correct, all API env vars set, \`/health\` endpoint exists
- **MongoDB Atlas**: IP allowlist includes Railway's outbound IPs (or 0.0.0.0/0 with strong creds)
- **DNS**: \`app.domain.com\` → Vercel, \`api.domain.com\` → Railway

After setup, every push deploys automatically — no SSH, no FTP, no 'did you restart the server?'. Rollback = redeploy previous version in the dashboard.`,
        ),
        realCase(
          "workflow-case",
          "The CORS error only in production",
          "The API worked locally (proxy) and in staging, but production browser calls failed CORS — CLIENT_URL was set to localhost:5173 instead of the Vercel domain.",
          "All API calls from the live site failed; looked like an API outage but was a config mismatch.",
          "Environment-specific config drift — local/staging had the right CLIENT_URL, production didn't.",
          "Set CLIENT_URL=https://app.domain.com in Railway production env; added a deploy checklist so env vars are verified per environment.",
        ),
        question(
          "q-flow",
          "vercel-spa",
          "After initial setup, what triggers a production deploy?",
          {
            push: "Pushing to the connected branch (master/main) — platforms detect and deploy automatically",
            manual: "Manually uploading files each time",
            cron: "A scheduled job",
          },
          "push",
          "Git-connected platforms watch the repo — push to master = build + deploy, no manual step.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Vercel for the React SPA — preview deploys per PR, CDN hosting",
      "Railway/Render for the Express API — persistent process, managed env vars",
      "Platform env var stores per environment; VITE_* for public, secrets server-side",
      "process.env.PORT + /health endpoint so platforms can route and verify",
    ],
    avoid: [
      "Secrets in VITE_* vars or committed .env files",
      "Hardcoding ports — platforms inject PORT dynamically",
      "One platform for everything — static frontend and long-running API have different needs",
      "Manual file uploads — lose previews, rollback, env parity",
    ],
  },

  explain: {
    prompt: "How do you deploy a MERN app's frontend and API?",
    modelAnswer:
      "Split the deploy: the React frontend is static files served by a CDN — Vercel is the standard choice, connecting the repo gives automatic builds on push, preview URLs per PR, instant rollback, and edge caching. The Express API is a long-running Node process needing compute, env vars, and restarts — Railway or Render handle this: connect the repo, set the start command, add env vars in the dashboard, and they assign a public URL. Critical details: the API must listen on process.env.PORT (platforms inject it dynamically) and expose /health for platform health checks. Environment variables live in each platform's dashboard per environment — VITE_* vars bake into the frontend bundle at build (public only, never secrets), while API secrets (JWT_SECRET, MONGODB_URI) stay server-side at runtime. CORS needs CLIENT_URL on the API matching the deployed frontend domain. After one-time setup, every push to master deploys both automatically; PRs get Vercel preview URLs for pre-merge testing.",
  },

  reviewQuestions: [
    reviewQuestion("r-split", "static-vs-server", "Why split frontend and API deploys?", { types: "Static SPA → CDN; long-running API → process host", one: "One platform does both", cost: "It's cheaper only" }, "types", "Different workload shapes need different platforms."),
    reviewQuestion("r-preview", "preview-deploys", "Vercel preview deployments give…", { url: "A real URL per PR for pre-merge testing", local: "Local dev", mock: "Mocked API" }, "url", "Every branch gets a deployed preview."),
    reviewQuestion("r-port", "railway-api", "API must listen on…", { port: "process.env.PORT — injected dynamically", fixed: "Port 5000 always", none: "Any port" }, "port", "Platforms assign PORT; hardcoding fails."),
    reviewQuestion("r-vite", "env-vars", "VITE_JWT_SECRET is dangerous because…", { public: "VITE_* ships in the public bundle", slow: "Slows build", cors: "Breaks CORS" }, "public", "Vite_* vars are public by design."),
    reviewQuestion("r-cors", "env-vars", "Production CORS failures usually mean…", { clienturl: "CLIENT_URL doesn't match the frontend domain", vite: "VITE_API_URL wrong", port: "Wrong port" }, "clienturl", "CORS allowlist must include the deployed origin."),
    reviewQuestion("r-flow", "vercel-spa", "Production deploys trigger on…", { push: "Push to the connected branch", manual: "Manual upload", cron: "Schedule" }, "push", "Git-connected platforms auto-deploy on push."),
  ],

  summary: [
    "Vercel = CDN for the built SPA; Railway/Render = host for the Express process",
    "Connect repo once → auto-deploy on push, preview URLs per PR, instant rollback",
    "API must bind process.env.PORT and expose /health",
    "VITE_* = public build-time vars; API secrets = runtime env, server-side only",
    "CLIENT_URL on API must match the frontend domain for CORS",
    "No manual uploads — git push is the deploy trigger",
  ],

  sources: [
    { label: "Vercel — Docs", url: "https://vercel.com/docs" },
    { label: "Railway — Docs", url: "https://docs.railway.com/" },
    { label: "Render — Deploys", url: "https://render.com/docs/deploys" },
    { label: "Vite — Env Variables", url: "https://vite.dev/guide/env-and-mode" },
  ],
};
