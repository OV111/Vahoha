// Same shape as db-connections.js (learn_topics). Docker images, layers and
// multi-stage builds for deploying a MERN app.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "docker-images",
  title: "Docker images: layers and multi-stage builds",
  mystery: "The production image was 1.8GB — it shipped the entire node_modules including devDependencies, test suites, and source maps, because the Dockerfile copied everything and never pruned.",
  minutes: 35,
  lang: "js",
  requires: ["js-modules", "db-connections"],

  shortAnswer:
    "A Docker image is a stack of read-only layers — each Dockerfile instruction (FROM, COPY, RUN) creates one, and identical layers are shared across images. Order matters: copy dependency manifests before source so npm ci layers cache. Multi-stage builds compile/build in a fat builder stage, then copy only the artifacts into a slim runtime stage — that's how you ship a 150MB image instead of 1.8GB.",

  ideas: [
    { id: "layers", text: "Each instruction creates a layer; layers are cached and shared — order COPY/RUN for maximum cache hits" },
    { id: "cache-order", text: "Copy package.json/package-lock first, npm ci, THEN copy source — dependency layer caches across code changes" },
    { id: "multi-stage", text: "Build in a full stage, copy only artifacts to a slim runtime stage — devDeps, compilers and source stay behind" },
    { id: "final-size", text: "Final image size = runtime stage only — node:alpine + prod deps + built assets, nothing else" },
    { id: "env-not-baked", text: "Secrets and env vars go in at RUNTIME (env/flags), never baked into image layers — layers are readable by anyone with the image" },
    { id: "non-root", text: "Run the container as a non-root user — default root is a security smell" },
  ],

  misconceptions: [
    {
      id: "copy-all",
      belief: "COPY . . is fine — the image only contains what the app needs at runtime anyway",
      correction: "COPY . . ships node_modules (devDeps included), tests, .git, source maps — everything. Multi-stage or .dockerignore keeps the final image to runtime essentials.",
    },
    {
      id: "bake-secrets",
      belief: "Put API keys in ENV instructions in the Dockerfile for convenience",
      correction: "ENV values are baked into image layers — anyone who can pull the image reads them (docker history shows them too). Pass secrets at runtime via --env or orchestrator secrets.",
    },
    {
      id: "rebuild-all",
      belief: "Any code change rebuilds the whole image from scratch",
      correction: "Layers cache — if package.json didn't change, the npm ci layer is reused. Only changed layers and everything after them rebuild. Order instructions to maximize reuse.",
    },
    {
      id: "latest-tag",
      belief: "FROM node:latest is fine — always get the newest",
      correction: "latest is a moving target — builds aren't reproducible and a bad Node release can break you silently. Pin versions: node:22-alpine.",
    },
  ],

  sections: [
    {
      id: "layers",
      title: "How image layers work",
      simpler:
        "An image is a stack of transparent overlays — each instruction adds a sheet. Sheets that didn't change get reused, so only the sheets after your edit rebuild.",
      blocks: [
        text(
          "layers-1",
          `Every Dockerfile instruction creates a **layer** — a read-only filesystem diff:

\`\`\`
FROM node:22-alpine        # layer 1: base OS + Node
WORKDIR /app
COPY package*.json ./     # layer 2: manifests only
RUN npm ci                # layer 3: install deps (CACHED if manifests unchanged)
COPY . .                  # layer 4: your source
RUN npm run build         # layer 5: build output
CMD ["node", "server.js"]
\`\`\`

Caching rules that make builds fast:

- **Unchanged layers are reused** — edit a source file and layers 1–3 stay cached; only COPY onward rebuilds.
- **Order for cache hits** — dependency install BEFORE source copy, so code changes don't invalidate the expensive npm ci layer.
- **\`.dockerignore\`** — exclude node_modules, .git, tests, .env from the build context or COPY . . ships them.

\`docker history <image>\` shows the layer stack and sizes — the fastest way to find what's bloating an image.`,
        ),
        {
          id: "layers-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Layer reuse, simulated",
          source: `// Which layers rebuild when you change source code?
const layers = [
  { name: "FROM node:22-alpine", hash: "a1" },
  { name: "COPY package*.json", hash: "b2" },
  { name: "RUN npm ci",        hash: "c3" },
  { name: "COPY . .",          hash: "d4" }, // ← changes every build
  { name: "RUN npm run build", hash: "e5" },
];

// Docker reuses layers until the first changed one, then rebuilds all after
const changedAt = layers.findIndex((l) => l.name.startsWith("COPY . ."));
const reused = layers.slice(0, changedAt).map((l) => l.name);
const rebuilt = layers.slice(changedAt).map((l) => l.name);
console.log("reused:", reused.length, "| rebuilt:", rebuilt.length);`,
          output: ["reused: 3 | rebuilt: 2"],
        },
        question(
          "q-order",
          "cache-order",
          "Why copy package.json BEFORE source code in a Dockerfile?",
          {
            cache: "The npm ci layer caches — code changes don't invalidate the expensive dependency install",
            speed: "It's required syntax",
            size: "It makes the image smaller",
          },
          "cache",
          "Layer order determines cache hits: unchanged manifests → cached deps → only source+build rebuild on code changes.",
        ),
        question(
          "q-ignore",
          "layers",
          "What does .dockerignore prevent?",
          {
            ship: "node_modules, .git, .env and tests being COPY'd into the image",
            cache: "Layer caching entirely",
            build: "The build failing",
          },
          "ship",
          ".dockerignore excludes files from the build context — without it, COPY . . ships your whole repo including secrets.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "multistage",
      title: "Multi-stage builds",
      simpler:
        "The builder stage is the workshop with every tool; the runtime stage is the display case — you carry over only the finished product, not the tools, the boxes, or the mess.",
      blocks: [
        text(
          "multistage-1",
          `A single-stage build ships EVERYTHING — devDependencies, compilers, tests, source maps. Multi-stage separates build from runtime:

\`\`\`dockerfile
# ---- builder: full toolchain ----
FROM node:22 AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci                 # ALL deps incl. devDependencies
COPY . .
RUN npm run build          # produces dist/

# ---- runtime: slim ----
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev      # production deps ONLY
COPY --from=builder /app/dist ./dist
USER node                  # non-root
CMD ["node", "dist/server.js"]
\`\`\`

What changed: the final image has **only prod deps + built output** — no devDependencies, no source, no build tools. Typical result: 1.8GB → ~200MB, faster pulls, smaller attack surface.

\`COPY --from=builder\` pulls specific artifacts from the earlier stage — that's the whole mechanism.`,
        ),
        question(
          "q-stages",
          "multi-stage",
          "What does the runtime stage contain after multi-stage build?",
          {
            slim: "Prod deps + built artifacts only — devDeps and source stay in builder",
            all: "Everything from builder",
            empty: "Just the CMD",
          },
          "slim",
          "COPY --from=builder selects what crosses over — typically dist/ + prod node_modules only.",
        ),
        question(
          "q-devdeps",
          "final-size",
          "npm ci --omit=dev in the runtime stage does what?",
          {
            skip: "Installs only production dependencies — skips devDependencies",
            all: "Installs everything faster",
            none: "Skips npm entirely",
          },
          "skip",
          "devDependencies (jest, eslint, typescript) aren't needed at runtime — omitting them cuts size and attack surface.",
        ),
        realCase(
          "multistage-case",
          "The 1.8GB image that took 8 minutes to deploy",
          "A single-stage Dockerfile copied the whole repo and ran npm ci (all deps). Every deploy pulled 1.8GB to the server; rollbacks were slow; the image contained test fixtures and a .env that was later found readable.",
          "Deploys timed out; a leaked .env in an old image layer exposed a staging secret.",
          "Single-stage build shipped devDeps, tests, source and accidentally-baked env vars.",
          "Rewrote as multi-stage: builder compiles, runtime gets prod deps + dist only, secrets moved to runtime env, .dockerignore added — image dropped to 180MB.",
        ),
      ],
    },
    {
      id: "runtime",
      title: "Runtime concerns: env, user, health",
      simpler:
        "The image is the cake; runtime config is the frosting you add when serving — never baked in. And the cake should be served by a staff member (non-root user), not the owner standing in the kitchen.",
      blocks: [
        text(
          "runtime-1",
          `Three production details that separate 'works on my machine' from 'deploys safely':

**Env vars at runtime, not build time:**

\`\`\`bash
# WRONG — baked into a layer, readable by anyone with the image
docker build --build-arg JWT_SECRET=abc ...
ENV JWT_SECRET=abc

# RIGHT — injected at container start
docker run -e JWT_SECRET=abc --env-file .env.production app:latest
\`\`\`

Or via orchestrator secrets (Render/Railway env vars, Kubernetes secrets). \`docker history\` and \`docker inspect\` expose baked values.

**Non-root user:** \`USER node\` (the node image's built-in user) — a compromised process can't write to system dirs or escalate.

**Health check:** tell the orchestrator how to verify the app is alive:

\`\`\`dockerfile
HEALTHCHECK --interval=30s --timeout=3s \\
  CMD wget -qO- http://localhost:3000/health || exit 1
\`\`\``,
        ),
        {
          id: "runtime-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Secrets in layers vs runtime env",
          source: `// Simulating the exposure difference
const imageLayers = ["FROM node", "ENV API_KEY=sk_live_abc123", "COPY app.js"];

// Anyone who pulls the image can read every layer
console.log("baked ENV visible in:", "docker history + docker inspect");

// Runtime env is NOT in any layer — only in the running container's config
const runtimeEnv = { API_KEY: "injected at docker run" };
console.log("runtime env in image?", "no — set at docker run");`,
          output: [
            "baked ENV visible in: docker history + docker inspect",
            "runtime env in image? no — set at docker run",
          ],
        },
        question(
          "q-secrets",
          "env-not-baked",
          "Where should production secrets go?",
          {
            runtime: "Runtime env vars (--env, --env-file, orchestrator secrets) — never baked into image layers",
            env: "ENV instructions in the Dockerfile",
            arg: "Build args committed to the repo",
          },
          "runtime",
          "Image layers are readable by anyone who pulls the image — and docker history exposes ENV/ARG values. Secrets belong at runtime.",
          { difficulty: 2 },
        ),
        question(
          "q-user",
          "non-root",
          "Why add USER node to the Dockerfile?",
          {
            sec: "Runs the app as non-root — limits damage if the process is compromised",
            perf: "It's faster",
            size: "It shrinks the image",
          },
          "sec",
          "Default root has full system access; non-root contains a compromised container to its own files.",
        ),
      ],
    },
    {
      id: "debug",
      title: "Debugging image size",
      simpler:
        "When the image is too big, don't guess — docker history is the receipt. It lists every layer with its size, so the culprit is the layer that shouldn't be there.",
      blocks: [
        text(
          "debug-1",
          `The debugging toolkit for image size:

\`\`\`bash
docker history myapp:latest          # layers + sizes, biggest offenders first
docker images                         # all local images + sizes
docker system df                      # where Docker's disk usage lives
\`\`\`

What you're hunting for:

- **A giant COPY layer** — \`COPY . .\` after \`.dockerignore\` wasn't set ships node_modules as a layer
- **Build tools in runtime** — gcc, python, typescript in the final stage (multi-stage fixes this)
- **Bloated base images** — \`node:22\` (Debian, ~1GB) vs \`node:22-alpine\` (~130MB); alpine strips the OS to essentials
- **Old layers** — every intermediate layer persists; \`RUN apt-get install && rm -rf /var/lib/apt/lists/*\` in ONE instruction avoids keeping the package cache

Rule of thumb: if \`docker history\` shows a layer bigger than your app, that layer is the problem — usually deps that shouldn't ship or a base image that should be alpine.`,
        ),
        realCase(
          "debug-case",
          "The 900MB 'hello world' API",
          "A tiny Express API produced a 900MB image. docker history showed a 700MB layer at RUN npm ci — it was installing devDependencies because the Dockerfile didn't distinguish stages, and the base was node:22 (full Debian) not alpine.",
          "Pull times of 4+ minutes on every deploy; registry storage costs climbing.",
          "No multi-stage + wrong base image + all deps installed — three independent size problems compounding.",
          "Switched to node:22-alpine, multi-stage with --omit=dev in runtime, and .dockerignore — image dropped to 95MB.",
        ),
        question(
          "q-history",
          "final-size",
          "What's the first command to run when an image is unexpectedly large?",
          {
            history: "docker history <image> — shows each layer's size to find the culprit",
            guess: "Rewrite the Dockerfile from scratch",
            pull: "docker pull again — maybe it was corrupted",
          },
          "history",
          "docker history lists every layer with its size — the oversized layer identifies exactly what to fix.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Ordering COPY/RUN so dependency layers cache across code changes",
      ".dockerignore to exclude node_modules, .git, .env, tests",
      "Multi-stage builds: builder compiles, runtime ships prod deps + artifacts only",
      "Runtime env vars for secrets, USER node for non-root, HEALTHCHECK for orchestrators",
    ],
    avoid: [
      "COPY . . without .dockerignore — ships everything including secrets",
      "ENV/ARG for secrets — baked into readable layers",
      "FROM node:latest — pin versions for reproducible builds",
      "Single-stage builds for production — devDeps and source ship to runtime",
    ],
  },

  explain: {
    prompt: "How do Docker image layers and multi-stage builds work?",
    modelAnswer:
      "A Docker image is a stack of read-only layers, one per Dockerfile instruction. Layers are cached and shared — order instructions so expensive steps (npm ci) come before volatile ones (COPY source), and unchanged layers are reused across builds. Copy package manifests before source so dependency installs cache independently of code changes. .dockerignore keeps node_modules, .git, .env and tests out of the build context. Multi-stage builds separate compilation from runtime: a builder stage with the full toolchain runs npm ci (all deps) and the build, then a slim runtime stage (node:alpine) installs only production deps (npm ci --omit=dev) and copies just the artifacts via COPY --from=builder — cutting a 1.8GB image to ~200MB. Production details: pass secrets as runtime env vars (never ENV/ARG — layers are readable via docker history/inspect), run as USER node (non-root), pin base images (node:22-alpine not latest), and add HEALTHCHECK for orchestrators.",
  },

  reviewQuestions: [
    reviewQuestion("r-layers", "layers", "Docker image layers are…", { ro: "Read-only filesystem diffs, one per instruction, cached and shared", rw: "Writable snapshots", files: "Single files" }, "ro", "Each instruction adds a cached layer; unchanged layers are reused."),
    reviewQuestion("r-order", "cache-order", "Best Dockerfile order for caching?", { deps: "COPY manifests → npm ci → COPY source → build", src: "COPY source first", all: "Everything in one COPY" }, "deps", "Dependency layer caches when manifests unchanged."),
    reviewQuestion("r-multi", "multi-stage", "Multi-stage build's final image contains…", { slim: "Prod deps + built artifacts only", all: "Everything including devDeps", none: "Nothing" }, "slim", "COPY --from=builder selects what crosses to runtime."),
    reviewQuestion("r-secrets", "env-not-baked", "Secrets belong…", { runtime: "In runtime env vars, never image layers", env: "In ENV instructions", arg: "In build args" }, "runtime", "Layers are readable by anyone who pulls the image."),
    reviewQuestion("r-user", "non-root", "USER node in Dockerfile does…", { nonroot: "Runs the app as non-root — limits compromise damage", speed: "Speeds startup", size: "Shrinks image" }, "nonroot", "Non-root contains a compromised container."),
  ],

  summary: [
    "Image = stack of cached layers, one per instruction",
    "Order COPY manifests → npm ci → source → build for max cache hits",
    ".dockerignore keeps node_modules/.git/.env/tests out",
    "Multi-stage: builder compiles, runtime ships prod deps + artifacts only",
    "Secrets at runtime env, never baked into layers",
    "USER node (non-root), pinned base images, HEALTHCHECK",
  ],

  sources: [
    { label: "Docker — Dockerfile Best Practices", url: "https://docs.docker.com/build/building/best-practices/" },
    { label: "Docker — Multi-stage Builds", url: "https://docs.docker.com/build/building/multi-stage/" },
    { label: "Docker — .dockerignore", url: "https://docs.docker.com/build/concepts/context/#dockerignore-files" },
  ],
};
