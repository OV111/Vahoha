// A topic in the learn_topics shape (backend/modules/learn/schemas/topic.schemas.js),
// kept in the bundle only until the API serves topics.
export default {
  topicId: "py-publishing",
  title: "Publishing to PyPI: build, twine, and trusted publishing",
  mystery: "A maintainer's PyPI API token leaked in a public GitHub Actions log. Within hours, a typosquatted release of their package was live — same name, same version number, one added dependency. PyPI now offers a way to publish with NO stored token at all. What replaced it?",
  minutes: 30,
  lang: "python",
  requires: ["py-packaging"],

  shortAnswer:
    "Publishing has two steps: build distributions (python -m build or uv build → dist/*.whl + *.tar.gz) then upload (twine upload or uv publish). Trusted publishing (OIDC) lets GitHub Actions authenticate to PyPI via short-lived tokens — no API token stored anywhere, eliminating the leak vector.",

  ideas: [
    { id: "build-dist", text: "python -m build / uv build produces dist/ with wheel + sdist from pyproject.toml" },
    { id: "twine", text: "twine upload dist/* pushes artifacts to PyPI/TestPyPI — checks metadata first" },
    { id: "testpypi", text: "TestPyPI is the rehearsal index — same flow, separate namespace, catches packaging bugs safely" },
    { id: "trusted-pub", text: "Trusted publishing: GitHub Actions OIDC token → PyPI exchanges it for a short-lived upload credential — no stored secret" },
    { id: "token-risk", text: "Long-lived PyPI tokens in CI secrets can leak via logs/artifacts — trusted publishing removes them entirely" },
    { id: "immutability", text: "PyPI releases are immutable — a bad upload can't be overwritten; you must bump the version" },
  ],

  misconceptions: [
    {
      id: "token-in-ci",
      belief: "Storing a PyPI API token in GitHub Secrets is safe enough",
      correction: "Secrets can leak via logs, compromised actions, or repo access — a leaked token = full publish rights. Trusted publishing (OIDC) eliminates stored credentials entirely.",
    },
    {
      id: "reupload-fix",
      belief: "If a release has a bug, re-upload the same version",
      correction: "PyPI files are immutable — same filename can't be re-uploaded. Fix, bump version, release again. (TestPyPI allows deletion for testing.)",
    },
    {
      id: "build-once",
      belief: "Build artifacts locally then upload from your laptop in CI",
      correction: "Build inside CI from the tagged commit — artifacts built on a dev machine can't be verified against the release commit.",
    },
  ],

  sections: [
    {
      id: "build-upload",
      title: "Build and upload: the manual path",
      simpler:
        "Two commands do it all: build creates dist/ artifacts from pyproject.toml; twine uploads them to PyPI (or TestPyPI for practice).",
      blocks: [
        {
          id: "bu-1",
          type: "text",
          body: `Local publishing flow:\n\n  uv build                    # → dist/mypackage-1.0.tar.gz + .whl\n  uvx twine check dist/*      # validate metadata BEFORE upload\n  uvx twine upload dist/* --repository testpypi   # rehearsal first\n  uvx twine upload dist/*      # real PyPI\n\nOr with uv alone: ` + "`uv publish`" + ` handles upload; ` + "`uv build`" + ` the artifacts.\n\nKey details:\n\n- **twine check** catches malformed metadata (bad README path, missing description) before PyPI rejects it\n- **--repository testpypi** — TestPyPI is a separate index with its own accounts; use it to verify the whole pipeline risk-free\n- **Repository config**: ` + "`~/.pypirc`" + ` maps repository names to URLs + credentials:\n\n  [testpypi]\n  repository = https://test.pypi.org/legacy/\n  username = __token__\n  password = pypi-...\n\n- **python -m build** is the stdlib-blessed builder (pip's build package); ` + "`uv build`" + ` wraps it faster\n- Version in filename must match [project].version — mismatch = rejection\n\nWhat gets uploaded: ONLY the two dist/ artifacts. Never upload .venv, tests, or docs — the wheel/sdist contents are defined by the build backend's config.`,
        },
        {
          id: "bu-terminal",
          type: "terminal",
          title: "Publish flow on the command line",
          steps: [
            "uv build",
            "uvx twine check dist/*",
            "uvx twine upload --repository testpypi dist/*",
          ],
          expect: "uv build lists dist/*.tar.gz and dist/*.whl. twine check prints 'PASSED' per artifact. The upload ends with 'View at https://test.pypi.org/project/<name>/<version>/'.",
        },
        {
          id: "q-twine",
          type: "question",
          ideaId: "build-dist",
          kind: "choice",
          prompt: "twine check dist/* before upload catches:",
          options: [
            { id: "metadata", text: "Metadata problems — bad long_description, missing fields — that PyPI would reject" },
            { id: "bugs", text: "Bugs in your code" },
            { id: "security", text: "Security vulnerabilities" },
          ],
          answerId: "metadata",
          why: "twine check validates package metadata structure — it doesn't run or audit your code.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "trusted",
      title: "Trusted publishing: no tokens at all",
      simpler:
        "PyPI trusted publishing lets GitHub Actions prove its identity with a short-lived OIDC token — PyPI issues upload credentials on the fly. No API token exists to steal.",
      blocks: [
        {
          id: "tp-1",
          type: "text",
          body: `The old way stored a PyPI API token in GitHub Secrets — powerful, long-lived, leakable.\n\nTrusted publishing (GA 2023) replaces it:\n\n1. On PyPI: project → Publishing → add a 'pending publisher' = your GitHub repo + workflow filename + environment\n2. In GitHub Actions: the job requests an OIDC token (id-token: write permission)\n3. PyPI's trusted-publisher endpoint verifies the OIDC claims (repo, workflow, environment) and returns SHORT-LIVED upload credentials\n4. twine/publish-action uses them — token expires in minutes\n\nGitHub Actions setup:\n\n  jobs:\n    release:\n      permissions:\n        id-token: write        # REQUIRED — enables OIDC\n      steps:\n        - uses: pypa/gh-action-pypi-publish@release/v1\n\nThe pypa publish action handles the OIDC exchange automatically when the pending publisher matches. Manual alternative: request the OIDC token and POST to PyPI's token endpoint yourself — the action is simpler.\n\nWhy it matters:\n\n- **No secret to leak** — OIDC tokens are minted per-run, expire in ~minutes, scoped to one repo+workflow\n- **Repo-scoped** — the publisher config binds to exact repo + workflow file + optional environment; a fork can't publish\n- **Audit trail** — PyPI logs which workflow published what\n- Works for TestPyPI too (same mechanism, test index)\n\nMigration: create pending publisher on PyPI → switch workflow to the publish action → revoke old API tokens. Existing projects keep working during transition.`,
        },
        {
          id: "tp-code",
          type: "code",
          lang: "yaml",
          runnable: false,
          source: `name: release\non:\n  push:\n    tags: ["v*"]\njobs:\n  publish:\n    runs-on: ubuntu-latest\n    environment: release        # optional, adds approval gate\n    permissions:\n      id-token: write             # OIDC — required for trusted publishing\n    steps:\n      - uses: actions/checkout@v4\n      - uses: astral-sh/setup-uv@v5\n      - run: uv build\n      - uses: pypa/gh-action-pypi-publish@release/v1`,
        },
        {
          id: "q-trusted",
          type: "question",
          ideaId: "trusted-pub",
          kind: "choice",
          prompt: "What does the OIDC token prove to PyPI in trusted publishing?",
          options: [
            { id: "identity", text: "That the request comes from the exact configured repo+workflow — PyPI verifies JWT claims and issues short-lived credentials" },
            { id: "ownership", text: "That you own the package name" },
            { id: "code", text: "That the code is safe" },
          ],
          answerId: "identity",
          why: "OIDC proves workflow identity (repo, ref, environment) — not code quality or ownership of anything else.",
          difficulty: 3,
        },
      ],
    },
    {
      id: "practice",
      title: "A safe release pipeline",
      simpler:
        "Tag → CI builds → TestPyPI rehearsal → trusted publish to PyPI. Each stage catches a different failure class before users see it.",
      blocks: [
        {
          id: "pr-1",
          type: "text",
          body: `Production release workflow:\n\n1. **Tag the commit** — ` + "`git tag v1.3.0 && git push --tags`" + ` — releases are immutable, the tag IS the release\n2. **CI triggers on tags** — build wheel+sdist from the tagged tree, run tests first\n3. **TestPyPI rehearsal** — upload to test index, ` + "`pip install --index-url testpypi`" + ` smoke-test the actual artifacts\n4. **Trusted publish** — OIDC exchange, upload to real PyPI, no stored token\n5. **GitHub Release** — attach dist/ artifacts + auto-generated notes\n\nFailure modes each stage catches:\n\n- Build stage: syntax errors, missing files, bad backend config\n- TestPyPI: metadata issues, install problems, filename/tag mistakes — all fixable by re-uploading to TEST\n- Real publish: only reached if test passed — and even then, PyPI immutability means a bad release needs a version bump\n\nNever: publish from a laptop with a stored token when CI trusted publishing is available; upload without twine check; skip TestPyPI for first-time packages.`,
        },
        {
          id: "pr-case",
          type: "realCase",
          title: "The token in the build log",
          situation: "A maintainer stored PYPI_TOKEN in GitHub Secrets and used twine upload in Actions. A third-party action they added printed its environment 'for debugging' — the token appeared in public build logs. Attackers published a malicious 0.0.1 of the package before the maintainer noticed.",
          problem: "Long-lived credentials + an action that logs env vars = instant compromise window.",
          cause: "API token had full publish scope and lived in CI secrets accessible to every action in the workflow.",
          fix: "Migrated to trusted publishing — no token exists. Added environment protection (required reviewer) so even a compromised workflow needs human approval to publish.",
        },
        {
          id: "q-pipeline",
          type: "question",
          ideaId: "immutability",
          kind: "choice",
          prompt: "You published v1.0.0 with a broken wheel. What's the fix?",
          options: [
            { id: "bump", text: "Fix, bump to v1.0.1, publish again — PyPI files are immutable" },
            { id: "reupload", text: "Re-upload v1.0.0" },
            { id: "delete", text: "Delete and republish same version" },
          ],
          answerId: "bump",
          why: "PyPI rejects duplicate filenames — releases are immutable by design.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "uv build or python -m build for artifacts",
      "twine check before every upload",
      "TestPyPI rehearsal for new/changed packaging",
      "Trusted publishing (OIDC) for all CI releases — no stored tokens",
      "GitHub environment protection for release approval gates",
    ],
    avoid: [
      "Long-lived PyPI API tokens in CI when trusted publishing is available",
      "Publishing without testing the built artifacts on TestPyPI first",
      "Building release artifacts on dev machines instead of CI",
      "Expecting to fix a release by re-uploading — versions are immutable",
    ],
  },

  explain: {
    prompt: "Explain the build/upload publishing flow, why trusted publishing is safer than API tokens, and what TestPyPI is for.",
    modelAnswer:
      "Publishing is two steps: build (python -m build or uv build produces dist/*.whl and *.tar.gz from pyproject.toml via the configured backend) then upload (twine upload or uv publish pushes them to an index). twine check validates metadata first; TestPyPI is a separate rehearsal index where the identical flow can be verified risk-free. Trusted publishing replaces stored API tokens: PyPI configures a 'pending publisher' bound to your exact GitHub repo+workflow, and in CI the job requests an OIDC token (id-token: write) — PyPI verifies the JWT claims and issues short-lived upload credentials. No long-lived secret exists to leak through logs or compromised actions, and the binding prevents forks from publishing. Releases are immutable — a bad upload requires a version bump, which is why TestPyPI rehearsal matters.",
  },

  reviewQuestions: [
    {
      id: "r-build",
      ideaId: "build-dist",
      kind: "choice",
      prompt: "python -m build / uv build produces:",
      options: [
        { id: "dist", text: "dist/ containing wheel + sdist built from pyproject.toml" },
        { id: "install", text: "An installed package" },
        { id: "test", text: "Test results" },
      ],
      answerId: "dist",
      why: "Build creates distribution artifacts; upload is the separate twine/publish step.",
      difficulty: 1,
    },
    {
      id: "r-twine",
      ideaId: "twine",
      kind: "choice",
      prompt: "TestPyPI's purpose:",
      options: [
        { id: "rehearse", text: "Rehearse the full publish flow safely — separate index, same mechanics" },
        { id: "beta", text: "Host beta versions of your package" },
        { id: "mirror", text: "Mirror real PyPI" },
      ],
      answerId: "rehearse",
      why: "TestPyPI lets you verify build+upload+install end-to-end without touching real PyPI.",
      difficulty: 1,
    },
    {
      id: "r-trusted",
      ideaId: "trusted-pub",
      kind: "choice",
      prompt: "Trusted publishing's security win over API tokens:",
      options: [
        { id: "no-secret", text: "No long-lived credential exists — OIDC tokens are short-lived and workflow-scoped" },
        { id: "faster", text: "Faster uploads" },
        { id: "free", text: "It's free" },
      ],
      answerId: "no-secret",
      why: "Removing the stored token removes the leak vector entirely.",
      difficulty: 2,
    },
    {
      id: "r-immutable",
      ideaId: "immutability",
      kind: "choice",
      prompt: "PyPI releases are immutable because:",
      options: [
        { id: "supply", text: "Re-uploading same-version artifacts would enable silent supply-chain swaps — version bumps preserve audit trail" },
        { id: "storage", text: "Storage limits" },
        { id: "speed", text: "Faster indexing" },
      ],
      answerId: "supply",
      why: "Immutability guarantees what users installed yesterday is what they get today.",
      difficulty: 2,
    },
  ],

  summary: [
    "uv build / python -m build → dist/*.whl + *.tar.gz",
    "twine check validates metadata; twine upload pushes to PyPI/TestPyPI",
    "TestPyPI = full rehearsal index — use it for every packaging change",
    "Trusted publishing: OIDC proves repo+workflow identity — no stored token",
    "Releases are immutable — fix forward with a version bump",
  ],

  sources: [
    { label: "PyPI: Trusted publishers", url: "https://docs.pypi.org/trusted-publishers/" },
    { label: "pypa/gh-action-pypi-publish", url: "https://github.com/pypa/gh-action-pypi-publish" },
    { label: "TestPyPI", url: "https://test.pypi.org/" },
    { label: "twine documentation", url: "https://twine.readthedocs.io/" },
  ],
};
