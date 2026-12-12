// Same shape as react-state.js (learn_topics).
import { compare, question, realCase, reviewQuestion, text } from "@/features/learn/lib/topicBlocks.js";

export default {
  topicId: "react-router",
  title: "React Router",
  mystery: "Clicking a link works. Opening that same link in a new tab gives a 404 from the server. The route exists. Why does the server not know it?",
  minutes: 30,
  lang: "jsx",
  requires: ["react-props", "react-events"],

  shortAnswer:
    "React Router keeps the URL as the source of truth and renders the component that matches the current path, without a page reload. Link changes the URL through the history API; the server is never asked. That is why a deep link opened directly needs the server to answer with index.html, and why nested routes render children through Outlet inside a shared layout.",

  ideas: [
    { id: "url", text: "The URL is the state: the router renders the component that matches the current path" },
    { id: "link", text: "Link changes the URL with the history API, so the page updates without a reload" },
    { id: "nested", text: "Nested routes render the child inside the parent's Outlet, so the layout stays mounted" },
    { id: "read", text: "useParams reads path segments; useSearchParams reads the query string; both are strings" },
    { id: "server", text: "A browser router needs the server to return index.html for unknown paths" },
  ],

  misconceptions: [
    {
      id: "anchor",
      belief: "a plain <a href> is the right way to move between pages in a React app",
      correction: "It asks the server for a new document and reloads the whole app. Link changes the URL in place, so React can swap only the route.",
    },
    {
      id: "refresh-404",
      belief: "a 404 on refresh means the route is missing from the router",
      correction: "The router runs in the browser. On a direct request the server looks for a file at that path and finds none, so it must fall back to index.html.",
    },
    {
      id: "params-state",
      belief: "route params are local state you can change freely",
      correction: "They come from the URL. Change the URL to change them, and they arrive as strings, so convert numbers yourself.",
    },
  ],

  sections: [
    {
      id: "url",
      title: "The URL is the state",
      simpler:
        "A building directory maps a floor number to a department. You read the number, and it tells you where to go. The number is the state; the sign at the door just renders it.",
      blocks: [
        text(
          "url-1",
          `React Router watches the browser's URL and renders the part of the tree that matches it:\n\n\`\`\`jsx\n<BrowserRouter>\n  <Routes>\n    <Route path="/" element={<Home />} />\n    <Route path="/users/:id" element={<User />} />\n  </Routes>\n</BrowserRouter>\n\`\`\`\n\nWhen the URL changes, the matching element renders. The page does **not** reload, and the state above the router survives.\n\nUse \`Link\` or \`NavLink\` for navigation. They call the history API instead of asking the server for a new document:\n\n\`\`\`jsx\n<Link to="/users/42">Ada</Link>\n<NavLink to="/users/42" className={({ isActive }) => isActive ? "on" : ""}>Ada</NavLink>\n\`\`\`\n\nA router turns a URL into a screen. That is the whole model; everything else builds on it.`,
        ),
        {
          id: "url-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "A tiny matcher: a path with a segment becomes a component and its params",
          source: `const routes = [
  { path: "/", element: "Home" },
  { path: "/users/:id", element: "User" },
];

function match(pathname) {
  const here = pathname.split("/");
  for (const route of routes) {
    const parts = route.path.split("/");
    if (parts.length !== here.length) continue;
    const params = {};
    const ok = parts.every((part, i) => {
      if (part.startsWith(":")) {
        params[part.slice(1)] = here[i];
        return true;
      }
      return part === here[i];
    });
    if (ok) return { element: route.element, params };
  }
  return null;
}

console.log(match("/users/42"));
console.log(match("/users/42/posts"));`,
          output: ['{"element":"User","params":{"id":"42"}}', "null"],
        },
        question(
          "q-url",
          "url",
          "What decides which component React Router renders?",
          {
            state: "A useState value you set on click",
            path: "The current URL path matching a route",
            server: [["A request to the server on every click", "anchor"]],
          },
          "path",
          "The URL is the state; the route maps it to an element.",
        ),
        question(
          "q-link",
          "link",
          "Why use Link instead of <a href>?",
          {
            styling: "It has better styles",
            reload: "It changes the URL without reloading the whole document",
            seo: "Search engines cannot follow anchors",
          },
          "reload",
          "A full reload throws away the app and re-downloads it.",
          { kind: "find-bug", code: `<a href="/settings">Settings</a>` },
        ),
      ],
    },
    {
      id: "nested",
      title: "Nested routes and Outlet",
      simpler:
        "A picture frame stays on the wall while the photo inside changes. The frame is the layout; the photo is the child route.",
      blocks: [
        text(
          "nested-1",
          `A layout such as a sidebar, a header and a content area should stay mounted while only the content changes. Nested routes do this with \`Outlet\`:\n\n\`\`\`jsx\n<Route path="/dashboard" element={<DashboardLayout />}>\n  <Route index element={<Overview />} />\n  <Route path="reports" element={<Reports />} />\n  <Route path="settings" element={<Settings />} />\n</Route>\n\`\`\`\n\n\`DashboardLayout\` renders the frame and puts \`<Outlet />\` where the child goes:\n\n\`\`\`jsx\nfunction DashboardLayout() {\n  return (\n    <div className="shell">\n      <Sidebar />\n      <main><Outlet /></main>\n    </div>\n  );\n}\n\`\`\`\n\nThe paths are **relative to the parent**, so \`reports\` is \`/dashboard/reports\`. The \`index\` route is what renders at \`/dashboard\` itself.\n\nBecause the layout stays mounted, its scroll position, open menus and local state survive a move between child pages.`,
        ),
        {
          id: "nested-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The parent path is joined to the child path",
          source: `function join(parent, child) {
  if (!child) return parent;
  return parent.replace(/\\/$/, "") + "/" + child.replace(/^\\//, "");
}

console.log(join("/dashboard", "reports"));
console.log(join("/dashboard", "settings"));
console.log(join("/dashboard", ""));
console.log(join("/", "about"));`,
          output: ["/dashboard/reports", "/dashboard/settings", "/dashboard", "/about"],
        },
        question(
          "q-outlet",
          "nested",
          "What does Outlet render?",
          {
            parent: "The parent layout again",
            child: "The child route that matches the rest of the URL",
            all: "Every route in the app",
          },
          "child",
          "Outlet is the hole where the matched child goes.",
        ),
        question(
          "q-index",
          "nested",
          "A route has path /dashboard with children. Which child renders at /dashboard exactly?",
          {
            first: "The first child in the list",
            index: "The route with index",
            none: "No child renders",
          },
          "index",
          "index means the parent path itself.",
        ),
        realCase(
          "nested-case",
          "The sidebar that reset on every click",
          "A dashboard rendered its sidebar and content as sibling routes with no nesting.",
          "Every navigation closed the sidebar menu and scrolled the page to the top.",
          "The whole dashboard unmounted on each route change, so its local state was thrown away.",
          "The dashboard became a parent route with an Outlet, and only the content area re-rendered.",
        ),
      ],
    },
    {
      id: "read",
      title: "Reading the URL",
      simpler:
        "A form has a page number and a filter. Both are written on the form, so you can copy the whole form and hand it to someone. That is what a shareable URL does.",
      blocks: [
        text(
          "read-1",
          `Three hooks read and change the URL:\n\n- \`useParams()\` reads the path segments: \`/users/:id\` gives \`{ id: "42" }\`.\n- \`useSearchParams()\` reads the query string: \`?tab=members&page=2\`.\n- \`useNavigate()\` moves the user from code, such as after a save.\n\n\`\`\`jsx\nconst { id } = useParams();\nconst [params, setParams] = useSearchParams();\nconst page = Number(params.get("page") ?? 1);\nnavigate("/users/" + id, { replace: true });\n\`\`\`\n\nEvery value from the URL is a **string**. \`params.get("page")\` is \`"2"\`, not \`2\`, so convert it before arithmetic.\n\nFilters, tabs and page numbers belong in the query string, not in state: then the back button, refresh and a shared link all work. Use \`replace: true\` after a redirect so the history does not fill with steps the user cannot go back from.`,
        ),
        {
          id: "read-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "The query string is read as strings, with your own defaults",
          source: `const params = new URLSearchParams("?tab=members&page=2");

console.log("tab:", params.get("tab"));
console.log("page as string:", params.get("page"));
console.log("page as number:", Number(params.get("page")) + 1);
console.log("missing:", params.get("sort"));`,
          output: ["tab: members", "page as string: 2", "page as number: 3", "missing: null"],
        },
        question(
          "q-params",
          "read",
          "The route is /users/:id and the URL is /users/42. What does useParams give?",
          {
            number: "42 as a number",
            string: "42 as a string in an object { id: \"42\" }",
            none: [["Nothing until you set state", "params-state"]],
          },
          "string",
          "URL values are always strings. Convert when you need a number.",
        ),
        question(
          "q-search",
          "read",
          "Which belongs in the query string rather than local state?",
          {
            modal: "Whether a delete confirmation is open",
            filter: "The current filter, tab and page number",
            hover: "Which row the mouse is over",
          },
          "filter",
          "A filter in the URL survives refresh and can be shared.",
          { difficulty: 2 },
        ),
      ],
    },
    {
      id: "deploy",
      title: "Direct links and protected routes",
      simpler:
        "A shop keeps its catalogue in the back room and gives every customer the same front door. Ask for aisle 12 directly and the door still opens to the catalogue.",
      blocks: [
        text(
          "deploy-1",
          `With \`BrowserRouter\`, the route lives in the browser. When the user **clicks** a link, no request reaches the server. When the user **opens a deep link** or refreshes, the browser asks the server for \`/dashboard/reports\`, a path with no file. The server answers 404 unless it is told to return \`index.html\` for unknown paths.\n\nThat is the mystery: the route is fine; the server has never heard of it. Configure the host to rewrite unknown paths to \`index.html\`.\n\nTo protect a route, wrap it. A component checks whether there is a user and either renders the page or redirects:\n\n\`\`\`jsx\nfunction RequireAuth({ children }) {\n  const { user } = useAuth();\n  const location = useLocation();\n  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;\n  return children;\n}\n\`\`\`\n\nRemember that this only hides the page in the browser. The server must still check permission on every request; a route guard is not security.`,
        ),
        compare(
          "deploy-compare",
          `function RequireAuth({ children }) {
  const { user } = useAuth();
  if (!user) return null;
  return children;
}`,
          `function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}`,
          "On the left, a logged-out user sees a blank screen and no way forward. On the right, they are sent to the login page, which can return them afterwards.",
        ),
        question(
          "q-refresh",
          "server",
          "Why does a direct link to /dashboard/reports return 404 in production?",
          {
            route: [["The route is missing from the router", "refresh-404"]],
            file: "The server has no file at that path and does not fall back to index.html",
            path: "The path has too many segments",
          },
          "file",
          "Client-side routes need a server rewrite for unknown paths.",
        ),
        question(
          "q-guard",
          "server",
          "A protected route hides the page from logged-out users. Is the data now safe?",
          {
            yes: "Yes, the guard blocks the request",
            no: "No, the API must check permission on every request itself",
            maybe: "Only if the browser is trusted",
          },
          "no",
          "A route guard is UI. The server is the only place that can enforce access.",
          { difficulty: 2 },
        ),
        realCase(
          "deploy-case",
          "The refresh that emptied production",
          "An app used BrowserRouter and worked in local development. On the host, every deep link and refresh returned a 404 page.",
          "Users who bookmarked a settings page could not open it, and support saw a spike of 404s.",
          "The static host returned 404 for unknown paths instead of the app's index.html, so the router never ran.",
          "The host was configured to rewrite unknown paths to index.html, while static assets kept their exact paths.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Any app with more than one screen",
      "Filters, tabs and page numbers that should survive refresh and be shareable",
      "Nested layouts that must stay mounted across child pages",
    ],
    avoid: [
      "An <a href> for in-app navigation, which reloads the app",
      "BrowserRouter without a server rewrite for deep links",
      "Treating a route guard as security instead of a convenience",
    ],
  },

  explain: {
    prompt: "How does React Router decide what to render, what does Outlet do, and why can a deep link 404?",
    modelAnswer:
      "React Router treats the URL as the source of truth: it matches the current path against the route tree and renders the matching element, and Link changes the URL through the history API so the page does not reload. Nested routes let a parent layout stay mounted and render the matched child through Outlet, so the layout keeps its state while only the content changes. useParams reads path segments and useSearchParams reads the query string, and both give strings. A deep link can 404 because the router runs in the browser: when the user opens or refreshes a path directly, the browser asks the server for a file at that path, and unless the server rewrites unknown paths to index.html it answers 404. A route guard only hides the page in the browser, so the API must still check permission.",
  },

  reviewQuestions: [
    reviewQuestion("r-url", "url", "What is the source of truth for which page renders?", { state: "A useState in App", url: "The URL path", server: "A cookie" }, "url", "The route maps the URL to an element."),
    reviewQuestion("r-outlet", "nested", "What does a parent route render where its children should appear?", { link: "<Link />", outlet: "<Outlet />", child: "The child element directly" }, "outlet", "Outlet marks the child's place in the layout.", { difficulty: 2 }),
    reviewQuestion("r-params", "read", "What type are values from useParams and useSearchParams?", { number: "Numbers when they look numeric", string: "Strings, always", mixed: "Depends on the route" }, "string", "Convert with Number() when you need arithmetic."),
    reviewQuestion("r-deep", "server", "What must the server do for a BrowserRouter deep link?", { block: "Return 404 for unknown paths", rewrite: "Return index.html for unknown paths", json: "Return JSON" }, "rewrite", "The router needs the app to load before it can match the path."),
  ],

  summary: [
    "React Router renders the component that matches the current URL path",
    "Link changes the URL without a full page reload",
    "Nested routes render children through Outlet inside a shared layout",
    "Params and search params come from the URL as strings",
    "BrowserRouter needs a server rewrite so deep links do not 404",
  ],

  sources: [
    { label: "React Router: Overview", url: "https://reactrouter.com/start/declarative/installation" },
    { label: "React Router: useParams", url: "https://reactrouter.com/api/hooks/useParams" },
    { label: "React Router: Outlet", url: "https://reactrouter.com/api/components/Outlet" },
  ],
};
