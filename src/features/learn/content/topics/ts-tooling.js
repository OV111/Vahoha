// Same shape as ts-compiler-setup.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-tooling",
  title: "Running and linting TypeScript",
  mystery: "The script ran perfectly with `npx tsx`, crashed with `node`, and the editor showed red squiggles the compiler never reported. Three tools, three different answers about the same file. Which one is lying?",
  minutes: 30,
  lang: "ts",
  requires: ["ts-compiler-setup"],

  shortAnswer:
    "Running TypeScript is not the same as checking it. tsx and Node's type stripping execute .ts files by removing types on the fly, with no type-checking; tsc --noEmit does the checking. VS Code's TypeScript integration surfaces the compiler's errors and quick fixes in the editor. ESLint with @typescript-eslint adds rules tsc does not have, such as banning explicit any or unsafe calls.",

  ideas: [
    { id: "run-vs-check", text: "Runners like tsx and Node strip types without checking; tsc --noEmit is the check" },
    { id: "node-strip", text: "Modern Node runs .ts files natively by stripping erasable types, with limits on syntax like enums" },
    { id: "editor-server", text: "The editor's TypeScript extension is a language server showing compiler errors and refactors inline" },
    { id: "eslint-extra", text: "@typescript-eslint adds lint rules on top of tsc: style, unsafe patterns, and banned types" },
    { id: "pipeline-order", text: "A sane setup is: editor feedback while writing, lint for style and unsafe patterns, tsc for types, runner for execution" },
  ],

  misconceptions: [
    {
      id: "runner-checks",
      belief: "if tsx or Node runs the file without complaint, the types are correct",
      correction: "Runners strip types and never check them. A file full of type errors runs fine. Only tsc (or the editor's language server) reports type errors.",
    },
    {
      id: "eslint-replaces-tsc",
      belief: "ESLint with TypeScript rules can replace tsc --noEmit",
      correction: "typescript-eslint parses types but its rules cover style and specific unsafe patterns, not full assignability. You still need tsc for real type checking.",
    },
    {
      id: "node-full-ts",
      belief: "Node's native TypeScript support handles every TypeScript feature",
      correction: "Node strips only erasable syntax. Enums, namespaces with runtime code and parameter properties need transform support or tsc first.",
    },
  ],

  sections: [
    {
      id: "run-check",
      title: "Running is not checking",
      simpler:
        "A runner is a translator who reads the French and says it out loud without correcting the grammar. The proofreader (tsc) is the one who marks the mistakes.",
      blocks: [
        text(
          "runcheck-1",
          `TypeScript is a compile-time tool. Something has to remove the types before JavaScript can run, and there are three common ways:

- **\`npx tsx file.ts\`** — a runner that transpiles each file on the fly (esbuild under the hood) and executes it. Fast, no type-checking, full syntax support including enums.
- **Node's native type stripping** — Node 22.18+ and 23.6+ run \`.ts\` files directly by erasing types. No dependencies, but only *erasable* syntax is allowed.
- **\`tsc\` emit, then \`node dist/\`** — the classic build step. Slower feedback, but the output is plain JS you can ship anywhere.

None of the runners check types. \`tsx\` will happily run \`const x: number = "oops"\`. The check is a separate step: \`tsc --noEmit\`, usually wired into \`npm run typecheck\`, CI and your editor.`,
        ),
        {
          id: "runcheck-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// broken.ts — has a real type error
const port: number = "3000";
console.log(port.toFixed(0));

// npx tsx broken.ts      -> prints 3000.0, no complaint
// node broken.ts         -> same (type stripping, Node >= 22.18)
// npx tsc --noEmit       -> Error: Type 'string' is not assignable to type 'number'.

// package.json scripts the usual split:
//   "typecheck": "tsc --noEmit",
//   "dev": "tsx watch src/index.ts"`,
        },
        question(
          "q-runner",
          "run-vs-check",
          "A teammate says 'tsx ran it, so the types are fine'. What is wrong with that?",
          {
            strip: "tsx strips types without checking them; only tsc reports type errors",
            slow: "tsx checks types but skips emit",
            enum: "tsx only fails on enums",
          },
          "strip",
          "Running proves the syntax works. Checking is tsc's job, and it is a separate step.",
        ),
        question(
          "q-typecheck",
          "pipeline-order",
          "Where does `tsc --noEmit` belong in a typical workflow?",
          {
            ci: "In CI and pre-commit, alongside lint; the editor shows the same errors while you type",
            runtime: "Inside the production server at start-up",
            build: "Only when publishing to npm",
          },
          "ci",
          "It is a pure check: fast enough for CI and hooks, and the editor runs the same checker continuously.",
        ),
      ],
    },
    {
      id: "node-strip",
      title: "Node's native type stripping",
      simpler:
        "Node learned to ignore the French annotations and just act out the play. Anything that changes the script — like an enum generating a lookup table — is beyond 'ignoring'.",
      blocks: [
        text(
          "nodestrip-1",
          `Modern Node (22.18+ on the 22.x line, 23.6+ unflagged) runs \`.ts\` files directly. It **strips** type annotations — the same erasure tsc does — and executes the result. No build step, no runner dependency.

The catch: stripping only works on **erasable syntax**. Anything that would need the compiler to *generate* code is rejected or needs \`--experimental-transform-types\`:

- \`enum\` — generates an object, not erasable
- namespaces with runtime code
- parameter properties (\`constructor(private x)\`)
- \`import =\` / \`export =\`

For a plain script or service that sticks to erasable syntax, \`node src/index.ts\` just works. tsx remains the better choice when you need enums, decorators-as-transform, or path aliases without extra config. Either way, pair it with \`tsc --noEmit\` for checking.`,
        ),
        {
          id: "nodestrip-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// works with plain "node file.ts" (erasable only):
function add(a: number, b: number): number {
  return a + b;
}
type Sum = number;
const total: Sum = add(1, 2);
console.log(total);

// needs a transform, not just stripping:
enum Direction { Up, Down }        // generates an object
class Vec {
  constructor(private x: number) {} // generates this.x = x
}

// tsconfig flag that enforces erasable-only code:
//   "compilerOptions": { "erasableSyntaxOnly": true }`,
        },
        question(
          "q-strip",
          "node-strip",
          "Which file can `node file.ts` run natively (erasable syntax only)?",
          {
            plain: "A file using only type annotations, interfaces and type aliases",
            enum: "A file declaring an enum",
            param: "A file using constructor(private x)",
          },
          "plain",
          "Stripping removes annotations; it cannot generate the runtime objects enums and parameter properties need.",
        ),
        question(
          "q-transform",
          "node-strip",
          "What does `--experimental-transform-types` add over plain type stripping?",
          {
            transform: "It transforms non-erasable syntax like enums instead of rejecting it",
            check: "It type-checks the file before running",
            speed: "It makes startup faster",
          },
          "transform",
          "Transform mode runs the same transforms tsc would, so enums and parameter properties work — still without type-checking.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "editor",
      title: "The editor is a type checker",
      simpler:
        "The red squiggle in your editor is not a stylistic opinion. It is the actual TypeScript compiler, running live, telling you what tsc will say at build time.",
      blocks: [
        text(
          "editor-1",
          `VS Code ships with a TypeScript extension that runs the real compiler as a **language server**. While you type it gives you:

- Inline type errors, the same ones \`tsc\` reports
- Autocomplete and signature help driven by the types
- Rename refactoring that follows types, not just text
- Quick fixes for common mistakes (add a type annotation, handle undefined)

It reads your \`tsconfig.json\`, so what it enforces is what your build enforces — assuming strict is on. If the editor and \`tsc --noEmit\` disagree, the editor is usually looking at a different tsconfig or a stale server; run 'TypeScript: Restart TS server' or 'Select TypeScript Version' to point it at your workspace's tsc instead of the bundled one.

The lesson: trust the squiggles, but verify with \`tsc --noEmit\` before committing. The editor is fast feedback; tsc is the source of truth.`,
        ),
        question(
          "q-squiggle",
          "editor-server",
          "The editor shows no errors but `tsc --noEmit` fails in CI. Most likely cause?",
          {
            version: "The editor is using a different TypeScript version or tsconfig than the project",
            cache: "The editor caches errors forever",
            lint: "ESLint hid the errors",
          },
          "version",
          "VS Code can use its bundled TS or the workspace's. Restart the TS server or select the workspace version to match CI.",
        ),
        question(
          "q-rename",
          "editor-server",
          "Why is rename-refactoring safer in a TypeScript project than find-and-replace?",
          {
            types: "It follows the type's references, so it renames every real use and skips lookalike strings",
            speed: "It is faster on large files",
            regex: "It uses regex under the hood",
          },
          "types",
          "The language server knows which identifiers refer to the same declaration; text search does not.",
        ),
        realCase(
          "editor-case",
          "Green editor, red CI",
          "A developer's VS Code showed no errors for a week. CI failed every push with 'Property does not exist' errors.",
          "PRs could not merge, and local `npm run build` passed because the bundler did not type-check.",
          "VS Code was using its bundled TypeScript 5.4 while the repo pinned 5.8, and the new syntax the repo relied on was only understood by the newer version.",
          "The workspace version was selected ('Use Workspace Version'), and CI now runs the same tsc --noEmit the editor uses.",
        ),
      ],
    },
    {
      id: "eslint",
      title: "ESLint for TypeScript",
      simpler:
        "tsc checks that the math is right. ESLint checks that the recipe is written the way the kitchen agreed — and it can ban ingredients tsc happily allows, like a whole jar of any.",
      blocks: [
        text(
          "eslint-1",
          `TypeScript's compiler checks types. It does not care about style, naming, or dangerous patterns that are technically type-safe. That is ESLint's job, and for TypeScript you add **typescript-eslint**: a parser that understands TS syntax plus rules that can even see types.

The setup has three parts in \`eslint.config.js\` (flat config):

- \`typescript-eslint\` parser, so ESLint can read .ts files
- \`recommended\` / \`recommendedTypeChecked\` configs for general and type-aware rules
- Your own rules on top

Rules worth knowing: \`@typescript-eslint/no-explicit-any\` bans \`any\` annotations; \`no-unsafe-*\` rules flag calls and assignments through \`any\`; \`consistent-type-imports\` enforces \`import type\` for type-only imports, which keeps erasure clean.

Type-aware linting needs the parser to build the program, so it is slower than plain ESLint. Many teams lint without type info in editors and run the type-aware pass in CI.`,
        ),
        {
          id: "eslint-code",
          type: "code",
          lang: "js",
          runnable: false,
          source: `// eslint.config.js (flat config)
import tseslint from "typescript-eslint";

export default tseslint.config(
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      parserOptions: { projectService: true }, // enables type-aware rules
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-unsafe-assignment": "error",
    },
  },
);`,
        },
        question(
          "q-eslint-role",
          "eslint-extra",
          "Which problem does ESLint solve that tsc does not?",
          {
            style: "Style and unsafe patterns tsc ignores, like explicit any or unsafe calls through any",
            assign: "Type assignability errors",
            emit: "Emit failures",
          },
          "style",
          "tsc proves types; ESLint enforces conventions and bans patterns that are type-valid but fragile.",
        ),
        question(
          "q-type-aware",
          "eslint-extra",
          "Why is type-aware linting slower than plain ESLint?",
          {
            program: "The parser must build the TypeScript program to know the types behind each expression",
            regex: "It runs every rule twice",
            cache: "It disables caching",
          },
          "program",
          "Rules like no-unsafe-assignment need real type information, which means loading the project — the same work tsc does.",
          { difficulty: 2 },
        ),
        realCase(
          "eslint-case",
          "The any that passed review",
          "A PR added `const config: any = loadConfig()` with a TODO to type it later. Reviewers missed it because the build was green.",
          "Six months later the config shape changed; forty call sites crashed because nothing was ever checked against the real type.",
          "tsc allows any; only a lint rule banning it would have flagged the line at review time.",
          "@typescript-eslint/no-explicit-any was enabled, and type-aware rules now fail the build on unsafe assignments through any.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "tsx or node --experimental-strip-types for scripts and local development",
      "tsc emit plus node for production builds and published packages",
      "tsc --noEmit in CI, pre-commit and editor integration as the type gate",
      "typescript-eslint with type-aware rules for style and unsafe patterns",
    ],
    avoid: [
      "Treating a successful run by tsx or Node as proof the types are correct",
      "Expecting ESLint to replace tsc --noEmit",
      "Using Node's type stripping for code with enums or parameter properties",
    ],
  },

  explain: {
    prompt: "What is the difference between running TypeScript and checking it, and how do the editor, ESLint and tsc divide the work?",
    modelAnswer:
      "Running and checking are separate steps. tsx transpiles and runs .ts files without checking types; modern Node strips erasable types natively but rejects enums and parameter properties unless transform mode is on; tsc emits real JavaScript for production. Checking is tsc --noEmit, which belongs in CI and pre-commit. The editor's TypeScript extension runs the same checker live, giving errors, autocomplete and type-aware refactors — it is fast feedback, but tsc is the source of truth when they disagree, usually over tsconfig or TS version. ESLint with typescript-eslint covers what tsc does not: style, naming, and unsafe patterns like explicit any, with type-aware rules that need the project loaded.",
  },

  reviewQuestions: [
    reviewQuestion("r-runcheck", "run-vs-check", "Does `npx tsx file.ts` type-check the file?", { yes: "Yes, it reports type errors", no: "No, it strips types and runs without checking", emit: "Only if it emits first" }, "no", "Runners execute; tsc --noEmit checks."),
    reviewQuestion("r-node", "node-strip", "Which syntax can plain Node type stripping NOT run?", { enum: "enum declarations", iface: "interface declarations", type: "type aliases" }, "enum", "Enums generate runtime code; stripping only removes erasable syntax."),
    reviewQuestion("r-editor", "editor-server", "The editor shows no errors but CI fails. First thing to check?", { version: "Whether the editor uses the workspace TypeScript version and tsconfig", cache: "Whether ESLint is off", emit: "Whether tsc emits" }, "version", "A bundled-vs-workspace TS mismatch is the usual cause."),
    reviewQuestion("r-eslint", "eslint-extra", "What does @typescript-eslint/no-explicit-any do?", { ban: "Reports explicit any annotations as lint errors", strip: "Removes any from the code", check: "Type-checks any usage" }, "ban", "It is a lint rule; tsc itself allows any."),
    reviewQuestion("r-typeaware", "eslint-extra", "Why do type-aware ESLint rules run slower?", { program: "They need the TypeScript program to know expression types", regex: "They use slower regexes", twice: "They run every rule twice" }, "program", "Type information requires loading the project, like tsc does."),
    reviewQuestion("r-pipeline", "pipeline-order", "Which combination gives the best safety per cost?", { all: "Editor + tsc --noEmit in CI + type-aware ESLint for unsafe patterns", runner: "Just tsx in production", editoronly: "Just the editor squiggles" }, "all", "Each layer catches what the others miss; the runner never checks."),
  ],

  summary: [
    "Runners (tsx, Node type stripping) execute without checking; tsc --noEmit checks",
    "Node strips only erasable syntax; enums and parameter properties need a transform",
    "The editor runs the real compiler live — fast feedback, tsc is the source of truth",
    "typescript-eslint adds style and unsafe-pattern rules tsc lacks",
    "Type-aware lint rules need the project loaded, so they are slower",
    "no-explicit-any and no-unsafe-* rules catch what the type system permits",
  ],

  sources: [
    { label: "Node.js docs: Running TypeScript natively", url: "https://nodejs.org/api/typescript.html" },
    { label: "tsx documentation", url: "https://tsx.is/" },
    { label: "TypeScript docs: TSConfig Reference", url: "https://www.typescriptlang.org/tsconfig" },
    { label: "VS Code docs: TypeScript", url: "https://code.visualstudio.com/docs/languages/typescript" },
    { label: "typescript-eslint: Getting Started", url: "https://typescript-eslint.io/getting-started" },
    { label: "typescript-eslint: no-explicit-any rule", url: "https://typescript-eslint.io/rules/no-explicit-any" },
  ],
};
