// Same shape as js-closures.js (learn_topics). Python code is shown, not run.
export default {
  topicId: "py-openapi",
  title: "OpenAPI and generated documentation",
  mystery:
    "A mobile team generated a client from the API's schema. Every method came back as `any`, and the docs page showed an empty object for each response. The API worked. The schema was generated, but it described nothing. What was missing from the routes?",
  minutes: 30,
  lang: "python",
  requires: ["py-fastapi-models", "py-docs-frameworks"],

  shortAnswer:
    "FastAPI builds an OpenAPI document from the routes, parameter types, response models and status codes, then serves it at /openapi.json with Swagger UI at /docs and ReDoc at /redoc. Typed responses make the document useful; untyped dicts leave empty schemas. Treat the file as a contract: diff it in CI, and hide or protect the docs in production.",

  ideas: [
    { id: "generated", text: "The schema is built from routes and models at startup; /docs and /redoc are views of the same document" },
    { id: "types-are-contract", text: "response_model, status codes and parameter types are the documented contract; an untyped dict documents nothing" },
    { id: "describe", text: "Docstrings, Field descriptions, examples, tags and app metadata turn a correct schema into a usable one" },
    { id: "hide", text: "Internal routes and the docs UI are public unless hidden or protected; hiding the UI does not hide the JSON" },
    { id: "version", text: "FastAPI emits OpenAPI 3.1 by default; older gateways and generators may need 3.0" },
    { id: "drift", text: "The schema is a versioned artifact: diff it in CI and regenerate clients when it changes" },
  ],

  misconceptions: [
    {
      id: "docs-decoration",
      belief: "OpenAPI is just the Swagger page for humans",
      correction:
        "It is a machine-readable contract. Client generators, gateways, mock servers and contract tests read it. A wrong schema breaks all of them.",
    },
    {
      id: "dict-schema",
      belief: "Returning a dict documents its keys automatically",
      correction:
        "Only a return annotation or response_model tells FastAPI the shape. A dict return becomes an object with no properties, so generated clients type it as any.",
    },
    {
      id: "hide-ui",
      belief: "Setting docs_url=None hides the API schema",
      correction:
        "/openapi.json is a separate route. Disable openapi_url too, or protect all three, or the schema stays public.",
    },
  ],

  sections: [
    {
      id: "generated",
      title: "One document, three views",
      simpler:
        "At startup FastAPI writes a JSON description of every route. Swagger UI and ReDoc are pages that read it, and /openapi.json serves it directly.",
      blocks: [
        {
          id: "gen-1",
          type: "text",
          body: `FastAPI assembles an OpenAPI document from what it already knows:

- every route and its methods become a **path** and an **operation**
- path, query, header and cookie parameters become **parameters**
- request and response models become **schemas**
- the status codes and descriptions become **responses**

The result is served at three places:

- \`/openapi.json\` — the document itself
- \`/docs\` — Swagger UI, which can send requests
- \`/redoc\` — ReDoc, which is easier to read

All three are on by default. The schema is built once and cached on the app, so a route added after startup does not appear until a restart.

Nothing is written by hand, which is the point: the documentation cannot drift from the route signatures unless the types are wrong.`,
        },
        {
          id: "gen-pic",
          type: "picture",
          diagram: "rest-resources",
          alt: "The collection /orders takes GET and POST; the item /orders/42 takes GET, PATCH and DELETE. Each method becomes a documented operation.",
        },
        {
          id: "gen-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Inventory API", version="1.0.0")

class Item(BaseModel):
    sku: str
    qty: int

@app.get("/items/{sku}", response_model=Item, tags=["items"])
async def read_item(sku: str) -> Item:
    return Item(sku=sku, qty=3)`,
        },
        {
          id: "gen-term",
          type: "terminal",
          title: "Read the generated document",
          steps: [
            "uv run uvicorn app.main:app --port 8000",
            "curl -s http://127.0.0.1:8000/openapi.json",
          ],
          command: "curl -s http://127.0.0.1:8000/openapi.json",
          windows:
            "PowerShell maps curl to Invoke-WebRequest. Use curl.exe, or open the URL in a browser.",
          expect:
            "A JSON object with openapi, info (title and version), paths (/items/{sku} with get) and components.schemas (Item with sku and qty). The same document drives /docs and /redoc.",
        },
        {
          id: "q-generated",
          type: "question",
          ideaId: "generated",
          kind: "choice",
          prompt: "Where does the schema on the /docs page come from?",
          options: [
            { id: "json", text: "It reads /openapi.json, which FastAPI built from the routes and models" },
            { id: "manual", text: "A hand-written YAML file in the repository" },
            { id: "traffic", text: "It records real requests and infers shapes" },
          ],
          answerId: "json",
          why: "Swagger UI is a viewer. The source is the generated OpenAPI document, built from signatures and models.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "contract",
      title: "Types are the documentation",
      simpler:
        "A response model and a status code become the documented response. Without them the schema says the body is an empty object, and client generators have nothing to work with.",
      blocks: [
        {
          id: "cont-1",
          type: "text",
          body: `Every part of the document has a source in the code:

| Document | Source |
|---|---|
| Path and method | The route decorator |
| Path and query parameters | The function parameters and their types |
| Request body | The Pydantic parameter model |
| Response body | \`response_model\` or the return annotation |
| Status and description | \`status_code\`, \`responses\` |
| Summary and description | The route's summary and docstring |

A route with \`-> dict\` and no \`response_model\` has no schema to document. FastAPI emits a generic object, and a generated TypeScript client turns it into \`any\`. The API still works; the contract is empty.

If a handler can fail, document the failure too:

\`\`\`python
@app.get(
    "/items/{sku}",
    response_model=Item,
    responses={404: {"description": "Unknown SKU"}},
)
\`\`\``,
        },
        {
          id: "cont-case",
          type: "realCase",
          title: "The SDK that typed every response as any",
          situation: "A frontend generated its API client from /openapi.json on every build. Two endpoints returned ORM rows as dict.",
          problem: "Those two methods came out as Promise<any>. Type errors vanished, a renamed field shipped unnoticed, and the frontend read undefined in production.",
          cause: "The routes had no response_model and a dict return annotation, so the schema described an object with no properties.",
          fix: "Each route gained a response_model with the public fields. The regenerated client had concrete types, and the next rename failed at compile time instead of at runtime.",
        },
        {
          id: "q-contract",
          type: "question",
          ideaId: "types-are-contract",
          kind: "choice",
          prompt: "A route is declared `async def get(sku: str) -> dict`. What does the schema say about the response body?",
          options: [
            { id: "empty", text: "A generic object with no properties" },
            { id: "keys", text: "It lists the keys the handler returns" },
            { id: "missing", text: "The route is left out of the schema", misconceptionId: "dict-schema" },
          ],
          answerId: "empty",
          why: "dict carries no shape. Without a model or annotation FastAPI cannot describe properties, so generators fall back to any.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "describe",
      title: "Make the document useful",
      simpler:
        "A correct schema still needs names, descriptions and examples. Those come from docstrings, Field and the app's metadata, not from a separate document.",
      blocks: [
        {
          id: "desc-1",
          type: "text",
          body: `Correct is the minimum. Useful documentation adds the context a signature cannot hold:

- **App metadata** — \`title\`, \`version\`, \`description\`, and \`openapi_tags\` to group routes.
- **Field descriptions and examples** — \`Field(description=..., examples=[...])\`. They appear in the schema, so generators and readers both see them.
- **Route summaries** — \`summary=\` for the short name; the docstring becomes the long description (Markdown works).
- **Stable operation ids** — \`operation_id="read_item"\` keeps generated method names from changing when a function is renamed.
- **Response descriptions** — \`response_description\` labels the success case.
- **Examples** — one realistic body is worth ten lines of prose.

What you should not do is write a second description by hand somewhere else. It will drift. Put the words where the generator reads them.`,
        },
        {
          id: "desc-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI(
    title="Inventory API",
    version="1.0.0",
    openapi_tags=[{"name": "items", "description": "Stock operations"}],
)

class Item(BaseModel):
    sku: str = Field(description="Stable product code", examples=["SKU-123"])
    qty: int = Field(ge=0, description="Units on hand")

@app.get(
    "/items/{sku}",
    response_model=Item,
    tags=["items"],
    summary="Read one item",
    operation_id="read_item",
    responses={404: {"description": "Unknown SKU"}},
)
async def read_item(sku: str) -> Item:
    """Return one item by its SKU.

    Raises a 404 when the SKU is unknown.
    """
    ...`,
        },
        {
          id: "q-describe",
          type: "question",
          ideaId: "describe",
          kind: "choice",
          prompt: "Which change documents a response field with a readable description and example?",
          options: [
            { id: "field", text: "Field(description=..., examples=[...]) on the model field" },
            { id: "comment", text: "A comment above the route" },
            { id: "readme", text: "A paragraph in the README" },
          ],
          answerId: "field",
          why: "Field metadata is copied into the schema, so the docs and generated clients see it. Comments and READMEs are invisible to the generator.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "hide",
      title: "The schema is also a map",
      simpler:
        "Every documented route is public information. Debug and admin endpoints belong in the same file unless you hide them or protect the whole document.",
      blocks: [
        {
          id: "hide-1",
          type: "text",
          body: `The schema lists every route with its parameters and a way to try it. That is a map for an attacker too.

- \`include_in_schema=False\` removes one route from the document. It does **not** remove the route; the URL still works.
- \`docs_url=None\`, \`redoc_url=None\` and \`openapi_url=None\` turn the three views off. Set all three when the public API should not advertise its schema.
- Behind a gateway, protect the paths instead: keep the schema for internal clients and require auth for it.

Remember that hiding a route is not authorization. An undocumented endpoint with no auth check is still callable by anyone who guesses the path.

Keep a separate internal app or a protected prefix for debug and admin work rather than relying on the schema flag alone.`,
        },
        {
          id: "hide-case",
          type: "realCase",
          title: "The debug route in the public docs",
          situation: "A public API served /docs in production. A developer added /internal/reset-cache with no auth, reasoning that it was not linked anywhere.",
          problem: "A researcher opened /docs, saw the route with its parameters and tried it. The cache dropped for every user during peak traffic.",
          cause: "The route was in the generated schema because nothing excluded it, and the docs UI was public. The path was never a secret.",
          fix: "Internal routes moved to a separate admin app behind auth and a private network. The public app disables docs and openapi in production.",
        },
        {
          id: "q-hide",
          type: "question",
          ideaId: "hide",
          kind: "choice",
          prompt: "You set `docs_url=None` on a public production app. Is the schema still reachable?",
          options: [
            { id: "json", text: "Yes: /openapi.json still serves it unless openapi_url is disabled too" },
            { id: "no", text: "No: the UI and the JSON are served by the same route", misconceptionId: "hide-ui" },
            { id: "auth", text: "No: disabling docs also adds auth to the schema" },
          ],
          answerId: "json",
          why: "The docs UI and the document are separate routes. Hide or protect openapi_url as well, and keep real authorization on the endpoints.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "version",
      title: "3.1 is not 3.0",
      simpler:
        "Modern FastAPI emits OpenAPI 3.1, which uses a newer JSON Schema. Some older tools only understand 3.0, so the version is a deploy decision.",
      blocks: [
        {
          id: "ver-1",
          type: "text",
          body: `FastAPI 0.99 and later emit **OpenAPI 3.1** by default. The change matters because 3.1 uses JSON Schema 2020-12:

- \`nullable\` is gone; a nullable value is a type union such as \`["string", "null"]\`.
- Schemas can carry \`examples\` inside the schema itself.
- The document is a JSON Schema dialect, not a near-cousin of one.

Most current tools handle it. Some API gateways, older client generators and importers still expect 3.0. If yours does, set the version explicitly:

\`\`\`python
app = FastAPI(openapi_version="3.0.3")
\`\`\`

Downgrading is a compatibility choice, not a fix for an invalid schema. Check the generated document after the change: a construct that only exists in 3.1 will be translated or dropped, and a client can silently lose a constraint.`,
        },
        {
          id: "ver-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from fastapi import FastAPI

# 3.1 by default
app = FastAPI(title="Inventory API")

# For a gateway or generator that only reads 3.0
legacy = FastAPI(title="Inventory API", openapi_version="3.0.3")`,
        },
        {
          id: "q-version",
          type: "question",
          ideaId: "version",
          kind: "choice",
          prompt: "A gateway rejects the schema and says it only supports OpenAPI 3.0. What is the direct fix?",
          options: [
            { id: "set", text: "Create the app with openapi_version=\"3.0.3\"" },
            { id: "yaml", text: "Convert the JSON file to YAML by hand" },
            { id: "remove", text: "Remove response models until it parses" },
          ],
          answerId: "set",
          why: "The version is a FastAPI option. Changing the output format does not change the schema version the gateway reads.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "drift",
      title: "Treat the schema like a lockfile",
      simpler:
        "Save the generated document and diff it in CI. A change then shows up in review, clients are regenerated on purpose, and nobody discovers the break in production.",
      blocks: [
        {
          id: "drift-1",
          type: "text",
          body: `A schema that only exists at runtime cannot be reviewed. Write it to a file and commit that file:

\`\`\`bash
uv run python -c "import json; from app.main import app; print(json.dumps(app.openapi(), indent=2))" > openapi.json
\`\`\`

In CI, regenerate and compare. A non-empty diff means the public contract changed. The reviewer can then decide whether it is additive (a new optional field) or breaking (a removed field, a new required one, a changed status).

Most breaking changes are invisible in a normal code review: renaming a field, tightening a constraint, changing 200 to 201. The diff makes them visible.

After an intended change, regenerate the clients and commit them with the API change, so the two never ship apart.`,
        },
        {
          id: "drift-term",
          type: "terminal",
          title: "Freeze and compare the schema",
          steps: [
            'uv run python -c "import json; from app.main import app; print(json.dumps(app.openapi(), indent=2))" > openapi.json',
            "git diff --exit-code openapi.json",
          ],
          command: "git diff --exit-code openapi.json",
          expect:
            "The first command writes the current schema. The second exits 0 when the file is unchanged. A schema change makes it exit 1 and print the diff, so CI fails until the file is committed with the code.",
        },
        {
          id: "q-drift",
          type: "question",
          ideaId: "drift",
          kind: "choice",
          prompt: "A CI job regenerates openapi.json and finds a diff. What does that mean?",
          options: [
            { id: "contract", text: "The public contract changed; review it and regenerate clients with the code" },
            { id: "noise", text: "The generator is non-deterministic and the job should be skipped" },
            { id: "runtime", text: "The app failed to start" },
          ],
          answerId: "contract",
          why: "A deterministic schema that differs is a contract change. Committing it with regenerated clients keeps the API and its consumers in step.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "response_model on every route that returns data",
      "Field descriptions and examples on public models",
      "operation_id when clients are generated",
      "A committed openapi.json diffed in CI",
      "include_in_schema=False or a protected schema for internal routes",
    ],
    avoid: [
      "Returning dicts and expecting a useful schema",
      "Leaving /docs and /openapi.json public in production",
      "Hand-writing a description that duplicates the schema",
      "Changing a response field without regenerating clients",
    ],
  },

  explain: {
    prompt:
      "Where does FastAPI's OpenAPI document come from, why does an untyped response break generated clients, and how should the schema be treated in a production deploy?",
    modelAnswer:
      "FastAPI builds the document from the route decorators, parameter annotations, request and response models and status codes, then serves it at /openapi.json with Swagger UI and ReDoc as views. A response model or return annotation supplies the response schema; with a dict return there is no shape, so the schema is an empty object and a generated client types the result as any. Descriptions and examples come from docstrings, Field metadata, summaries and app metadata, and they stay in sync because they live with the code. In production the schema is a map: include_in_schema=False hides one route from it but not the URL, docs_url=None hides the UI but not the JSON, and disabling or protecting all three is a separate decision. The document should be written to a file and diffed in CI so a field rename or a stricter constraint is reviewed as a contract change, and clients are regenerated in the same change.",
  },

  reviewQuestions: [
    {
      id: "r-source",
      ideaId: "generated",
      kind: "choice",
      prompt: "What produces a route's entry in /openapi.json?",
      options: [
        { id: "signature", text: "The decorator, annotations, models and status codes" },
        { id: "yaml", text: "A YAML file the developer maintains" },
        { id: "logs", text: "Request logs from the first day of traffic" },
      ],
      answerId: "signature",
      why: "FastAPI derives the document from the code at startup. Nothing is maintained separately.",
      difficulty: 1,
    },
    {
      id: "r-hide",
      ideaId: "hide",
      kind: "choice",
      prompt: "`include_in_schema=False` on a route does what?",
      options: [
        { id: "document", text: "Removes it from the document; the URL still works" },
        { id: "block", text: "Returns 404 for the route" },
        { id: "auth", text: "Adds a login requirement" },
      ],
      answerId: "document",
      why: "The flag changes documentation only. Authorization is a separate concern.",
      difficulty: 1,
    },
    {
      id: "r-drift",
      ideaId: "drift",
      kind: "choice",
      prompt: "Why commit the generated openapi.json?",
      options: [
        { id: "review", text: "So contract changes are visible in review and clients regenerate from the same artifact" },
        { id: "serve", text: "Because FastAPI cannot serve it otherwise" },
        { id: "speed", text: "Because loading a file is faster than generating it" },
      ],
      answerId: "review",
      why: "Runtime-only schemas hide breaking changes. A committed file makes the diff reviewable and keeps clients in step.",
      difficulty: 2,
    },
  ],

  summary: [
    "FastAPI generates OpenAPI from routes, annotations and models",
    "/openapi.json is the source; /docs and /redoc are viewers",
    "response_model and status codes are the documented contract",
    "Untyped dict responses become empty schemas and any-typed clients",
    "Descriptions and examples live in docstrings and Field metadata",
    "Hide or protect the schema in production; it maps the API",
    "Commit and diff the schema in CI, and regenerate clients with changes",
  ],

  sources: [
    { label: "FastAPI: Metadata and Docs URLs", url: "https://fastapi.tiangolo.com/tutorial/metadata/" },
    { label: "FastAPI: Extending OpenAPI", url: "https://fastapi.tiangolo.com/how-to/extending-openapi/" },
    { label: "FastAPI: Response Model", url: "https://fastapi.tiangolo.com/tutorial/response-model/" },
    { label: "OpenAPI Specification", url: "https://spec.openapis.org/oas/latest.html" },
    { label: "OpenAPI Initiative", url: "https://www.openapis.org/" },
  ],
};
