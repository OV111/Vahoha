// Same shape as js-fetch.js (learn_topics). Axios client instances and
// interceptors for the MERN frontend.
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "axios-client",
  title: "Axios instance: baseURL and interceptors",
  mystery: "Every API call carried the same 12 lines of ceremony — base URL, JSON headers, attaching the token, unwrapping errors. Then someone forgot the token on ONE new call and it 401'd in production.",
  minutes: 30,
  lang: "jsx",
  requires: ["js-fetch", "auth-sessions"],

  shortAnswer:
    "An Axios instance (axios.create({ baseURL })) centralizes shared config: base URL, timeouts, headers. Request interceptors run before every call — attach the auth token there once. Response interceptors run after — normalize errors, refresh-and-retry on 401, unwrap envelopes. One configured client replaces scattered fetch boilerplate and guarantees every call gets the same auth and error handling.",

  ideas: [
    { id: "instance", text: "axios.create({ baseURL, timeout }) makes a client with shared defaults — paths become relative" },
    { id: "req-interceptor", text: "Request interceptors mutate config before send — the single place to attach Authorization" },
    { id: "res-interceptor", text: "Response interceptors see every reply — normalize errors, retry on 401, unwrap { data } envelopes" },
    { id: "reject-chain", text: "Interceptors must return the config/response or a rejected promise — forgetting return silently breaks the chain" },
    { id: "401-refresh", text: "A response interceptor can catch 401, refresh the token once, and retry the original request" },
    { id: "fetch-vs-axios", text: "fetch works fine for simple calls; Axios earns its place when you need interceptors, timeouts, progress, or request cancellation at scale" },
  ],

  misconceptions: [
    {
      id: "axios-required",
      belief: "You must use Axios for React apps",
      correction: "fetch + a thin wrapper covers most apps. Axios's real value is interceptors and request lifecycle hooks — adopt it when you have cross-cutting concerns (auth, refresh, error normalization), not by default.",
    },
    {
      id: "interceptor-forget",
      belief: "An interceptor that doesn't return anything still works",
      correction: "Interceptors are promise-chain stages — returning undefined resolves with undefined and the request/response becomes nothing. Always return config or response.",
    },
    {
      id: "token-in-call",
      belief: "Attach the token per call: api.get(url, { headers: { Authorization } })",
      correction: "Per-call headers get forgotten on the next endpoint — exactly the production 401. A request interceptor attaches it to EVERY call, guaranteed.",
    },
    {
      id: "retry-loop",
      belief: "Retrying a 401 in the interceptor is always safe",
      correction: "Retry loops forever if the refresh itself fails or the token is truly invalid. Guard with a flag/queue so the retried request can't trigger another refresh.",
    },
  ],

  sections: [
    {
      id: "instance",
      title: "One client, shared config",
      simpler:
        "The Axios instance is the company phone system: every call goes through the same operator who knows the extension (baseURL), the passcode (headers) and the escalation path (interceptors).",
      blocks: [
        text(
          "instance-1",
          `Create the client once, import it everywhere:

\`\`\`js
// src/lib/api.js
import axios from "axios";
import { getAccessToken } from "./session";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = \`Bearer \${token}\`;
  return config; // MUST return — the chain resolves with this
});
\`\`\`

Every call site shrinks to \`api.get("/posts")\` — no base URL, no headers, no token plumbing. In dev, \`baseURL: "/api"\` pairs with the Vite proxy (vite-proxy topic) so requests hit Express without CORS.`,
        ),
        {
          id: "instance-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Interceptor chain, simulated",
          source: `// What a request interceptor does to each call
const calls = [];
const api = {
  get(path) {
    const config = { url: path, headers: {} };
    // request interceptor: attach token once, for every call
    const token = "tok_123";
    if (token) config.headers.Authorization = "Bearer " + token;
    calls.push(config);
    return Promise.resolve({ data: [] });
  },
};

api.get("/posts");
api.get("/users/7");
api.get("/admin/stats");
console.log(calls.map((c) => c.url + " " + c.headers.Authorization));`,
          output: [
            '"/posts Bearer tok_123" "/users/7 Bearer tok_123" "/admin/stats Bearer tok_123"',
          ],
        },
        question(
          "q-baseurl",
          "instance",
          "baseURL: '/api' means api.get('/posts') requests…",
          {
            joined: "/api/posts",
            absolute: "https://api.example.com/posts",
            posts: "/posts",
          },
          "joined",
          "Axios concatenates baseURL + the relative path — call sites never repeat the prefix.",
        ),
        question(
          "q-return",
          "reject-chain",
          "A request interceptor forgets to return config. Result?",
          {
            undef: "The request resolves with undefined — headers/URL lost, call breaks",
            fine: "Nothing — interceptors are optional",
            retry: "Axios retries automatically",
          },
          "undef",
          "Interceptors are promise stages; undefined return = undefined config. Always return config (or a rejected promise).",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "interceptors",
      title: "Response interceptors: errors and refresh",
      simpler:
        "The response interceptor is the customs officer on the way back: every parcel gets inspected once — bad ones get stamped and rerouted to the error handler, expired passports (401s) get renewed and re-shipped.",
      blocks: [
        text(
          "interceptors-1",
          `Response interceptors see every reply — the place for cross-cutting response logic:

\`\`\`js
api.interceptors.response.use(
  (response) => response,               // happy path: pass through
  async (error) => {
    const status = error.response?.status;

    if (status === 401 && !error.config._retried) {
      error.config._retried = true;      // guard against loops
      const token = await refreshToken();
      error.config.headers.Authorization = \`Bearer \${token}\`;
      return api.request(error.config);  // retry the ORIGINAL request
    }

    // normalize: turn AxiosError into your app's error shape
    return Promise.reject(toAppError(error));
  },
);
\`\`\`

Two traps: the \`_retried\` flag (without it, a still-invalid token loops forever), and returning \`Promise.reject\` on failure — swallowing the error resolves the call with undefined.`,
        ),
        question(
          "q-401",
          "401-refresh",
          "A 401 arrives in the response interceptor. Safe retry pattern needs…",
          {
            flag: "A _retried flag so the retried request can't trigger another refresh loop",
            none: "Nothing special — just retry",
            sleep: "A setTimeout delay",
          },
          "flag",
          "If the new token is also rejected you'd loop forever — mark the config so it only retries once.",
          { difficulty: 3 },
        ),
        question(
          "q-reject",
          "reject-chain",
          "In the error branch you must…",
          {
            reject: "Return Promise.reject(err) or rethrow — never resolve with undefined",
            resolve: "Return the error as data",
            null: "Return null",
          },
          "reject",
          "Resolving with undefined makes api.get() 'succeed' with no data — the bug hides until a component crashes reading .data.",
        ),
        realCase(
          "interceptors-case",
          "The silent undefined that crashed checkout",
          "A response interceptor 'handled' errors by logging them but forgot the reject. Checkout's api.post resolved successfully with undefined; the success handler read response.data.orderId.",
          "Checkout showed 'Order undefined' on every failed payment — and analytics counted them as successes.",
          "The interceptor swallowed rejections, converting failures into fake successes.",
          "Rewrote the error branch to Promise.reject(normalizedError); failures surfaced properly and metrics corrected.",
        ),
      ],
    },
    {
      id: "errors",
      title: "Error shapes and timeouts",
      simpler:
        "Every failed call should arrive at your code looking the same — one error type your UI knows how to render, with a status you can branch on.",
      blocks: [
        text(
          "errors-1",
          `Axios errors carry \`error.response\` (the server replied), \`error.request\` (sent, no reply — timeout/network) or neither (setup failed). Normalize once in the interceptor:

\`\`\`js
function toAppError(error) {
  if (error.response) {
    // server answered: 4xx/5xx with a body
    return { status: error.response.status, message: error.response.data?.message || "Request failed" };
  }
  if (error.code === "ECONNABORTED") return { status: 0, message: "Request timed out" };
  return { status: 0, message: "Network error" };
}
\`\`\`

Set \`timeout\` on the instance — a hung request otherwise waits on the browser's default (~minutes). Components then handle ONE error shape: \`err.status === 404\` etc., instead of digging through AxiosError internals at every call site.`,
        ),
        {
          id: "errors-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "One error shape for every failure",
          source: `function toAppError(error) {
  if (error.response) return { status: error.response.status, message: "server said no" };
  if (error.code === "ECONNABORTED") return { status: 0, message: "timeout" };
  return { status: 0, message: "network" };
}

console.log(toAppError({ response: { status: 404 } }));
console.log(toAppError({ code: "ECONNABORTED" }));
console.log(toAppError({}));`,
          output: [
            '{ status: 404, message: "server said no" }',
            '{ status: 0, message: "timeout" }',
            '{ status: 0, message: "network" }',
          ],
        },
        realCase(
          "errors-case",
          "The spinner that never stopped",
          "A page spun forever on API failure because the fetch wrapper only caught HTTP errors — a timeout produced an AbortError the catch block didn't recognize.",
          "Users saw infinite loading on slow networks instead of an error message.",
          "Error handling branched on response.status only; transport-level failures (timeout, DNS, offline) fell through.",
          "Normalized all failure modes into one { status, message } shape in the response interceptor; the UI now renders an error state for any of them.",
        ),
        question(
          "q-req-int",
          "req-interceptor",
          "What is the request interceptor's job in this setup?",
          {
            token: "Attach the auth token (and any shared headers) to every outgoing config",
            parse: "Parse the JSON response body",
            cache: "Cache GET responses",
          },
          "token",
          "It's the single guaranteed place to add Authorization — no call site can forget it.",
        ),
      ],
    },
    {
      id: "fetch-vs",
      title: "Axios vs fetch: when each wins",
      simpler:
        "fetch is a screwdriver — does the job, everywhere. Axios is a power drill — worth it when you're drilling hundreds of holes (interceptors, retries, cancellation, upload progress) and want one setup.",
      blocks: [
        text(
          "fetch-vs-1",
          `Honest comparison for a MERN app:

| Need | fetch | Axios |
| --- | --- | --- |
| Simple GET/POST | Works | Works |
| Request/response interceptors | No | Yes |
| Auto JSON + error on !ok | Manual | Built-in |
| Upload/download progress | Streams API | xhr callbacks |
| Request cancellation | AbortController | CancelToken/signal |
| Timeout | AbortSignal.timeout | timeout option |

Rule of thumb: if your app has **one auth header and simple calls**, fetch + a 30-line wrapper is fine. The moment you need 'attach token to every call', 'refresh on 401 and retry', or 'normalize every error shape' — that's exactly what interceptors are for, and Axios (or a hand-rolled fetch wrapper with the same hooks) pays for itself.`,
        ),
        question(
          "q-when",
          "fetch-vs-axios",
          "When does Axios clearly earn its dependency?",
          {
            intercept: "When you need interceptors — auth on every call, 401 refresh-and-retry, error normalization",
            always: "Always — fetch is deprecated",
            never: "Never — fetch does everything",
          },
          "intercept",
          "Interceptors are Axios's killer feature; without cross-cutting request/response logic, fetch suffices.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "axios.create for a shared API client with baseURL/timeout",
      "Request interceptor for auth headers — once, everywhere",
      "Response interceptor for 401 refresh-retry and error normalization",
    ],
    avoid: [
      "Per-call Authorization headers — they get forgotten",
      "Interceptors that don't return config/response or reject properly",
      "Retrying 401s without a loop guard",
      "Adding Axios to a tiny app with three fetch calls",
    ],
  },

  explain: {
    prompt: "How do you configure an Axios instance with baseURL and interceptors?",
    modelAnswer:
      "axios.create({ baseURL, timeout, headers }) produces a client whose call sites use relative paths — the shared config lives in one module everyone imports. Request interceptors run before each call: attach the auth token there once (config.headers.Authorization) instead of per-call, and always return config. Response interceptors run on every reply: pass successes through, and in the error branch handle 401 by refreshing the token once (guard with a _retried flag to prevent loops), retrying the original request via api.request(error.config), and otherwise returning Promise.reject with a normalized error — never resolving with undefined, which turns failures into fake successes. Axios earns its place when you have cross-cutting concerns like auth, refresh, retries, or progress; for a handful of simple calls, fetch plus a thin wrapper is enough.",
  },

  reviewQuestions: [
    reviewQuestion("r-instance", "instance", "axios.create is for…", { shared: "Shared baseURL/headers/timeout across all calls", one: "One request only", mock: "Mocking APIs" }, "shared", "The instance centralizes config so call sites stay tiny."),
    reviewQuestion("r-return", "reject-chain", "An interceptor must always…", { ret: "Return config/response or Promise.reject", nothing: "Return nothing", log: "Log the request" }, "ret", "Undefined return breaks the promise chain."),
    reviewQuestion("r-token", "req-interceptor", "Where should the auth token be attached?", { req: "Request interceptor — every call guaranteed", call: "Each api.get call site", none: "Not needed" }, "req", "Per-call headers get forgotten; interceptors can't."),
    reviewQuestion("r-401", "401-refresh", "Safe 401 retry needs…", { flag: "A retry guard so it can't loop", sleep: "A delay", none: "Nothing" }, "flag", "Without it a bad new token loops forever."),
    reviewQuestion("r-fetch", "fetch-vs-axios", "Axios's main advantage over fetch is…", { int: "Interceptors for cross-cutting request/response logic", speed: "It's faster", size: "It's smaller" }, "int", "fetch covers simple calls; interceptors are the differentiator."),
  ],

  summary: [
    "axios.create({ baseURL, timeout }) — one client, relative paths everywhere",
    "Request interceptor attaches auth once; must return config",
    "Response interceptor: pass through, 401-refresh-retry with a loop guard, reject errors properly",
    "Never resolve interceptors with undefined — failures become fake successes",
    "Axios earns its keep for interceptors/timeouts/progress; fetch suffices for simple apps",
  ],

  sources: [
    { label: "Axios — Request Config", url: "https://axios-http.com/docs/req_config" },
    { label: "Axios — Interceptors", url: "https://axios-http.com/docs/interceptors" },
    { label: "Axios — Instance", url: "https://axios-http.com/docs/instance" },
  ],
};
