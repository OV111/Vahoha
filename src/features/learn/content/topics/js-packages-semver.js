import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, runnable, source, outputOrCaption, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable,
  ...(Array.isArray(outputOrCaption) ? { output: outputOrCaption } : { caption: outputOrCaption }),
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "js-packages-semver",
  title: "Packages, semver, and the lockfile",
  mystery:
    "Two teammates run npm install on the exact same package.json and get different code. One build works, the other crashes on a missing export. What decided which version each of them got?",
  minutes: 25,
  lang: "js",
  requires: ["js-modules"],

  shortAnswer:
    "package.json declares what you want (ranges like ^1.2.3), the lockfile records what you actually got (exact versions of every package, including transitive ones), and the package manager turns one into the other. npm scripts run in a shell with node_modules/.bin on the PATH.",

  ideas: [
    { id: "semver-meaning", text: "MAJOR.MINOR.PATCH tells you what kind of change a release is" },
    { id: "ranges", text: "^ and ~ are ranges, not pins — they admit many versions" },
    { id: "lockfile", text: "The lockfile pins the exact resolved tree, including transitive dependencies" },
    { id: "scripts-path", text: "npm run puts node_modules/.bin on PATH, so scripts can call local tools by name" },
    { id: "managers", text: "npm, pnpm and Yarn install the same packages but lay out node_modules differently" },
  ],

  misconceptions: [
    {
      id: "caret-exact",
      belief: "\"^1.2.3\" means exactly version 1.2.3",
      correction: "Caret means >=1.2.3 and <2.0.0. A fresh install months later can pull 1.9.0, which may behave differently.",
    },
    {
      id: "install-updates-json",
      belief: "npm install rewrites package.json with the versions it picked",
      correction: "npm install respects the ranges already in package.json and only updates the lockfile. package.json changes only when you ask (npm install pkg@latest, npm update with -g or save flags).",
    },
    {
      id: "lockfile-optional",
      belief: "The lockfile is a local artifact you can ignore or gitignore",
      correction: "For apps you commit it — it is what makes installs reproducible across machines and CI. Without it, everyone resolves ranges independently.",
    },
    {
      id: "same-layout",
      belief: "All package managers produce the same node_modules",
      correction: "npm hoists everything flat, pnpm keeps a global content-addressable store with symlinks, Yarn has its own layout. That changes which imports actually resolve.",
    },
  ],

  sections: [
    {
      id: "package-json",
      title: "package.json: what you ask for",
      simpler:
        "package.json is a wish list, not a receipt. You write ranges — 'anything compatible with 1.2.3' — and the package manager decides the exact version at install time.",
      blocks: [
        text(
          "package-json-1",
          `The manifest has a few fields that matter daily. **dependencies** are needed at runtime; **devDependencies** are only for building and testing. **scripts** name commands you run with \`npm run <name>\`. **engines** declares the Node versions the package supports. **private: true** keeps \`npm publish\` from accidentally shipping your app.`,
        ),
        code(
          "package-json-code",
          "json",
          false,
          `{
  "name": "todo-app",
  "private": true,
  "engines": { "node": ">=22" },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  },
  "dependencies": {
    "react": "^19.0.0"
  },
  "devDependencies": {
    "vite": "^7.0.0",
    "vitest": "^3.0.0"
  }
}`,
          "Ranges in dependencies, exact pins are allowed too",
        ),
        question(
          "scripts-q",
          "semver-meaning",
          "A teammate clones the repo and runs npm run dev. What makes the vite command available?",
          {
            path: "npm puts node_modules/.bin on PATH for scripts",
            global: "vite was installed globally on their machine",
            magic: "npm downloads vite on the fly for each script",
          },
          "path",
          "npm run executes the script through a shell with node_modules/.bin prepended to PATH, so locally installed binaries resolve by name.",
        ),
      ],
    },
    {
      id: "semver",
      title: "Semantic versioning: what the numbers promise",
      simpler:
        "Think of a version like an API contract. MAJOR means the contract broke, MINOR means new features arrived without breaking, PATCH means a bug fix. Consumers pick how much change they tolerate.",
      blocks: [
        text(
          "semver-1",
          `**MAJOR.MINOR.PATCH** (semver.org): bump MAJOR for incompatible changes, MINOR for backwards-compatible features, PATCH for backwards-compatible fixes. Pre-releases like \`2.0.0-beta.1\` sort before the release and are excluded from normal ranges.`,
        ),
        code(
          "semver-code",
          "js",
          true,
          `// A small semver compare: returns -1, 0 or 1
function compareVersions(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}

console.log(compareVersions("1.10.0", "1.9.0"));
console.log(compareVersions("2.0.0", "10.0.0"));
console.log(compareVersions("1.2.3", "1.2.3"));`,
          ["1", "-1", "0"],
          "Compare numeric parts, not strings — \"10\" < \"9\" as text but not as numbers",
        ),
        question(
          "semver-predict",
          "semver-meaning",
          "What does this print?",
          {
            nums: "1 -1 0",
            strs: "-1 1 0 — string order",
            eq: "0 0 0 — all equal",
          },
          "nums",
          "Each part is compared as a number: 10 > 9 in the minor slot, and 2 < 10 in the major slot.",
          { kind: "predict", code: `function cmp(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  }
  return 0;
}
console.log(cmp("1.10.0", "1.9.0"));
console.log(cmp("2.0.0", "10.0.0"));
console.log(cmp("1.2.3", "1.2.3"));` },
        ),
      ],
    },
    {
      id: "ranges",
      title: "Ranges: ^, ~, and exact pins",
      simpler:
        "A range is a fence, not a point. ^1.2.3 builds a fence that lets anything up to the next major through; ~1.2.3 lets only patches through; an exact pin is a wall.",
      blocks: [
        text(
          "ranges-1",
          `- **\`^1.2.3\`** → >=1.2.3 <2.0.0 (default for npm install — 'compatible')
- **\`~1.2.3\`** → >=1.2.3 <1.3.0 ('patches only')
- **\`1.2.3\`** → exactly that version
- **\`>=1.2.3 <2.0.0\`**, **\`1.x\`**, **\`*\`** — wider fences
- **\`0.x\`** versions are special: caret on 0.2.3 means <0.3.0, because a minor bump on 0.x can break`,
        ),
        code(
          "ranges-code",
          "js",
          true,
          `// Does a caret range admit this version?
function caretAllows(rangeBase, version) {
  const base = rangeBase.split(".").map(Number);
  const v = version.split(".").map(Number);
  // same major required (except 0.x, where minor is locked too)
  if (base[0] === 0) {
    return v[0] === 0 && v[1] === base[1] && compareGte(v, base);
  }
  return v[0] === base[0] && compareGte(v, base);
}
function compareGte(v, base) {
  for (let i = 0; i < 3; i++) {
    if (v[i] !== base[i]) return v[i] > base[i];
  }
  return true;
}

console.log(caretAllows("1.2.3", "1.9.0")); // same major, newer
console.log(caretAllows("1.2.3", "2.0.0")); // next major: out
console.log(caretAllows("0.2.3", "0.2.9")); // 0.x: minor locked
console.log(caretAllows("0.2.3", "0.3.0")); // 0.x: minor bump is out`,
          ["true", "false", "true", "false"],
          "Caret trusts semver: same major is 'compatible' — except 0.x, where minor can break",
        ),
        compare(
          "ranges-wrong",
          `"dependencies": { "react": "^18.2.0" }
// teammate installs next month, gets 18.3.1
// you assumed everyone has 18.2.0`,
          `"dependencies": { "react": "18.2.0" }
// or keep the range but commit package-lock.json
// so everyone resolves the same tree`,
          "A caret range is a promise about compatibility, not a fixed version. The lockfile — not the range — is what pins reality.",
        ),
        realCase(
          "caret-drift",
          "The minor release that broke prod",
          "An app declares \"ui-lib\": \"^2.1.0\" and commits its lockfile. Six months later a fresh clone on a new machine resolves 2.9.0.",
          "The new machine's build crashes: ui-lib 2.9.0 renamed an export the app imports. The original dev's machine still runs 2.4.1.",
          "Caret admitted every 2.x release, and the library shipped a breaking change inside the major version — allowed by semver's letter but fatal in practice.",
          "npm ci everywhere so the lockfile is law, and treat unexpected breakage as a signal to pin or migrate deliberately rather than re-resolve.",
        ),
        question(
          "ranges-q",
          "ranges",
          "A library declares \"lodash\": \"~4.17.20\". Which version can npm install?",
          {
            patch: "4.17.21 — same minor, newer patch",
            minor: "4.18.0 — newer minor is fine",
            major: "5.0.0 — any newer version",
          },
          "patch",
          "Tilde admits only patch changes within 4.17.x. 4.18.0 and 5.0.0 are outside the fence.",
        ),
      ],
    },
    {
      id: "lockfile",
      title: "The lockfile: the receipt",
      simpler:
        "package.json is the order you placed; package-lock.json is the receipt showing exactly what arrived — every box, including the ones inside other boxes.",
      blocks: [
        text(
          "lockfile-1",
          `The lockfile records the **resolved** tree: every package, its exact version, its download URL, an integrity hash, and — crucially — every **transitive** dependency your dependencies depend on. Ranges in package.json can float; the lockfile cannot.

Commit it for applications and deploys. **npm ci** installs exactly the lockfile and fails if package.json and the lock disagree — the right command for CI. **npm install** may update the lockfile when package.json changed.`,
        ),
        code(
          "lockfile-code",
          "json",
          false,
          `{
  "node_modules/lodash": {
    "version": "4.17.21",
    "resolved": "https://registry.npmjs.org/lodash/-/lodash-4.17.21.tgz",
    "integrity": "sha512-...",
    "dependencies": {
      "isarray": "^1.0.0"
    }
  },
  "node_modules/isarray": {
    "version": "1.0.0",
    "resolved": "https://registry.npmjs.org/isarray/-/isarray-1.0.0.tgz",
    "integrity": "sha512-..."
  }
}`,
          "Even lodash's own dependency is pinned here",
        ),
        question(
          "lockfile-q",
          "lockfile",
          "Your dependency \"left-pad\" depends on \"isarray@^1.0.0\". Where does the exact isarray version get recorded?",
          {
            lock: "In package-lock.json, under node_modules/isarray",
            pkg: "In package.json next to left-pad",
            nowhere: "Nowhere — it resolves fresh every install",
          },
          "lock",
          "Transitive deps are not in package.json at all. The lockfile is the only place their exact versions live.",
        ),
        question(
          "lockfile-findbug",
          "lockfile",
          "A deploy uses npm install instead of npm ci and pulls versions the lockfile never recorded. Which line is the problem?",
          {
            a: "npm install on a machine without a committed lockfile",
            b: "npm ci in CI, which deleted node_modules first",
            c: "npm install --package-lock-only to update metadata",
          },
          "a",
          "Without a committed lockfile (or with npm install drifting from it), ranges resolve independently per machine — the classic 'works on my machine' deploy failure.",
          { kind: "find-bug" },
        ),
      ],
    },
    {
      id: "managers",
      title: "npm, pnpm, Yarn, Bun: same packages, different plumbing",
      simpler:
        "All package managers buy from the same registry. They differ in how they stock the shelves: npm piles everything flat in node_modules, pnpm keeps one shared store and links from it, Yarn built its own fast installer.",
      blocks: [
        text(
          "managers-1",
          `- **npm** ships with Node. Flat \`node_modules\`, hoists shared deps to the top so most imports resolve.
- **pnpm** uses a global content-addressable store plus symlinks. Faster, stricter (no phantom deps — you can only import what you declared), and great for monorepos.
- **Yarn** (classic and Berry) has its own lockfile format and Plug'n'Play mode that skips node_modules entirely.
- **Bun** is a runtime with a fast built-in installer; it can read npm lockfiles but is not a drop-in for Node-specific tooling.

The **lockfile is per-manager**: package-lock.json, pnpm-lock.yaml and yarn.lock are not interchangeable. Pick one and commit its lockfile.`,
        ),
        question(
          "managers-q",
          "managers",
          "Code imports \"isarray\" directly but only declares \"left-pad\" in dependencies. It works under npm but breaks under pnpm. Why?",
          {
            hoist: "npm hoisted isarray to the top level by accident; pnpm only links declared deps",
            bug: "pnpm has a bug in its resolver",
            cache: "pnpm's store is corrupted",
          },
          "hoist",
          "npm's flat layout makes undeclared transitive deps importable — a phantom dependency. pnpm's strict symlinks expose it. Declare what you import.",
        ),
        realCase(
          "phantom-dep",
          "The import that only worked on my machine",
          "A service imports \"debug\" in three files but never lists it in package.json — it arrives transitively via express. Everything works locally with npm.",
          "CI switches to pnpm for speed. The build fails with ERR_MODULE_NOT_FOUND: debug.",
          "npm hoisted debug to the top of node_modules, so the import resolved by accident. pnpm only links packages you declared, so the phantom dependency vanished.",
          "Add debug to dependencies (the version you actually use), delete the accidental reliance on hoisting, and let the lockfile record it.",
        ),
      ],
    },
    {
      id: "scripts",
      title: "npm scripts as a workflow",
      simpler:
        "Scripts are shortcuts that run in a shell where your local tools are already on the PATH — like a workbench with every tool within reach, no typing the full path each time.",
      blocks: [
        text(
          "scripts-1",
          `\`npm run <name>\` executes the script through a shell with \`node_modules/.bin\` on PATH, the package's own \`node_modules/.bin\` first, then ancestors'. That is why \`"dev": "vite"\` works without \`npx\`.

- **pre/post hooks**: \`"pretest"\` runs before \`"test"\`, \`"postinstall"\` after every install (used by native builds — and a supply-chain risk vector).
- **\`--\`** passes arguments through: \`npm run dev -- --port 3000\`.
- npm also exposes **lifecycle scripts** (preinstall, prepare) that run automatically — convenient, and worth auditing since they execute code from every installed package.`,
        ),
        code(
          "scripts-code",
          "json",
          false,
          `{
  "scripts": {
    "pretest": "npm run lint",
    "test": "vitest run",
    "test:watch": "vitest",
    "build": "vite build",
    "preview": "vite preview --port 4173"
  }
}
// npm run test        -> runs pretest, then test
// npm run test:watch  -> vitest in watch mode
// npm run build -- --mode staging -> extra flag reaches vite`,
          "Hooks chain automatically; -- forwards args",
        ),
        question(
          "scripts-q2",
          "scripts-path",
          "Why does \"dev\": \"vite\" work even though vite is not installed globally?",
          {
            bin: "node_modules/.bin is on PATH inside npm scripts",
            npx: "npm silently runs npx for every script",
            shell: "the shell searches the whole filesystem",
          },
          "bin",
          "npm run prepends the local .bin directories to PATH, so project tools resolve by name inside scripts.",
        ),
        realCase(
          "postinstall-shock",
          "The install that ran a script",
          "A new dependency ships a postinstall script that downloads a prebuilt binary. npm runs it automatically on install.",
          "Installs hang on restricted networks, and security review flags that installing now executes third-party code with user privileges.",
          "Lifecycle scripts (preinstall/install/postinstall/prepare) run automatically — a feature for native modules and an attack surface for supply-chain abuse.",
          "Audit new deps (lockfile diff review, npm audit), use --ignore-scripts where acceptable, and prefer deps with prebuilt binaries over install-time compiles.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Adding, updating, or debugging a dependency",
      "Reading a version range or deciding whether to trust the lockfile",
      "Chasing an import that resolves locally but not in CI",
    ],
    avoid: [
      "Code with no registry dependencies",
      "Deep registry security policy — that is the supply-chain topic",
    ],
  },

  explain: {
    prompt: "Explain to a teammate why package.json ranges alone cannot reproduce a build, and what role the lockfile and npm ci play.",
    modelAnswer:
      "Ranges like ^1.2.3 admit many versions, so two installs at different times can resolve different code. The lockfile records the exact resolved version of every package including transitive deps. Committing it plus running npm ci makes every install — laptop, teammate, CI — produce the identical tree, and npm ci fails loudly if package.json and the lockfile drift apart.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-semver",
      "semver-meaning",
      "A library goes from 1.4.2 to 1.5.0. What does the bump signal?",
      {
        minor: "Backwards-compatible new features",
        major: "Breaking changes for consumers",
        patch: "Only a bug fix, nothing new",
      },
      "minor",
      "MINOR bumps add compatible features; PATCH is fixes-only; MAJOR is for breaks.",
    ),
    reviewQuestion(
      "rq-caret",
      "ranges",
      "Which range admits 2.0.0 when the spec starts at 1.2.3?",
      {
        caret: "^1.2.3 — no, it caps below 2.0.0",
        tilde: "~1.2.3 — no, it caps below 1.3.0",
        exact: "1.2.3 — no, exact only",
        wide: ">=1.2.3 — yes, no upper bound",
      },
      "wide",
      "Only an open-ended range like >=1.2.3 or * admits 2.0.0; caret and tilde both cap below the next significant digit.",
    ),
    reviewQuestion(
      "rq-lock",
      "lockfile",
      "Why commit package-lock.json in an application repo?",
      {
        repro: "It pins the exact resolved tree so every install is reproducible",
        speed: "It makes npm install faster by skipping resolution",
        required: "npm refuses to install without it",
      },
      "repro",
      "The lockfile's job is reproducibility across machines and CI; speed is a side effect and npm works fine without it.",
    ),
    reviewQuestion(
      "rq-scripts",
      "scripts-path",
      "What does the -- in 'npm run build -- --mode staging' do?",
      {
        pass: "Forwards --mode staging to the underlying command",
        comment: "Marks the rest as a comment npm ignores",
        stop: "Stops npm from running pre/post hooks",
      },
      "pass",
      "Everything after -- is appended to the script command, letting you pass flags to vite/tsc/etc.",
    ),
    reviewQuestion(
      "rq-pnpm",
      "managers",
      "Why does pnpm fail where npm succeeds on an undeclared transitive import?",
      {
        strict: "pnpm links only declared dependencies; npm hoists transitives to the top level",
        broken: "pnpm cannot resolve transitive deps at all",
        cache: "pnpm's global store is missing the package",
      },
      "strict",
      "npm's flat hoisted layout accidentally exposes transitive deps; pnpm's symlinked store enforces the declared dependency graph.",
    ),
  ],

  summary: [
    "package.json holds ranges; the lockfile holds the exact resolved tree, transitive deps included.",
    "^ allows minor+patch within a major, ~ allows patch only, exact pins one version; 0.x caret locks the minor.",
    "Commit the lockfile for apps and use npm ci in CI so installs are reproducible.",
    "npm run puts node_modules/.bin on PATH; pre/post hooks and lifecycle scripts run automatically — audit them.",
    "npm hoists flat, pnpm symlinks a shared store strictly, Yarn has its own lockfile; lockfiles are not interchangeable.",
    "Phantom dependencies work under npm by accident and break under pnpm — declare what you import.",
  ],

  sources: [
    { label: "semver.org — Semantic Versioning spec", url: "https://semver.org/" },
    { label: "npm Docs — package.json", url: "https://docs.npmjs.com/cli/v11/configuring-npm/package-json" },
    { label: "npm Docs — semver ranges", url: "https://docs.npmjs.com/cli/v11/using-npm/semver" },
    { label: "npm Docs — npm ci", url: "https://docs.npmjs.com/cli/v11/commands/npm-ci" },
    { label: "npm Docs — scripts", url: "https://docs.npmjs.com/cli/v11/using-npm/scripts" },
    { label: "Node.js — Packages: determining module system", url: "https://nodejs.org/api/packages.html" },
    { label: "pnpm — How it differs from npm", url: "https://pnpm.io/" },
    { label: "Yarn — documentation", url: "https://yarnpkg.com/" },
  ],
};
