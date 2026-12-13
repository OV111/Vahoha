// Sample run for the UI preview only. The real run comes from /api/placement
// once the backend exists; nothing here is graded.

export const MOCK_TRACK = { id: "javascript", title: "JavaScript", layers: 10 };

/** The explain-aloud topics in the order an adaptive run might ask them. */
export const MOCK_EXPLAIN = [
  {
    layer: 4,
    layerTitle: "Asynchronous JavaScript",
    topic: "The event loop",
    prompt: "A promise callback and a setTimeout(fn, 0) are both queued. Explain which runs first, and why.",
    ideas: [
      { text: "One call stack runs one thing at a time", hit: true },
      { text: "Promise callbacks go to the microtask queue", hit: true },
      { text: "Microtasks all run before the next task", hit: true },
    ],
    move: "up",
  },
  {
    layer: 6,
    layerTitle: "Collections, Iteration and ES2025",
    topic: "The iteration protocol",
    prompt: "What does an object need so that for...of can loop over it?",
    ideas: [
      { text: "A [Symbol.iterator] method", hit: true },
      { text: "It returns an iterator with next()", hit: false },
      { text: "next() returns { value, done }", hit: false },
    ],
    move: "down",
  },
  {
    layer: 5,
    layerTitle: "DOM and Browser APIs",
    topic: "Event delegation",
    prompt: "A list gets new rows after the page loads. How do you handle clicks on all rows with one listener?",
    ideas: [
      { text: "Events bubble up to the parent", hit: true },
      { text: "Listen on the parent, check event.target", hit: true },
      { text: "New rows work without new listeners", hit: true },
    ],
    move: "up",
  },
  {
    layer: 6,
    layerTitle: "Collections, Iteration and ES2025",
    topic: "Map vs plain object",
    prompt: "When would you pick a Map over a plain object for a lookup table?",
    ideas: [
      { text: "Any value can be a key, not only strings", hit: true },
      { text: "Keeps insertion order and has size", hit: false },
      { text: "No prototype keys to collide with", hit: false },
    ],
    move: "stay",
  },
];

export const MOCK_REPO = {
  url: "https://github.com/sample/shop-api",
  stack: ["React 19", "Vite", "Express 5", "MongoDB", "JWT auth"],
  facts: ["38 source files", "Tests: none found", "Auth token stored in localStorage"],
  question: "Your API checks a JWT in middleware, but the frontend keeps the token in localStorage. Why there, and what would you change before real users arrive?",
};

export const MOCK_JUDGMENT = {
  title: "Release day",
  situation: "You deployed 20 minutes ago. Checkout now takes 4 seconds, and 1 in 5 payments times out. Your lead is offline for an hour.",
  options: [
    { id: "rollback", text: "Roll back the deploy now, then investigate" },
    { id: "scale", text: "Add two more servers and watch the graphs" },
    { id: "logs", text: "Read the logs first so you know what to roll back" },
    { id: "cache", text: "Put a cache in front of the payment call" },
  ],
};

export const MOCK_RESULT = {
  stage: "Junior",
  stageNote: "close to Mid: strong on async and the DOM, gaps in collections and iteration.",
  startLayer: { order: 6, id: "javascript-6", title: "Modern JavaScript: Collections, Iteration and ES2025" },
  weak: [
    { title: "The iteration protocol", href: "/learn/javascript/javascript-6" },
    { title: "Map and Set", href: "/learn/javascript/javascript-6" },
    { title: "Tokens in the browser", href: "/learn/javascript/javascript-10" },
  ],
  ladder: [
    { order: 1, title: "Syntax and fundamentals", seen: "assumed" },
    { order: 2, title: "Functions, closures and scope", seen: "assumed" },
    { order: 3, title: "Objects, prototypes and classes", seen: "assumed" },
    { order: 4, title: "Asynchronous JavaScript", seen: "strong" },
    { order: 5, title: "DOM and browser APIs", seen: "strong" },
    { order: 6, title: "Collections and iteration", seen: "shaky" },
    { order: 7, title: "Modules and tooling", seen: "untested" },
    { order: 8, title: "Errors, debugging and testing", seen: "untested" },
    { order: 9, title: "Functional patterns", seen: "untested" },
    { order: 10, title: "Production JavaScript", seen: "untested" },
  ],
};
