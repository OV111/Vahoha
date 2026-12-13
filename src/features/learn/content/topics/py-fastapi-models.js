// Same shape as js-closures.js (learn_topics). Python code is shown, not run.
export default {
  topicId: "py-fastapi-models",
  title: "Request and response models",
  mystery:
    "A profile endpoint started returning the whole user row. Nothing looked wrong in the app, but a scraper collected password hashes for a week. The route had no response model, so nothing removed the extra fields. What should have guarded the exit?",
  minutes: 30,
  lang: "python",
  requires: ["py-typed-containers", "api-validation"],

  shortAnswer:
    "Request and response bodies have different shapes. Use a Create model for input, a Patch model where every field is optional, and a separate Out model for output. response_model validates and filters what leaves, so internal fields such as a password hash cannot leak. Keep ORM rows out of the API: map them with from_attributes or a constructor.",

  ideas: [
    { id: "separate-shapes", text: "Input, update, output and database shapes differ; one shared model leaks fields and demands the wrong ones" },
    { id: "response-model", text: "response_model validates the response and drops every field it does not declare" },
    { id: "orm-mapping", text: "ORM objects need from_attributes or an explicit constructor before a response model can read them" },
    { id: "partial-update", text: "PATCH takes a model with optional fields, and model_dump(exclude_unset=True) only writes what the client sent" },
    { id: "json-safe", text: "model_dump(mode=\"json\") gives JSON-safe values; SecretStr and exclude=True keep secrets out of output" },
    { id: "contract", text: "response_model and status_code are the documented contract, not decoration" },
  ],

  misconceptions: [
    {
      id: "one-model",
      belief: "One model can serve the request, the database row and the response",
      correction:
        "The shapes differ. The request must not accept an id or a role; the response must not include a password hash; the table may have columns no client needs. Split them and map at the boundary.",
    },
    {
      id: "dict-same",
      belief: "Returning a dict is the same as returning a model",
      correction:
        "A dict has no declared shape: FastAPI documents an empty schema, filters nothing, and validates nothing. Extra keys are sent as they are.",
    },
    {
      id: "patch-resend",
      belief: "PATCH should require every field so the server has the full object",
      correction:
        "That is PUT. PATCH accepts a partial body and changes only the fields that were sent. A required model forces clients to resend data and risks overwriting it with defaults.",
    },
  ],

  sections: [
    {
      id: "shapes",
      title: "Three shapes, not one",
      simpler:
        "What a client sends, what the table stores and what the API returns are three different things. Give each its own model so none of them can leak into the others.",
      blocks: [
        {
          id: "shape-1",
          type: "text",
          body: `A user is one word and several shapes:

- \`UserCreate\` — email and password. It has no \`id\`, no \`is_admin\`, no \`created_at\`.
- \`UserPatch\` — every field optional, for a partial update.
- \`UserOut\` — id, email, created_at. It never has a password hash.
- The database row may have more: hashes, provider ids, soft-delete flags.

If one model is reused for all four, two things go wrong. The request accepts fields the client must not set, and the response sends fields the client must not see. Validation also fails in the wrong direction: an output needs \`id\`, an input does not.

Name the models after the direction, not the entity: \`UserCreate\`, \`UserUpdate\`, \`UserOut\`. The names make a leak visible in review.`,
        },
        {
          id: "shape-pic",
          type: "picture",
          diagram: "http-message",
          alt: "A request with a method line, headers and a JSON body, and a response with a status line, headers and a different JSON body.",
        },
        {
          id: "shape-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from datetime import datetime

from pydantic import BaseModel, EmailStr, Field

class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=12)

class UserPatch(BaseModel):
    email: EmailStr | None = None
    display_name: str | None = None

class UserOut(BaseModel):
    id: int
    email: EmailStr
    display_name: str | None
    created_at: datetime`,
        },
        {
          id: "q-shapes",
          type: "question",
          ideaId: "separate-shapes",
          kind: "choice",
          prompt: "Why should `UserCreate` not also be used as the response model?",
          options: [
            { id: "password", text: "It contains the password, and it has no id or created_at for the response" },
            { id: "faster", text: "It is slower to validate than a response model" },
            { id: "none", text: "It can be reused; FastAPI removes private fields automatically" },
          ],
          answerId: "password",
          why: "The create model is shaped around input. Reusing it exposes the password field and misses fields the response must return.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "output",
      title: "response_model guards the exit",
      simpler:
        "response_model is a filter and a check on the way out. It sends only declared fields, and it fails loudly if the handler returns something that does not fit.",
      blocks: [
        {
          id: "out-1",
          type: "text",
          body: `\`response_model\` does two jobs: it validates the handler's result, and it **filters** it to the declared fields. Anything extra is dropped, not sent.

\`\`\`python
@app.get("/users/{user_id}", response_model=UserOut)
async def get_user(user_id: int) -> UserOut:
    row = await db.users.find_one({"_id": user_id})
    return row   # password_hash and internal flags are removed
\`\`\`

The return annotation does the same job when \`response_model\` is absent, so prefer one of them on every route. \`-> dict\` opts out of both, and FastAPI documents the response as an object with no properties.

A response that violates its model is a **server bug**, not a client error: FastAPI raises \`ResponseValidationError\` and returns 500. That is the right signal — the handler promised a shape and produced another.

Use \`response_model_exclude_none=True\` only when a missing field and a null field really mean the same thing to clients.`,
        },
        {
          id: "out-case",
          type: "realCase",
          title: "The password hash in the profile response",
          situation: "A profile endpoint returned the ORM user object directly. It worked, the app showed the right name and avatar, and tests checked those two fields.",
          problem: "The response also contained hashed_password, stripe_customer_id and an internal risk score. A scraper collected the hashes for a week.",
          cause: "The route had no response_model and the return annotation was dict, so the ORM row was serialized exactly as stored. Nothing filtered the internal columns.",
          fix: "The route gained response_model=UserOut with five public fields. A test now asserts the exact key set, so a new column cannot appear in the response unnoticed.",
        },
        {
          id: "q-output",
          type: "question",
          ideaId: "response-model",
          kind: "choice",
          prompt: "A handler returns a dict with `id`, `email` and `password_hash`. The route declares `response_model=UserOut` (id, email). The response is:",
          options: [
            { id: "filtered", text: "id and email only: the extra key is dropped" },
            { id: "all", text: "All three keys, because the handler returned them", misconceptionId: "dict-same" },
            { id: "error", text: "A 400 telling the client about the extra key" },
          ],
          answerId: "filtered",
          why: "response_model filters the output to its declared fields. Extra keys never reach the client.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "orm",
      title: "Getting from a row to a response",
      simpler:
        "A response model reads dict keys by default. An ORM object has attributes instead, so either enable from_attributes or build the model yourself.",
      blocks: [
        {
          id: "orm-1",
          type: "text",
          body: `Pydantic expects a mapping by default. An ORM object is not a mapping, so one of two things must happen:

**Read attributes.** Set \`model_config = ConfigDict(from_attributes=True)\` on the response model. Pydantic then reads \`row.id\`, \`row.email\` and so on.

\`\`\`python
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
\`\`\`

**Map explicitly.** A small constructor is often clearer when names differ or a value needs computing:

\`\`\`python
def to_out(row: UserRow) -> UserOut:
    return UserOut(id=row.id, email=row.email)
\`\`\`

Without either, FastAPI raises a ResponseValidationError and the client gets 500, even though the row was found.

Load what the model needs before the session closes. A lazy relationship touched during serialization can fail after the request's session is gone.`,
        },
        {
          id: "orm-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from pydantic import BaseModel, ConfigDict

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str

@app.get("/users/{user_id}", response_model=UserOut)
async def get_user(user_id: int) -> UserOut:
    user = await session.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user   # read through attributes`,
        },
        {
          id: "q-orm",
          type: "question",
          ideaId: "orm-mapping",
          kind: "choice",
          prompt: "A response model has no `from_attributes` and the handler returns a SQLAlchemy object. What happens?",
          options: [
            { id: "500", text: "ResponseValidationError, sent as 500: the object is not a mapping" },
            { id: "empty", text: "An empty object is returned" },
            { id: "convert", text: "Pydantic converts it automatically" },
          ],
          answerId: "500",
          why: "Pydantic reads mappings unless from_attributes is on. The mismatch is a server-side bug, so FastAPI reports 500.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "patch",
      title: "PATCH changes only what was sent",
      simpler:
        "A PATCH body may contain one field or five. The handler must know the difference between a field that was not sent and a field sent as null, and must write only the ones that were sent.",
      blocks: [
        {
          id: "patch-1",
          type: "text",
          body: `PATCH is partial by definition. Give it a model where every field is optional, then take only the keys the client actually sent:

\`\`\`python
class UserPatch(BaseModel):
    email: EmailStr | None = None
    display_name: str | None = None

data = patch.model_dump(exclude_unset=True)
# {"email": "new@example.com"} — display_name is absent
\`\`\`

\`exclude_unset=True\` is the difference between "not mentioned" and "set to null". Without it, every field takes its default and writes that default to the row. \`exclude_none\` is not the same tool: it also drops an explicit null.

A required field in a patch model turns PATCH into PUT. Clients have to send the whole object, and a client that leaves a field out silently resets it.`,
        },
        {
          id: "patch-case",
          type: "realCase",
          title: "The name that vanished after a PATCH",
          situation: "A settings screen saved each field with its own PATCH request. The handler took a full user model and called `model_dump()`.",
          problem: "Changing an email erased the display name. Changing the display name erased the avatar. Users noticed before monitoring did.",
          cause: "The model's defaults filled every field the client had not sent, and model_dump wrote those defaults to the database.",
          fix: "The handler switched to a patch model with optional fields and exclude_unset=True. A partial body now updates only its own columns.",
        },
        {
          id: "q-patch",
          type: "question",
          ideaId: "partial-update",
          kind: "choice",
          prompt: "The body is `{\"email\": \"new@example.com\"}` and the model has `display_name: str | None = None`. Which dump updates only the email?",
          options: [
            { id: "exclude", text: "patch.model_dump(exclude_unset=True)" },
            { id: "plain", text: "patch.model_dump()" },
            { id: "none", text: "patch.model_dump(exclude_none=True)" },
          ],
          answerId: "exclude",
          why: "exclude_unset keeps only fields present in the input. The plain dump adds display_name=None, and exclude_none would also drop an explicit null.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "serialization",
      title: "JSON-safe output and hidden secrets",
      simpler:
        "A model dump is still Python: dates and UUIDs are objects. mode=\"json\" turns them into JSON-safe values, and SecretStr keeps a secret out of logs and reprs.",
      blocks: [
        {
          id: "ser-1",
          type: "text",
          body: `Pydantic v2 has two dumps:

- \`model_dump()\` keeps Python types: \`datetime\`, \`UUID\`, nested models.
- \`model_dump(mode="json")\` converts them to JSON-safe values: ISO strings, plain lists.

FastAPI does the JSON mode for a response automatically. Call it yourself when you write to a cache, a queue or a file.

Two ways to keep a value out:

- \`Field(exclude=True)\` removes it from every dump and from the response.
- \`SecretStr\` keeps the value but masks it in \`repr\` and in logs. Call \`.get_secret_value()\` at the moment you need it.

Never log a model that holds a raw token. \`repr(password)\` is one careless debug line away from a secret in the log pipeline.`,
        },
        {
          id: "ser-code",
          type: "code",
          lang: "python",
          runnable: false,
          source: `from datetime import datetime, UTC

from pydantic import BaseModel, Field, SecretStr

class Token(BaseModel):
    value: SecretStr
    user_id: int
    expires_at: datetime
    password_hash: str = Field(exclude=True)

t = Token(value="tok_live_123", user_id=7,
          expires_at=datetime.now(UTC), password_hash="...")

print(t)                    # value=SecretStr('**********')
print(t.model_dump())       # datetime object, no password_hash
print(t.model_dump(mode="json"))   # expires_at is an ISO string`,
        },
        {
          id: "q-serialization",
          type: "question",
          ideaId: "json-safe",
          kind: "choice",
          prompt: "You are writing a model with a datetime to a JSON cache. Which call produces a JSON-safe dict?",
          options: [
            { id: "json-mode", text: "model.model_dump(mode=\"json\")" },
            { id: "plain", text: "model.model_dump()" },
            { id: "str", text: "str(model)" },
          ],
          answerId: "json-mode",
          why: "mode=\"json\" converts datetimes, UUIDs and nested models to JSON-safe values. The plain dump still contains Python objects.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "contract",
      title: "The model is the contract",
      simpler:
        "The response model and status code are what the generated docs promise. Change them and every client generated from the schema changes too.",
      blocks: [
        {
          id: "contract-compare",
          type: "compare",
          wrong: `@app.post("/users")
async def create_user(payload: dict) -> dict:
    row = await repo.create(payload)
    return row`,
          right: `@app.post("/users", response_model=UserOut, status_code=201)
async def create_user(payload: UserCreate) -> UserOut:
    row = await repo.create(payload)
    return row`,
          why: "The typed version documents the input, the output and the status, validates both sides and filters the row. The dict version promises nothing and returns everything.",
        },
        {
          id: "contract-1",
          type: "text",
          body: `The response model feeds the OpenAPI schema, and so does \`status_code\`. That schema is not just a page at \`/docs\`: teams generate TypeScript clients, Go clients and contract tests from it.

A useful contract also names its parts:

- \`Field(description=..., examples=[...])\` explains one field.
- The route's docstring becomes the operation description.
- \`response_description\` labels the response.
- \`responses={404: {"description": "User not found"}}\` documents the failures too.

If the handler returns something the model does not describe, the contract is wrong even when the JSON looks fine. Fix the model in the same change as the code.`,
        },
        {
          id: "q-contract",
          type: "question",
          ideaId: "contract",
          kind: "choice",
          prompt: "Which pair documents a create endpoint as returning 201 with a specific body?",
          options: [
            { id: "both", text: "`status_code=201` and `response_model=UserOut`" },
            { id: "status", text: "Only `status_code=201`" },
            { id: "doc", text: "A comment above the route" },
          ],
          answerId: "both",
          why: "status_code documents the result and response_model documents the body. A comment is invisible to the schema.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A Create model for input and an Out model for output",
      "response_model on every route that returns data",
      "from_attributes for ORM rows, or an explicit mapper",
      "A patch model with optional fields and exclude_unset=True",
      "SecretStr and Field(exclude=True) for values that must not leave",
    ],
    avoid: [
      "One model for request, table and response",
      "Returning ORM rows with no response model",
      "model_dump() for a partial update",
      "Logging a model that contains a raw secret",
    ],
  },

  explain: {
    prompt:
      "Why are request and response models separate, what does response_model guarantee, and how does a PATCH handler avoid overwriting fields the client did not send?",
    modelAnswer:
      "Input and output have different shapes: a create request must not accept id or is_admin, and a response must not contain a password hash. Separate Create, Patch and Out models keep those directions honest and make the OpenAPI schema describe each one. response_model validates the handler's result and filters it to the declared fields, so extra keys never leave; a result that does not fit is a server bug and becomes a 500. ORM rows need from_attributes or an explicit constructor because Pydantic reads mappings by default. For PATCH, the model has optional fields and the handler dumps with exclude_unset=True, which writes only the keys the client sent and keeps untouched columns unchanged.",
  },

  reviewQuestions: [
    {
      id: "r-leak",
      ideaId: "response-model",
      kind: "choice",
      prompt: "A route returns an ORM user with `password_hash` and declares no response model. What protects the hash?",
      options: [
        { id: "nothing", text: "Nothing: the whole row is serialized" },
        { id: "pydantic", text: "Pydantic hides fields ending in _hash automatically" },
        { id: "fastapi", text: "FastAPI removes fields not in the return annotation" },
      ],
      answerId: "nothing",
      why: "Without a response model or a typed return, FastAPI serializes what the handler returned.",
      difficulty: 1,
    },
    {
      id: "r-orm",
      ideaId: "orm-mapping",
      kind: "choice",
      prompt: "A response model must read a SQLAlchemy object. What enables that?",
      options: [
        { id: "attributes", text: "model_config = ConfigDict(from_attributes=True)" },
        { id: "json", text: "response_model_exclude_none=True" },
        { id: "dict", text: "Returning the object as a dict first is required" },
      ],
      answerId: "attributes",
      why: "from_attributes tells Pydantic to read attributes instead of mapping keys.",
      difficulty: 2,
    },
    {
      id: "r-patch",
      ideaId: "partial-update",
      kind: "choice",
      prompt: "A PATCH body omits `display_name`. How does the handler leave that column alone?",
      options: [
        { id: "unset", text: "Dump with exclude_unset=True and update only those keys" },
        { id: "none", text: "Dump with exclude_none=True; an omitted field is the same as null" },
        { id: "all", text: "Dump everything and write the defaults" },
      ],
      answerId: "unset",
      why: "exclude_unset distinguishes an omitted field from an explicit null. exclude_none drops both.",
      difficulty: 2,
    },
  ],

  summary: [
    "Request, update, output and table shapes are different models",
    "response_model validates and filters the response",
    "An ORM row needs from_attributes or an explicit mapping",
    "PATCH dumps with exclude_unset=True and writes only what arrived",
    "model_dump(mode=\"json\") gives JSON-safe values",
    "status_code and response_model are the published contract",
  ],

  sources: [
    { label: "FastAPI: Request Body", url: "https://fastapi.tiangolo.com/tutorial/body/" },
    { label: "FastAPI: Response Model", url: "https://fastapi.tiangolo.com/tutorial/response-model/" },
    { label: "FastAPI: SQL Databases", url: "https://fastapi.tiangolo.com/tutorial/sql-databases/" },
    { label: "Pydantic: Models", url: "https://docs.pydantic.dev/latest/concepts/models/" },
    { label: "Pydantic: Serialization", url: "https://docs.pydantic.dev/latest/concepts/serialization/" },
  ],
};
