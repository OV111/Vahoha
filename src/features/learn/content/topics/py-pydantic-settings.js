// Same shape as js-closures.js (learn_topics). Python code is shown, not run.
export default {
  topicId: "py-pydantic-settings",
  title: "Typed settings and configuration",
  mystery:
    "A service was deployed with DEBUG=false. Debug mode came on anyway, stack traces reached users, and the deploy dashboard stayed green. The code had read the string \"false\" as a boolean. What should have checked the value before the app started?",
  minutes: 30,
  lang: "python",
  requires: ["py-typed-containers", "py-environments"],

  shortAnswer:
    "pydantic-settings reads environment variables and .env files into one typed Settings model. Missing or malformed values fail at startup instead of in a request, booleans and URLs are converted properly, and SecretStr keeps secrets out of logs. Build it once, cache it, and hand it to routes through Depends.",

  ideas: [
    { id: "one-settings", text: "One Settings model is the only place configuration is read; everything else receives the object" },
    { id: "fail-fast", text: "Configuration is validated when the process starts, so a bad value stops the deploy, not a request" },
    { id: "precedence", text: "Init arguments beat environment variables, which beat .env, which beat defaults; aliases choose the variable name" },
    { id: "secrets", text: "SecretStr masks a secret in reprs and logs; the real value is requested at the point of use" },
    { id: "cached", text: "Build settings once and cache them; tests clear the cache or override the dependency" },
    { id: "nested", text: "Nested models group related settings, and env_nested_delimiter names them with a double underscore" },
  ],

  misconceptions: [
    {
      id: "os-environ",
      belief: "os.environ.get with a default is enough for configuration",
      correction:
        "It returns a string or a silent default. \"false\" is truthy, an int conversion can raise at import, and a typo just returns the default. A typed model catches all three.",
    },
    {
      id: "rebuild",
      belief: "Build Settings on every request so configuration changes apply immediately",
      correction:
        "Environment variables are fixed for the life of the process. Rebuilding reads the same values and wastes work; a config change needs a restart or a redeploy.",
    },
    {
      id: "dotenv-commit",
      belief: "A committed .env keeps the team in sync",
      correction:
        "It puts every secret in git history. Commit .env.example with the names and safe defaults; each environment supplies its own values.",
    },
  ],

  sections: [
    {
      id: "why",
      title: "Strings, defaults and silent typos",
      simpler:
        "The environment gives you strings. Reading them one by one hides mistakes until something breaks, and a typo looks exactly like an unset variable.",
      blocks: [
        {
          id: "why-1",
          type: "text",
          body: `\`os.environ\` returns a string or raises \`KeyError\`. \`.get()\` trades the error for a default. Both leave the hard parts to every call site:

- A typo in the name returns the default, so the misconfiguration looks like a normal value.
- A number arrives as text. \`int(os.environ["PORT"])\` raises at import if someone writes \`8000.0\`.
- A boolean is not a boolean. \`bool("false")\` is \`True\`, and so is \`bool("0")\` and \`bool("off")\`.
- The same variable may be read in four files with four defaults.

One typed object fixes all four at once. It reads the environment, converts each value with Pydantic, reports every bad field in one error, and returns a normal Python object to the rest of the app.`,
        },
        {
          id: "why-pic",
          type: "picture",
          diagram: "validation-edge",
          alt: "Input reaches the validation step first; bad values go back with field errors, and only the clean value continues.",
        },
        {
          id: "why-compare",
          type: "compare",
          wrong: `DEBUG = os.environ.get("DEBUG", "false")   # "false" is truthy
PORT = int(os.environ["PORT"])              # KeyError at import
DB = os.environ.get("DATABSE_URL")           # typo, silent None`,
          right: `class Settings(BaseSettings):
    debug: bool = False
    port: int = 8000
    database_url: PostgresDsn`,
          why: "The typed model converts \"false\" to False, reports a missing URL, and turns a typo into a missing required field instead of None.",
        },
        {
          id: "q-why",
          type: "question",
          ideaId: "one-settings",
          kind: "choice",
          prompt: "A shell exports `DEBUG=false`. The service runs `if os.environ.get(\"DEBUG\"): enable_debug()`. What happens?",
          options: [
            { id: "on", text: "Debug turns on: any non-empty string is truthy" },
            { id: "off", text: "Debug stays off: Python parses \"false\" as a boolean" },
            { id: "error", text: "It raises a ValueError" },
          ],
          answerId: "on",
          why: "os.environ hands back the string \"false\". A typed bool field is what converts it to False.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "model",
      title: "One Settings model",
      simpler:
        "Declare each setting once with its type and default. pydantic-settings reads the matching environment variable and gives you a validated object.",
      blocks: [
        {
          id: "model-1",
          type: "text",
          body: `\`BaseSettings\` lives in the separate **pydantic-settings** package in Pydantic v2:

\`\`\`python
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="APP_",
        extra="ignore",
    )

    database_url: PostgresDsn
    secret_key: SecretStr
    debug: bool = False
    port: int = Field(default=8000, ge=1, le=65535)
\`\`\`

\`env_prefix="APP_"\` means the field \`database_url\` reads \`APP_DATABASE_URL\`. A field with no default is **required**: startup fails with a clear error if it is missing.

The field type is the validation. \`PostgresDsn\` rejects a URL that is not PostgreSQL, \`bool\` accepts true/false/1/0/yes/no, and \`Field(ge=1, le=65535)\` rejects a port outside the range. No manual conversion remains.`,
        },
        {
          id: "model-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from pydantic import Field, PostgresDsn, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="APP_",
        extra="ignore",
    )

    database_url: PostgresDsn
    secret_key: SecretStr
    debug: bool = False
    port: int = Field(default=8000, ge=1, le=65535)

settings = Settings()
print(settings.debug)        # a real bool
print(settings.secret_key)   # SecretStr('**********')`,
        },
        {
          id: "model-term",
          type: "terminal",
          title: "Install and inspect the settings",
          steps: ['uv add pydantic-settings', 'uv run python -c "from app.config import Settings; print(Settings().model_dump())"'],
          command: 'uv run python -c "from app.config import Settings; print(Settings().model_dump())"',
          expect:
            "uv adds pydantic-settings. The Python one-liner prints a dict of the settings; SecretStr appears as a masked value. If a required variable is missing, Pydantic prints a ValidationError naming the field instead of starting the app.",
        },
        {
          id: "q-model",
          type: "question",
          ideaId: "secrets",
          kind: "choice",
          prompt: "`secret_key: SecretStr` is printed by a startup log line. What appears?",
          options: [
            { id: "masked", text: "A masked value such as SecretStr('**********')" },
            { id: "raw", text: "The raw key, because print calls str()" },
            { id: "empty", text: "An empty string" },
          ],
          answerId: "masked",
          why: "SecretStr masks repr and str. The real value is only available through get_secret_value(), which makes an accidental log safe.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "precedence",
      title: "Where a value comes from",
      simpler:
        "Arguments passed in code win, then real environment variables, then the .env file, then the defaults. Nested settings use a double underscore in the variable name.",
      blocks: [
        {
          id: "prec-1",
          type: "text",
          body: `Settings resolves each field from the highest source that has it:

1. **Init arguments** — \`Settings(debug=True)\` in a test.
2. **Environment variables** — what the platform or shell exports.
3. **The .env file** — convenient locally, usually absent in production.
4. **Secrets files** — \`secrets_dir\` for mounted files.
5. **Field defaults** — the last resort.

The order matters in tests and in production. A stray variable in the shell beats the .env file, and an init argument beats both.

Names can be mapped. \`validation_alias=AliasChoices("DATABASE_URL", "DB_URL")\` accepts either spelling, which helps during a migration. Keep new code on one name and use the alias only for the transition.

Nested models group related fields. With \`env_nested_delimiter="__"\`, \`APP_DB__PORT=6543\` fills \`settings.db.port\`.`,
        },
        {
          id: "prec-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from pydantic import AliasChoices, BaseModel, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class DB(BaseModel):
    host: str = "localhost"
    port: int = 5432

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="APP_",
        env_nested_delimiter="__",
    )

    database_url: str = Field(
        validation_alias=AliasChoices("APP_DATABASE_URL", "DATABASE_URL"),
    )
    db: DB = DB()

# APP_DB__PORT=6543  ->  settings.db.port == 6543
# DATABASE_URL=...   ->  settings.database_url is set`,
        },
        {
          id: "q-precedence",
          type: "question",
          ideaId: "precedence",
          kind: "choice",
          prompt: "The shell exports `APP_DEBUG=true`, and `.env` contains `APP_DEBUG=false`. What does Settings read?",
          options: [
            { id: "env", text: "true: the real environment beats the .env file" },
            { id: "dotenv", text: "false: the .env file is read last" },
            { id: "error", text: "A conflict error" },
          ],
          answerId: "env",
          why: "A real environment variable outranks the dotenv file. Only init arguments rank higher.",
          difficulty: 1,
        },
        {
          id: "q-nested",
          type: "question",
          ideaId: "nested",
          kind: "choice",
          prompt: "With `env_prefix=\"APP_\"` and `env_nested_delimiter=\"__\"`, which variable sets `settings.db.port`?",
          options: [
            { id: "nested", text: "APP_DB__PORT" },
            { id: "dot", text: "APP_DB.PORT" },
            { id: "flat", text: "APP_PORT" },
          ],
          answerId: "nested",
          why: "The prefix applies to the outer model, and the double underscore separates each nested level.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "wiring",
      title: "Build once, hand it around",
      simpler:
        "Startup should build one Settings object. Cache it, give it to routes through Depends, and let tests replace it.",
      blocks: [
        {
          id: "wire-1",
          type: "text",
          body: `\`\`\`python
from functools import lru_cache
from typing import Annotated

from fastapi import Depends

@lru_cache
def get_settings() -> Settings:
    return Settings()

SettingsDep = Annotated[Settings, Depends(get_settings)]
\`\`\`

The cache means one object per process, built on first use. Routes ask for \`SettingsDep\` instead of importing a module-level singleton, so a test can override the dependency:

\`\`\`python
app.dependency_overrides[get_settings] = lambda: Settings(debug=True)
\`\`\`

If a test changes \`os.environ\` and calls \`get_settings()\` directly, call \`get_settings.cache_clear()\` first. Otherwise the old object comes back and the test asserts yesterday's config.

Build it during lifespan if you want the failure at startup even when no request has arrived yet. A lazy first use is fine too, as long as the health check touches it.`,
        },
        {
          id: "wire-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from functools import lru_cache
from typing import Annotated

from fastapi import Depends, FastAPI

app = FastAPI()

@lru_cache
def get_settings() -> Settings:
    return Settings()

SettingsDep = Annotated[Settings, Depends(get_settings)]

@app.get("/info")
async def info(settings: SettingsDep) -> dict:
    return {"debug": settings.debug, "port": settings.port}`,
        },
        {
          id: "q-wiring",
          type: "question",
          ideaId: "cached",
          kind: "choice",
          prompt: "A test sets `os.environ[\"APP_DEBUG\"] = \"true\"` and calls `get_settings()`, but still sees the old value. Why?",
          options: [
            { id: "cache", text: "lru_cache kept the object from the first call; clear the cache first" },
            { id: "reload", text: "The module must be reinstalled" },
            { id: "prefix", text: "The prefix does not apply in tests" },
          ],
          answerId: "cache",
          why: "The cache is the point: one object per process. Tests that change the environment must clear it or override the dependency.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "ops",
      title: "Configuration in production",
      simpler:
        "Local values live in .env. Production values come from the platform's environment or secret store, and the app must refuse to start when one is missing.",
      blocks: [
        {
          id: "ops-1",
          type: "text",
          body: `The environments differ, the model does not:

- **Local** — \`.env\` next to the project, listed in \`.gitignore\`.
- **CI** — variables from the CI secret store, never a committed file.
- **Production** — variables set in the platform (Render, Fly, Kubernetes) or mounted secret files. No \`.env\` in the image.

Commit \`.env.example\` with every required name and a safe placeholder, so a new machine knows what to provide. The example is documentation, not config.

Make the health check touch the settings object. A deploy that starts, passes a shallow health check and then fails on the first user request looks healthy for minutes. Instantiating the settings in lifespan turns that into a failed deploy, which is easier to see and easier to roll back.

Rotating a secret is a restart. Treat configuration like code: reviewed, versioned in the platform, and changed through a deploy.`,
        },
        {
          id: "ops-case-1",
          type: "realCase",
          title: "The debug flag that read as true",
          situation: "A service read `DEBUG = os.environ.get(\"DEBUG\", \"false\")` and enabled debug middleware when the value was truthy.",
          problem: "Production ran with DEBUG=false in the platform, yet debug mode was on: stack traces and SQL appeared in 500 responses.",
          cause: "The environment returned the string \"false\", and every non-empty string is truthy in Python. Nobody had converted it.",
          fix: "A Settings model declared `debug: bool = False`. The deploy then read the value as False, and a typo in the name became a validation error instead of a silent default.",
        },
        {
          id: "ops-case-2",
          type: "realCase",
          title: "The healthy deploy with no database",
          situation: "A new environment was missing DATABASE_URL. The health endpoint returned 200 because it only checked that the process was alive.",
          problem: "The first real request returned 500 after a 30-second timeout. The platform reported the deploy as healthy the whole time.",
          cause: "Settings were read lazily, on the first route that needed them, and the health check never touched them.",
          fix: "Settings are built during lifespan and the health check reads the database through the pool. A missing URL now fails startup, so the deploy is marked failed before it receives traffic.",
        },
        {
          id: "q-ops",
          type: "question",
          ideaId: "fail-fast",
          kind: "choice",
          prompt: "When should a missing required setting be discovered?",
          options: [
            { id: "startup", text: "At startup, so the deploy fails before serving traffic" },
            { id: "request", text: "On the first request that needs it" },
            { id: "weekly", text: "When someone notices the errors in a weekly report" },
          ],
          answerId: "startup",
          why: "Configuration is a deploy-time fact. Failing at startup stops a broken version before users see it.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "One Settings model for every environment variable the app reads",
      "Strict types for ports, URLs, booleans and durations",
      "SecretStr for keys, tokens and passwords",
      "lru_cache plus a FastAPI dependency for one object per process",
      "Nested models for database, mail and third-party groups",
    ],
    avoid: [
      "os.environ reads scattered through the code",
      "A committed .env file",
      "Rebuilding settings per request",
      "Defaulting a required secret so the app starts without it",
    ],
  },

  explain: {
    prompt:
      "What does a typed Settings model give you over os.environ, how does pydantic-settings choose a value, and how should FastAPI hand settings to a route?",
    modelAnswer:
      "os.environ returns strings and silent defaults: a typo looks like an unset variable, \"false\" is truthy, and a number can raise at import. A BaseSettings model declares each field once with a real type and a default. Pydantic converts booleans, URLs and ports, reports every bad field in one ValidationError, and fails at startup when a required value is missing. Values resolve from init arguments first, then environment variables, then the .env file, then secrets files, then defaults; env_prefix and validation_alias control the names, and env_nested_delimiter groups nested models. In FastAPI, get_settings with lru_cache builds one object per process and a Depends hands it to routes; tests clear the cache or override the dependency. SecretStr keeps secrets out of logs, and .env stays local while production uses the platform's environment or secret store.",
  },

  reviewQuestions: [
    {
      id: "r-bool",
      ideaId: "one-settings",
      kind: "choice",
      prompt: "Why is `bool(os.environ.get(\"DEBUG\"))` the wrong check?",
      options: [
        { id: "string", text: "It is true for any non-empty string, including \"false\"" },
        { id: "none", text: "It raises when the variable is missing" },
        { id: "case", text: "It only accepts uppercase values" },
      ],
      answerId: "string",
      why: "The environment returns text. A typed bool field is what converts \"false\" to False.",
      difficulty: 1,
    },
    {
      id: "r-order",
      ideaId: "precedence",
      kind: "choice",
      prompt: "Which source wins for a field that appears in both the .env file and the real environment?",
      options: [
        { id: "env", text: "The real environment" },
        { id: "dotenv", text: "The .env file" },
        { id: "default", text: "The field default" },
      ],
      answerId: "env",
      why: "Environment variables outrank the dotenv file; only init arguments outrank both.",
      difficulty: 1,
    },
    {
      id: "r-secret",
      ideaId: "secrets",
      kind: "choice",
      prompt: "How do you get the real value out of a SecretStr?",
      options: [
        { id: "method", text: "secret.get_secret_value()" },
        { id: "str", text: "str(secret)" },
        { id: "attr", text: "secret.value" },
      ],
      answerId: "method",
      why: "SecretStr masks repr and str on purpose. get_secret_value() is the explicit way to read it.",
      difficulty: 2,
    },
  ],

  summary: [
    "Environment values are strings; a typed model converts and checks them",
    "One Settings model replaces scattered os.environ reads",
    "Required values fail at startup, not on the first request",
    "Init > environment > .env > secrets files > defaults",
    "SecretStr keeps secrets out of reprs and logs",
    "Cache one object and hand it to routes through Depends",
  ],

  sources: [
    { label: "pydantic-settings", url: "https://docs.pydantic.dev/latest/concepts/pydantic_settings/" },
    { label: "FastAPI: Settings and Environment Variables", url: "https://fastapi.tiangolo.com/advanced/settings/" },
    { label: "Pydantic: Secret Types", url: "https://docs.pydantic.dev/latest/concepts/types/#secret-types" },
    { label: "The Twelve-Factor App: Config", url: "https://12factor.net/config" },
  ],
};
