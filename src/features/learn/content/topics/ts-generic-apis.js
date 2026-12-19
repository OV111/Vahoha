// Same shape as ts-variance.js (learn_topics).
import { question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "ts-generic-apis",
  title: "Generics in React components and API clients",
  mystery: "The Table component rendered every column as text — including the avatar column, which needed an image. Making it generic broke the build in forty places at once. There had to be a middle way.",
  minutes: 40,
  lang: "tsx",
  requires: ["ts-generics"],

  shortAnswer:
    "Generic React components declare a type parameter for the data they render, so props, callbacks and children stay typed per use — but props must extend object types, which is why wrapper components often use a generic function returning JSX instead of a generic arrow component. Generic API wrappers apply the same idea to fetch and data layers: one typed function serves every endpoint.",

  ideas: [
    { id: "generic-component", text: "A generic component types its props with T so data and callbacks stay exact per use" },
    { id: "props-constraint", text: "Generic props must extend object types; arrow-function components cannot carry type parameters directly" },
    { id: "function-wrapper", text: "A generic function returning JSX sidesteps the arrow-component limitation" },
    { id: "generic-api", text: "One typed API wrapper serves every endpoint with per-call response types" },
    { id: "inference-callsite", text: "Call sites infer T from props, so generic components need no explicit type arguments" },
  ],

  misconceptions: [
    {
      id: "any-props",
      belief: "typing component data as any is fine because props are dynamic anyway",
      correction: "any erases the link between the data and the render. A generic keeps it: Table<User> knows row.email is a string and onSelect gets a User, not any.",
    },
    {
      id: "arrow-generic",
      belief: "you can write const Table = <T>(props: TableProps<T>) => ... like any function",
      correction: "In .tsx files <T> parses as JSX. Use a generic function declaration, or the <T,> / <T extends object> trick, or return JSX from a generic function.",
    },
    {
      id: "generic-runtime",
      belief: "a generic component behaves differently at run time per type argument",
      correction: "Generics are erased. Table<User> and Table<Order> run identical code; only the compile-time checking differs.",
    },
  ],

  sections: [
    {
      id: "component",
      title: "Generic React components",
      simpler:
        "A generic component is a display case with a label slot: it does not care what product sits inside, but the label must match the product. Put a watch in, the label says watch.",
      blocks: [
        text(
          "component-1",
          `A reusable component that renders lists, tables, pickers or forms needs its item type as a parameter:

\`\`\`tsx
interface TableProps<T> {
  rows: T[];
  columns: { key: keyof T; header: string }[];
  onSelect: (row: T) => void;
}

function Table<T>(props: TableProps<T>) {
  return (
    <table>
      {props.rows.map((row) => (
        <tr key={String(row.id)} onClick={() => props.onSelect(row)}>
          {props.columns.map((c) => (
            <td key={String(c.key)}>{String(row[c.key])}</td>
          ))}
        </tr>
      ))}
    </table>
  );
}
\`\`\`\`

Callers write \`<Table rows={users} columns={userCols} onSelect={...}/>\` — no type argument needed; T is inferred as \`User\` from \`rows\`. Inside, \`row[c.key]\` is typed, \`onSelect\` hands back a \`User\`, and \`columns\` keys are checked against \`keyof User\`.`,
        ),
        {
          id: "component-code",
          type: "code",
          lang: "tsx",
          runnable: false,
          source: `// the arrow-function version hits a JSX parsing wall:
// const Table = <T>(props: TableProps<T>) => ...  // <T> reads as JSX!

// fixes, in order of preference:
function Table<T>(props: TableProps<T>) { /* ... */ }        // function declaration

const TableArrow = <T,>(props: TableProps<T>) => { /* ... */ }; // trailing comma
const TableExtends = <T extends object>(props: TableProps<T>) => { /* ... */ };

// or a generic function returning JSX:
function createTable<T>(columns: TableProps<T>["columns"]) {
  return function Table(props: { rows: T[] }) { /* ... */ };
}`,
        },
        question(
          "q-infer-props",
          "inference-callsite",
          "At `<Table rows={users} .../>`, where does T come from?",
          {
            props: "Inferred from the props — rows: User[] solves T = User",
            explicit: "You must write Table<User>",
            any: "T defaults to any",
          },
          "props",
          "Generic components infer T from props at the call site, like generic functions infer from arguments.",
        ),
        question(
          "q-arrow",
          "props-constraint",
          "Why does `const Table = <T>(props) => ...` fail in a .tsx file?",
          {
            jsx: "<T> is parsed as a JSX element, not a type parameter",
            syntax: "Arrow functions cannot be generic",
            react: "React forbids generics",
          },
          "jsx",
          "In .tsx, angle brackets mean JSX. Use a function declaration, <T,>, or <T extends object>.",
          { difficulty: 2 },
        ),
        realCase(
          "component-case",
          "The Table that rendered everything as text",
          "A shared Table component typed its rows as any[] and columns as { key: string }[]. Every page used it for users, orders and invoices.",
          "A new 'avatar' column needed an <img>, but the cell renderer only knew how to print strings — so avatars rendered as '[object Object]' until someone special-cased it with any.",
          "any[] rows meant the component could not know what a cell contains; every special case became another cast.",
          "Table became generic over the row type with a cell renderer per column: columns declare key: keyof T and render: (row: T) => ReactNode. Each page's table got exact row types and typed renderers.",
        ),
      ],
    },
    {
      id: "wrapper-fn",
      title: "The generic-function workaround",
      simpler:
        "When the display case can't have a label slot, you build the case inside a small workshop that stamps the label first, then hands you the finished case.",
      blocks: [
        text(
          "wrapperfn-1",
          `Sometimes you need a generic **component factory**: a function that takes the type-level config and returns a component. Because it is a plain function (not JSX), it can declare \`<T>\` freely:

\`\`\`tsx
function createSelect<T extends { id: string | number; label: string }>() {
  return function Select(props: {
    options: T[];
    value: T | null;
    onChange: (v: T) => void;
  }) {
    // render options; value and onChange are fully typed as T
    return null;
  };
}

const UserSelect = createSelect<User>();   // T pinned once
// or let each call site infer:
<UserSelect options={users} value={current} onChange={setUser} />
\`\`\`\`

This pattern — a generic function returning a component — is how libraries expose typed components without hitting the arrow-in-tsx wall. The constraint \`T extends { id; label }\` keeps the component honest about what it needs.`,
        ),
        {
          id: "wrapperfn-code",
          type: "code",
          lang: "tsx",
          runnable: false,
          source: `interface Option { id: string; label: string }

function createPicker<T extends Option>() {
  return function Picker(props: {
    options: T[];
    selected: T | undefined;
    onPick: (opt: T) => void;
  }) {
    return props.options.map((o) => (
      <button key={o.id} onClick={() => props.onPick(o)}>
        {o.label}
      </button>
    ));
  };
}

// pin the type once, reuse everywhere:
const StatusPicker = createPicker<StatusOption>();
// every onPick gets a StatusOption, not any`,
        },
        question(
          "q-factory",
          "function-wrapper",
          "What does a generic function returning a component buy you?",
          {
            pin: "A way to declare <T> outside JSX syntax and pin it per factory call",
            speed: "Faster rendering",
            hooks: "Access to hooks",
          },
          "pin",
          "The factory is a normal function, so generics work; the returned component closes over the chosen T.",
        ),
        question(
          "q-constraint",
          "props-constraint",
          "Why does `createSelect<T extends { id; label }>` constrain T?",
          {
            need: "The component body needs id and label on every option; the constraint proves they exist",
            style: "It is just documentation",
            react: "React requires it",
          },
          "need",
          "Constraints let the component rely on members; without them T could be anything and the body would not compile.",
        ),
      ],
    },
    {
      id: "api",
      title: "Generic API wrappers",
      simpler:
        "One customs window for every shipment: you declare what is in the box on the form, the window handles the paperwork, and the recipient gets exactly what the form said.",
      blocks: [
        text(
          "api-1",
          `The same generic idea runs data layers. A typed API client is one generic function (or small set) where each call names its response type:

\`\`\`ts
async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) throw new ApiError(res.status);
  return res.json() as Promise<T>;
}

const user = await api<User>("/users/1");        // Promise<User>
const orders = await api<Order[]>("/orders");    // Promise<Order[]>
\`\`\`

Every call site is checked against its declared type; the mechanics (fetch, ok-check, parse, errors) live in one place. React Query / SWR style hooks wrap the same idea: \`useQuery<User>(key, fetcher)\` ties the cached data type to the key.

The discipline that makes it work: declare the response type **once** per endpoint — an interface near the API module, or generated from OpenAPI — and reuse it. Scattered inline types drift; a named contract does not.`,
        ),
        {
          id: "api-code",
          type: "code",
          lang: "ts",
          runnable: false,
          source: `// typed endpoint functions — one generic core, named contracts
const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body: unknown) => request<T>("POST", path, body),
};

// contracts live next to the API, reused everywhere:
export interface User { id: number; name: string }
export interface Order { id: number; total: number; userId: number }

export const usersApi = {
  get: (id: number) => api.get<User>(\`/users/\${id}\`),
  list: () => api.get<User[]>("/users"),
};
export const ordersApi = {
  forUser: (userId: number) => api.get<Order[]>(\`/orders?user=\${userId}\`),
};`,
        },
        question(
          "q-api-generic",
          "generic-api",
          "Where should the response type T be declared in a typed API client?",
          {
            once: "Once per endpoint as a named interface, reused by all callers",
            inline: "Inline at every call site",
            any: "Let it be any and cast later",
          },
          "once",
          "A named contract per endpoint prevents drift; inline types diverge.",
        ),
        question(
          "q-hooks",
          "generic-api",
          "In `useQuery<User>(key, fetcher)`, what does the type argument control?",
          {
            data: "The type of the cached data the hook returns",
            key: "The cache key format",
            fetch: "The fetcher's arguments",
          },
          "data",
          "The generic ties the query's data type to the fetcher, so consumers get typed results.",
          { difficulty: 2 },
        ),
        realCase(
          "api-case",
          "The endpoint that changed shape twice",
          "A frontend called /api/stats and typed the response inline in three components. The backend renamed 'total' to 'totalCents', then restructured the payload.",
          "Each change broke a different component at a different time; two shipped NaN to production before the third was noticed.",
          "Three inline declarations of the same response drifted independently — nothing linked them to each other or to the server.",
          "A StatsResponse interface was declared once beside the API module (later generated from OpenAPI); all three components imported it, so the rename broke the build in one place.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Generic components for tables, lists, pickers and forms that render caller data",
      "keyof T column keys so renderers stay typed to the row shape",
      "Generic function factories when arrow components cannot declare <T> in tsx",
      "One typed API wrapper with named response contracts per endpoint",
    ],
    avoid: [
      "any-typed props or rows in reusable components",
      "Inline response types scattered across call sites",
      "Generic components for one-off use — the complexity is not worth it",
    ],
  },

  explain: {
    prompt: "How do you make a React component generic, what is the arrow-function pitfall in tsx, and how does a generic API wrapper stay type-safe?",
    modelAnswer:
      "A generic component declares a type parameter for its data: TableProps<T> carries rows, keyof-T column keys and an onSelect callback typed to T, so each call site infers T from props and gets exact checking inside. The pitfall is that in .tsx files, <T> parses as JSX, so arrow components cannot declare type parameters directly — use a function declaration, the <T,> or <T extends object> trick, or a generic function factory that returns the component. For APIs, one generic wrapper like api<T>(path) centralizes fetch mechanics while each call names its response type; the discipline is declaring each endpoint's response as a named interface (or generated types) once, reused everywhere, so backend drift breaks the build in one place instead of shipping NaN to production.",
  },

  reviewQuestions: [
    reviewQuestion("r-infer", "inference-callsite", "How does T get chosen at <Table rows={users} />?", { props: "Inferred from props — rows: User[] solves T = User", explicit: "Written as Table<User> only", any: "Defaults to any" }, "props", "Generic components infer from props like generic functions from arguments."),
    reviewQuestion("r-tsx", "props-constraint", "Why does const C = <T>(props) => ... fail in .tsx?", { jsx: "<T> parses as JSX, not a type parameter", syntax: "Arrows cannot be generic", react: "React forbids it" }, "jsx", "Use function declarations or <T,>/<T extends object>."),
    reviewQuestion("r-factory", "function-wrapper", "A generic function returning a component is useful because...", { pin: "It declares <T> outside JSX syntax and pins it per factory call", hooks: "It enables hooks", speed: "It renders faster" }, "pin", "The factory is a plain function; the returned component closes over T."),
    reviewQuestion("r-api", "generic-api", "Where should response types live in a typed API client?", { once: "Named interfaces per endpoint, reused by callers", inline: "Inline at each call", any: "As any everywhere" }, "once", "Named contracts prevent drift between call sites."),
    reviewQuestion("r-keyof-col", "generic-component", "Why type table columns as { key: keyof T }?", { check: "The compiler rejects column keys that are not real row properties", speed: "It is faster", style: "It is convention" }, "check", "keyof T limits keys to the row shape; renderers get exact types."),
    reviewQuestion("r-runtime", "generic-component", "Do generic components emit different code per type argument?", { no: "No — generics are erased; only checking differs", yes: "Yes, per instantiation", maybe: "In production only" }, "no", "Table<User> and Table<Order> run identical JavaScript."),
  ],

  summary: [
    "Generic components type props, columns and callbacks with T per use",
    "Call sites infer T from props; no explicit type arguments needed",
    "In .tsx, <T> parses as JSX — use function declarations or factories",
    "keyof T column keys keep renderers tied to the row shape",
    "Generic API wrappers centralize mechanics; named contracts prevent drift",
    "Generics are erased at run time — they change checking, not code",
  ],

  sources: [
    { label: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { label: "React docs: TypeScript — typing components", url: "https://react.dev/learn/typescript" },
    { label: "TypeScript docs: keyof operator", url: "https://www.typescriptlang.org/docs/handbook/2/keyof-types.html" },
    { label: "openapi-fetch (typed API client)", url: "https://openapi-ts.dev/openapi-fetch/" },
    { label: "TypeScript Handbook: Generic Functions", url: "https://www.typescriptlang.org/docs/handbook/2/functions.html#generic-functions" },
  ],
};
