// UI preview only: hand-made sample data for the "workday" idea (ticket tasks,
// judgment cases per layer, real Build Teams tickets). Nothing here is graded on
// the server or saved; replace it with real content and APIs once the design is decided.

const TICKET_SOURCE = {
  fix: { kind: "Bug", from: "QA · Lena" },
  write: { kind: "Feature", from: "PM · Ana" },
  review: { kind: "Pull request", from: "AI agent · Codex" },
  refine: { kind: "Feature", from: "PM · Ana" },
  triage: { kind: "Backlog", from: "Lead · Mark" },
};

/** A ticket header for a lab task, so every task reads like work from a real board. */
export const ticketFor = (trackId, layerId, index, task) => ({
  key: task.ticket?.key ?? `${trackId.toUpperCase()}-${layerId.split("-").pop()}${index + 1}`,
  ...TICKET_SOURCE[task.type],
  ...task.ticket,
});

const WORKDAYS = {
  "mern-3": {
    title: "Monday at Shelfie",
    minutes: 12,
    tasks: [
      {
        id: "refine-search",
        type: "refine",
        title: "Make the search ticket buildable",
        prompt:
          "Ana dropped this ticket into the sprint. Before anyone writes a component, find what's missing. Building a vague ticket is how a team ships the wrong feature on time.",
        goals: ["Every real gap is picked", "No noise picked", "One clear question to the PM"],
        ticket: { key: "SHF-41" },
        vague: {
          title: "Add search to the products page",
          body: "Users want to search products. Add a search box at the top of the products page. Should be fast.",
          labels: ["frontend", "react"],
        },
        options: [
          { id: "fields", label: "Which fields does it search: name only, or description and tags too?", missing: true, note: "Without it, two developers build two different searches." },
          { id: "fast", label: "What does \"fast\" mean: results as you type, or after Enter?", missing: true, note: "It decides debounce, request count and the API shape." },
          { id: "empty", label: "What shows when nothing matches?", missing: true, note: "Empty states are the part tickets forget most." },
          { id: "font", label: "Which font the search box uses", missing: false, note: "The design system already answers this. Not a ticket question." },
          { id: "server", label: "Is search done on the client list or by the API?", missing: true, note: "With 20 products the client is fine; with 20,000 it isn't. Ask before you build." },
          { id: "rewrite", label: "Should the products page be rewritten first?", missing: false, note: "Scope creep. Refining a ticket isn't redesigning the page." },
        ],
      },
      {
        id: "triage-monday",
        type: "triage",
        title: "Order Monday's backlog",
        prompt:
          "You're the only frontend developer this week. Put the tickets in the order you'd take them, then say why the first one goes first.",
        goals: ["The order holds up", "A reason that names the risk"],
        ticket: { key: "SHF-BOARD" },
        items: [
          { id: "checkout", key: "SHF-52", kind: "Bug", title: "Checkout button does nothing on Safari", meta: "Reported by 14 users · revenue", rank: 1, note: "Users can't pay. Anything that blocks money or data goes first." },
          { id: "keys", key: "SHF-47", kind: "Bug", title: "Cart items swap places after removing one", meta: "Warning in console: missing key", rank: 2, note: "A list bug that shows wrong data. Small fix, real harm." },
          { id: "search", key: "SHF-41", kind: "Feature", title: "Add search to the products page", meta: "Refined · ready", rank: 3, note: "Planned and ready. Right after the bugs that hurt users." },
          { id: "dark", key: "SHF-38", kind: "Feature", title: "Dark mode", meta: "CEO likes it", rank: 4, note: "Nice to have. A loud request isn't an urgent one." },
          { id: "deps", key: "SHF-29", kind: "Chore", title: "Upgrade React Router", meta: "No bug reported", rank: 5, note: "Worth doing, not this week. Schedule it, don't drop it." },
        ],
      },
    ],
  },
  "mern-1": {
    title: "First week at Tidy",
    minutes: 10,
    tasks: [
      {
        id: "refine-signup",
        type: "refine",
        title: "Make the signup page ticket buildable",
        prompt: "Sara wants a signup page by Friday. Before you write HTML, find what the ticket doesn't say.",
        goals: ["Every real gap is picked", "No noise picked", "One clear question to the PM"],
        ticket: { key: "TDY-7" },
        vague: {
          title: "Build the signup page",
          body: "We need a signup page. Make it look good on mobile too. Use the brand colors.",
          labels: ["html", "css"],
        },
        options: [
          { id: "fields", label: "Which fields: email and password only, or name too?", missing: true, note: "The form's structure depends on it. Guessing means rework." },
          { id: "errors", label: "How are errors shown: next to the field, or at the top?", missing: true, note: "Error states are half of a form's design, and tickets skip them." },
          { id: "a11y", label: "Must it work with a keyboard and a screen reader?", missing: true, note: "Labels, focus order and error announcements cost little now and a lot later." },
          { id: "breakpoints", label: "What does \"good on mobile\" mean: which screen widths?", missing: true, note: "Turns a feeling into something you can check." },
          { id: "logo", label: "Should the logo be an SVG or a PNG?", missing: false, note: "An implementation detail you can decide yourself." },
          { id: "backend", label: "Should you also build the signup API?", missing: false, note: "Not this ticket. Pulling it in doubles the scope." },
        ],
      },
      {
        id: "triage-tidy",
        type: "triage",
        title: "Order the first week's tickets",
        prompt: "Three days until the public beta. Put these in the order you'd take them and say why #1 goes first.",
        goals: ["The order holds up", "A reason that names the risk"],
        ticket: { key: "TDY-BOARD" },
        items: [
          { id: "submit", key: "TDY-12", kind: "Bug", title: "The login button can't be reached with the keyboard", meta: "Found in an accessibility check", rank: 1, note: "Some users can't sign in at all. Blocking access beats everything cosmetic." },
          { id: "overflow", key: "TDY-14", kind: "Bug", title: "Task titles overflow the card on small phones", meta: "Screenshot from a beta tester", rank: 2, note: "Visible on the most common screens, and a small CSS fix." },
          { id: "signup", key: "TDY-7", kind: "Feature", title: "Build the signup page", meta: "Refined · ready", rank: 3, note: "The planned work, right after what breaks for users." },
          { id: "animation", key: "TDY-9", kind: "Feature", title: "Animate the task checkbox", meta: "Designer's idea", rank: 4, note: "Delightful, not urgent." },
          { id: "css", key: "TDY-3", kind: "Chore", title: "Move all CSS to one file", meta: "Tidy-up", rank: 5, note: "Useful later. Not three days before a launch." },
        ],
      },
    ],
  },
  "mern-2": {
    title: "On call at Shelfie",
    minutes: 11,
    tasks: [
      {
        id: "refine-export",
        type: "refine",
        title: "Make the CSV export ticket buildable",
        prompt: "Ana wants a CSV export of orders. The ticket is one line. Find what's missing before you write the function.",
        goals: ["Every real gap is picked", "No noise picked", "One clear question to the PM"],
        ticket: { key: "SHF-33" },
        vague: {
          title: "Export orders to CSV",
          body: "Add a button that downloads all orders as a CSV file.",
          labels: ["javascript"],
        },
        options: [
          { id: "all", label: "\"All orders\": every order ever, or a date range?", missing: true, note: "With 200,000 orders, \"all\" freezes the tab. Ask before you loop." },
          { id: "columns", label: "Which columns, and in what order?", missing: true, note: "Whoever opens the file in Excel has a format in mind. Get it." },
          { id: "commas", label: "What happens with commas and quotes inside a product name?", missing: true, note: "The classic CSV bug: one comma in a name shifts every column." },
          { id: "dates", label: "Dates in which format and timezone?", missing: true, note: "Finance reads the file. A shifted day is a wrong report." },
          { id: "var", label: "Should you use let or const?", missing: false, note: "Your call while coding, not a ticket question." },
          { id: "library", label: "Which CSV library does the PM prefer?", missing: false, note: "The PM doesn't choose libraries. Ask the team, if anyone." },
        ],
      },
      {
        id: "triage-oncall",
        type: "triage",
        title: "It's your on-call morning",
        prompt: "Five things are waiting. Order them and say why #1 can't wait.",
        goals: ["The order holds up", "A reason that names the risk"],
        ticket: { key: "SHF-BOARD" },
        items: [
          { id: "double", key: "SHF-61", kind: "Bug", title: "Some customers are charged twice when they double-click Pay", meta: "3 refunds today", rank: 1, note: "Money leaving customers' accounts. Stop it first." },
          { id: "leak", key: "SHF-59", kind: "Bug", title: "Dashboard tab slows down after an hour open", meta: "Memory grows steadily", rank: 2, note: "Hurts staff all day, and a leak only gets worse." },
          { id: "export", key: "SHF-33", kind: "Feature", title: "Export orders to CSV", meta: "Refined · ready", rank: 3, note: "Planned work after the fires are out." },
          { id: "sort", key: "SHF-44", kind: "Feature", title: "Sort products by newest", meta: "Nice to have", rank: 4, note: "Small, but no one is blocked without it." },
          { id: "lint", key: "SHF-20", kind: "Chore", title: "Turn on a stricter lint rule", meta: "Tech debt", rank: 5, note: "Schedule it for a quiet week." },
        ],
      },
    ],
  },
};

export const workdayFor = (layerId) => WORKDAYS[layerId] ?? null;

// Only one scenario exists on the server, so every preview case plays it.
const PLAYABLE = "backend-startup";

const CASES = {
  "mern-1": { title: "The landing page is slow on phones", summary: "Marketing launches tomorrow. You have one day and three ways to spend it.", decisions: 3, minutes: 8, scenarioId: PLAYABLE },
  "mern-2": { title: "A teammate's helper leaks memory", summary: "The dashboard tab grows to 2 GB after an hour. Ship a patch, rewrite, or roll back?", decisions: 3, minutes: 9, scenarioId: PLAYABLE },
  "mern-3": { title: "Launch week for the React storefront", summary: "Traffic doubles, a bug report lands and the AI agent opens a big PR. Four calls, and each one comes back.", decisions: 4, minutes: 10, bestScore: 72, scenarioId: PLAYABLE },
};

export const judgmentCaseFor = (layerId) => CASES[layerId] ?? null;

const TEAMS = {
  shelfie: { id: "demo-shelfie", name: "Shelfie", repo: "github.com/shelfie-team/shelfie-web", license: "MIT", members: 4, lead: "Mark" },
  tidy: { id: "demo-tidy", name: "Tidy", repo: "github.com/tidy-app/tidy", license: "Apache-2.0", members: 3, lead: "Sara" },
};

export const LIVE_TICKETS = [
  {
    id: "shf-58",
    key: "SHF-58",
    team: TEAMS.shelfie,
    layerId: "mern-3",
    size: "M",
    openedDays: 5,
    title: "Product list re-renders on every keystroke in the filter",
    body: "Typing in the category filter makes the whole product grid re-render, and it lags with 300+ items. The filter state lives in `ProductsPage`.",
    acceptance: ["Typing in the filter doesn't re-render unchanged product cards", "No visible lag with 300 products", "No new dependencies"],
    submissions: [
      { id: "s1", user: "nare.dev", passed: "mern-3", pr: 112, checks: "passing", diff: "+38 −12", note: "Moved filter state down, memoized ProductCard." },
      { id: "s2", user: "arman_k", passed: "mern-4", pr: 115, checks: "passing", diff: "+96 −40", note: "Added a virtualized list." },
      { id: "s3", user: "lilit.codes", passed: "mern-3", pr: 117, checks: "failing", diff: "+12 −3", note: "useMemo on the filtered array." },
    ],
  },
  {
    id: "tidy-23",
    key: "TDY-23",
    team: TEAMS.tidy,
    layerId: "mern-3",
    size: "S",
    openedDays: 2,
    title: "Form loses typed text when the modal re-opens",
    body: "Users type a task, close the modal by mistake and lose everything. Keep the draft until they submit or clear it.",
    acceptance: ["Draft survives close and re-open", "Submitting clears the draft", "Works for title and notes"],
    submissions: [{ id: "s4", user: "gor.m", passed: "mern-3", pr: 41, checks: "passing", diff: "+21 −6", note: "Lifted draft state to the parent." }],
  },
  {
    id: "tidy-19",
    key: "TDY-19",
    team: TEAMS.tidy,
    layerId: "mern-2",
    size: "S",
    openedDays: 9,
    title: "Due dates show one day early for users in the US",
    body: "Dates are stored as `YYYY-MM-DD` and parsed with `new Date()`, so US users see the day before.",
    acceptance: ["The date shown matches the date picked, in every timezone", "A test that fails before the fix"],
    submissions: [],
  },
  {
    id: "shf-62",
    key: "SHF-62",
    team: TEAMS.shelfie,
    layerId: "mern-2",
    size: "M",
    openedDays: 3,
    title: "Search fires a request on every keystroke",
    body: "Typing \"banana\" sends six requests, and a slow early response can overwrite the right results. Add a debounce and ignore stale responses.",
    acceptance: ["At most one request after the user stops typing for 300 ms", "An older response never replaces a newer one", "No new dependencies"],
    submissions: [
      { id: "s5", user: "nare.dev", passed: "mern-2", pr: 120, checks: "passing", diff: "+44 −9", note: "Debounce with a closure, request id to drop stale responses." },
      { id: "s6", user: "vahe_t", passed: "mern-2", pr: 121, checks: "passing", diff: "+18 −4", note: "Debounce only." },
    ],
  },
  {
    id: "tidy-31",
    key: "TDY-31",
    team: TEAMS.tidy,
    layerId: "mern-1",
    size: "S",
    openedDays: 4,
    title: "The task list can't be used with a keyboard",
    body: "Tasks are `<div>`s with click handlers, so Tab skips them and screen readers announce nothing. Make the list usable without a mouse.",
    acceptance: ["Every task can be reached and toggled with the keyboard", "A screen reader announces each task and its state", "Visible focus style"],
    submissions: [{ id: "s7", user: "lilit.codes", passed: "mern-1", pr: 52, checks: "passing", diff: "+30 −22", note: "Swapped divs for a list of checkbox inputs with labels." }],
  },
  {
    id: "shf-64",
    key: "SHF-64",
    team: TEAMS.shelfie,
    layerId: "mern-1",
    size: "S",
    openedDays: 1,
    title: "Product cards break on screens under 360px",
    body: "On small Android phones the price wraps under the image and the Add button is cut off.",
    acceptance: ["Cards look right from 320px up", "No horizontal scroll on the page", "Uses min-width media queries"],
    submissions: [],
  },
];

export const ticketsFor = (layerId) => LIVE_TICKETS.filter((t) => t.layerId === layerId);

/** Counts for a track card in the room grid. */
export const previewCountsFor = (trackId) => ({
  cases: Object.keys(CASES).filter((id) => id.startsWith(`${trackId}-`)).length,
  liveTickets: LIVE_TICKETS.filter((t) => t.layerId.startsWith(`${trackId}-`)).length,
});

/** The four kinds of practice a layer can have, in switcher order. */
export const PRACTICE_KINDS = ["code", "workday", "judgment", "tickets"];
