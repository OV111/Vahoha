// Same shape as js-closures.js (learn_topics).
export default {
  topicId: "web-dom-performance",
  title: "Batch DOM changes and animation frames",
  mystery: "A list of 5,000 rows was built one row at a time and the page froze for two seconds. The rows were cheap. What made it slow?",
  minutes: 30,
  lang: "html",
  requires: ["web-rendering"],

  shortAnswer:
    "Changing the live page can force the browser to recalculate layout. Build a whole subtree off-page in a DocumentFragment and insert it once, and do all layout reads before the writes. requestAnimationFrame runs a callback just before the next paint, at the display's rate.",

  ideas: [
    { id: "reflow-cost", text: "Each change to the live page can cost a layout, so one insert beats thousands" },
    { id: "fragment", text: "Nodes in a DocumentFragment are off-page; appending it moves them in with one operation" },
    { id: "read-write", text: "Reading layout right after a write forces the browser to recalculate; batch reads, then writes" },
    { id: "raf-paint", text: "requestAnimationFrame runs before the next paint, which is when an animation should change the page" },
    { id: "raf-timestamp", text: "Its timestamp lets speed depend on elapsed time, not on the refresh rate" },
  ],

  misconceptions: [
    {
      id: "fragment-magic",
      belief: "a DocumentFragment makes creating each element faster",
      correction: "Creating nodes costs the same. The win is that they are not in the page, so the browser does layout only once, after the single insert.",
    },
    {
      id: "raf-faster",
      belief: "requestAnimationFrame makes animation code run faster",
      correction: "It aligns the work with the next paint, so nothing is drawn that nobody sees. Heavy work inside the callback still blocks the frame.",
    },
    {
      id: "innerhtml-slow",
      belief: "createElement is always faster than innerHTML",
      correction: "innerHTML parses one string and inserts in one go, which can be faster for a large static tree. It is unsafe with text you didn't write, so choose for safety first and measure.",
    },
  ],

  sections: [
    {
      id: "cost",
      title: "Why inserts get slower",
      simpler:
        "The browser doesn't redraw after every pencil stroke. It waits until it must. If you keep asking 'how wide is it now?', it has to stop and measure each time.",
      blocks: [
        {
          id: "cost-1",
          type: "text",
          body: `Changing the DOM does not immediately recalculate layout. The browser waits until it needs layout or paint, then does the work once for all the changes.

That plan breaks when your code **reads** a layout value: \`offsetHeight\`, \`clientWidth\`, \`getBoundingClientRect()\`, \`scrollTop\`. To answer, the browser has to bring layout up to date **now**.

A loop that writes and then reads does this on every turn:

\`\`\`js
for (const row of rows) {
  list.append(row);        // write
  if (list.offsetHeight > 600) break; // read: layout again
}
\`\`\`

This is **layout thrashing**. The page is measured hundreds of times for nothing.

The fix is ordering. Do all reads first, then all writes. If you need a measurement after a change, let the browser finish the frame, for example with \`requestAnimationFrame\`.`,
        },
        { id: "cost-pic", type: "picture", diagram: "render-path", alt: "DOM changes go through layout and paint; a layout read inside the loop forces an extra layout each time" },
        {
          id: "cost-compare",
          type: "compare",
          wrong: `for (const row of rows) {
  list.append(row);
  if (list.offsetHeight > 600) break;
}`,
          right: `for (const row of rows) list.append(row);

const height = list.offsetHeight; // one read, after the writes`,
          why: "On the left every read asks for the new layout after an append. On the right the browser lays out once, after all the changes.",
        },
        {
          id: "cost-case",
          type: "realCase",
          title: "The search page that froze on 500 results",
          situation: "A results page created rows and appended them one by one. After each row it read the list's height to decide when to stop.",
          problem: "With 500 results the tab froze for two seconds, and the effect got worse on slower laptops.",
          cause: "Every append was a write, and every height check was a read. Each pair forced a fresh layout, so the loop did 500 layouts instead of one.",
          fix: "The rows are built in a DocumentFragment with no reads in the loop, inserted in one call, and the height is measured once afterwards.",
        },
        {
          id: "q-cost",
          type: "question",
          ideaId: "reflow-cost",
          kind: "choice",
          prompt: "A big list is added row by row with `list.append(row)`. What is the main cost?",
          options: [
            { id: "create", text: "Creating each element is expensive" },
            { id: "layout", text: "Each insert into the live page can cost a layout" },
            { id: "memory", text: "The HTML file gets larger" },
          ],
          answerId: "layout",
          why: "Creating a node is cheap compared to the layout work that a live change can trigger.",
          difficulty: 1,
        },
        {
          id: "q-thrash",
          type: "question",
          ideaId: "read-write",
          kind: "find-bug",
          prompt: "AI wrote this to resize cards. Why is it slow?",
          code: `for (const card of cards) {
  card.style.width = "200px";
  card.style.height = card.offsetWidth / 2 + "px";
}`,
          options: [
            { id: "thrash", text: "The width write invalidates layout, and offsetWidth forces it again on every card" },
            { id: "css", text: "style.width is slower than a class" },
            { id: "loop", text: "A for...of loop is slow" },
          ],
          answerId: "thrash",
          why: "Write, read, write, read. It is safer to measure all the cards first, then apply all the sizes.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "fragment",
      title: "One insert with a DocumentFragment",
      simpler:
        "Pack everything into one box off-stage, then carry the box on stage in one trip.",
      blocks: [
        {
          id: "fragment-1",
          type: "text",
          body: `A \`DocumentFragment\` is a container for nodes that is **not** in the page. Nodes inside it have no layout and don't trigger layout when you add them.

\`\`\`js
const fragment = document.createDocumentFragment();

for (const user of users) {
  const li = document.createElement("li");
  li.textContent = user.name;
  fragment.append(li);
}

list.append(fragment);
\`\`\`

The last line moves all the children into the list in one operation. The fragment is emptied, so it can be reused.

\`append\` and \`replaceChildren\` also take several nodes at once: \`list.replaceChildren(...rows)\`. That is a single insert as well, and it removes the old children at the same time.

Use a fragment when you build a large subtree and the page should see it only when it is complete. If you are inserting a small number of nodes into a page that is already visible, a plain \`append\` is fine; the fragment is not a magic speed-up.`,
        },
        {
          id: "fragment-code",
          type: "code",
          lang: "html",
          runnable: true,
          caption: "Build the rows off-page, then insert them once",
          source: `<ul id="users"></ul>
<p id="count" style="color:#555"></p>

<script>
  const users = ["Ada", "Grace", "Alan", "Margaret", "Linus", "Barbara"];

  const list = document.querySelector("#users");
  const fragment = document.createDocumentFragment();

  for (const name of users) {
    const li = document.createElement("li");
    li.textContent = name;
    fragment.append(li);
  }

  list.replaceChildren(fragment);
  document.querySelector("#count").textContent =
    list.children.length + " rows, inserted in one call";
</script>`,
        },
        {
          id: "q-fragment",
          type: "question",
          ideaId: "fragment",
          kind: "choice",
          prompt: "Why is building 1,000 rows in a DocumentFragment faster than appending each row to the page?",
          options: [
            { id: "nodes", text: "The fragment creates nodes faster", misconceptionId: "fragment-magic" },
            { id: "layout", text: "The nodes are off-page, so the page is laid out once after the single insert" },
            { id: "memory", text: "The fragment uses less memory than the DOM" },
          ],
          answerId: "layout",
          why: "The saving is layout and rendering work, not node construction.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "raf",
      title: "requestAnimationFrame",
      simpler:
        "The screen asks 'who has something to draw?' once per frame. rAF puts your name on the list for the next frame, just before the drawing happens.",
      blocks: [
        {
          id: "raf-1",
          type: "text",
          body: `A display refreshes 60, 120 or more times per second. \`requestAnimationFrame(callback)\` asks the browser to call you **before its next paint**.

The callback receives a timestamp. All callbacks for the same frame get the same one. That lets you calculate progress from elapsed time instead of counting frames, so the animation looks the same on a 60 Hz laptop and a 120 Hz phone:

\`\`\`js
const progress = (now - start) / 1000; // seconds since the start
\`\`\`

\`requestAnimationFrame\` returns an id, and \`cancelAnimationFrame(id)\` stops the loop.

Why not \`setInterval\`? It is not aligned with the screen. It can fire twice between paints, or once when the paint is already done. It drifts, and it keeps running in a background tab.

In a background tab, rAF pauses. That is good for the battery, and it means animations resume when the user returns.

Keep the callback cheap: read layout once, then change \`transform\` and \`opacity\`, which the browser can animate without layout. Changing width, top or margin inside every frame makes the browser lay out the page repeatedly.`,
        },
        {
          id: "raf-code",
          type: "code",
          lang: "html",
          runnable: true,
          caption: "Move a box with elapsed time, not a frame counter",
          source: `<div style="height:40px;border:1px solid #ccc;border-radius:8px;overflow:hidden">
  <div id="box" style="width:32px;height:32px;margin:4px;border-radius:6px;background:#7c3aed"></div>
</div>

<script>
  const box = document.querySelector("#box");
  let start;

  function move(now) {
    start ??= now;
    const progress = Math.min((now - start) / 1000, 1);
    box.style.transform = "translateX(" + progress * 300 + "px)";
    if (progress < 1) requestAnimationFrame(move);
  }

  requestAnimationFrame(move);
</script>`,
        },
        {
          id: "raf-case",
          type: "realCase",
          title: "The progress bar that finished in half a second",
          situation: "A progress bar counted its animation frames: each callback added 1 to a counter, and the bar reached 100 when the counter did.",
          problem: "On a 60 Hz laptop it took about 1.7 seconds. On a 120 Hz monitor it finished in less than a second.",
          cause: "The code assumed 60 frames per second. A 120 Hz screen calls the callback twice as often, so the counter reached 100 twice as fast.",
          fix: "The animation uses the timestamp: progress is (now - start) / duration. The same duration passes on every screen, however often it paints.",
        },
        {
          id: "q-raf",
          type: "question",
          ideaId: "raf-paint",
          kind: "choice",
          prompt: "When does a requestAnimationFrame callback run?",
          options: [
            { id: "timer", text: "After exactly 16 ms, like a timer" },
            { id: "paint", text: "Before the browser's next paint" },
            { id: "event", text: "Only when the user moves the mouse" },
          ],
          answerId: "paint",
          why: "It is tied to the frame, not to a fixed millisecond delay.",
          difficulty: 1,
        },
        {
          id: "q-timestamp",
          type: "question",
          ideaId: "raf-timestamp",
          kind: "choice",
          prompt: "Why is the timestamp argument better than counting calls to the callback?",
          options: [
            { id: "same", text: "It is always exactly 16 ms", misconceptionId: "raf-faster" },
            { id: "rate", text: "It gives real elapsed time, so speed doesn't depend on the refresh rate" },
            { id: "random", text: "It makes the animation random" },
          ],
          answerId: "rate",
          why: "A 120 Hz screen calls you twice as often. Counting frames would then run the animation twice as fast.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "combine",
      title: "Putting it together",
      simpler:
        "Measure once, build off-stage, insert once, and let the screen ask for the next frame.",
      blocks: [
        {
          id: "combine-1",
          type: "text",
          body: `A reliable pattern for a big render:

1. Do every layout read you need **first**, or avoid reads during the build.
2. Build the subtree in a fragment, with no access to the live page.
3. Insert it once with \`append\` or \`replaceChildren\`.
4. If you need the new size, measure in the next frame, after the browser has laid it out.
5. For motion, use one rAF loop that adjusts \`transform\` and \`opacity\`.

For a one-off list of static HTML, \`innerHTML\` with a string you built yourself is also a single insert and can be faster. It is still the wrong tool for names, comments and search terms, because it reads them as HTML. Keep using \`textContent\` for those.

Measure before you optimise. The Performance panel shows the long tasks, the layouts and the frames. A change that feels faster can easily be slower; a profile shows which one it is.`,
        },
        {
          id: "combine-code",
          type: "code",
          lang: "html",
          runnable: false,
          caption: "A single insert, then one measurement in the next frame",
          source: `const fragment = document.createDocumentFragment();
for (const item of items) fragment.append(renderRow(item));

tableBody.replaceChildren(fragment);

requestAnimationFrame(() => {
  console.log("the table is now", tableBody.offsetHeight, "px tall");
});`,
        },
        {
          id: "q-combine",
          type: "question",
          ideaId: "read-write",
          kind: "choice",
          prompt: "You inserted a big list and now need its height. Where should the read go?",
          options: [
            { id: "inside", text: "Inside the loop, after each row is added" },
            { id: "after", text: "Once, after the insert; in the next frame if you need the final layout" },
            { id: "before", text: "Before the insert, while the list is empty" },
          ],
          answerId: "after",
          why: "One read after the writes gets the final layout. A read inside the loop forces a new layout on every row.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A large list or subtree that appears all at once",
      "Separating layout reads from DOM writes",
      "Animations that must match the display's refresh rate",
    ],
    avoid: [
      "Reading layout inside a loop that writes to the DOM",
      "setInterval or setTimeout for animation",
      "Changing width or position in every frame when transform would do",
    ],
  },

  explain: {
    prompt: "Why can appending rows one at a time be slow, and how do a DocumentFragment and requestAnimationFrame help?",
    modelAnswer:
      "A change to the live page can invalidate layout, and a layout read right after a write forces the browser to recalculate immediately. Doing that in a loop is layout thrashing. A DocumentFragment keeps the new nodes off-page, so I can build the whole subtree and insert it once, which means one layout instead of thousands. Reads should all happen before the writes, or in a later frame. requestAnimationFrame runs just before a paint and passes a timestamp, so I can compute progress from elapsed time and the animation stays the same speed on any refresh rate. It also pauses in background tabs.",
  },

  reviewQuestions: [
    {
      id: "r-fragment",
      ideaId: "fragment",
      kind: "choice",
      prompt: "After `list.append(fragment)`, what happens to the fragment?",
      options: [
        { id: "empty", text: "It is empty; its children moved into the list" },
        { id: "copy", text: "It keeps a copy of the children" },
        { id: "error", text: "It throws, because a fragment can't be appended" },
      ],
      answerId: "empty",
      why: "Appending a fragment moves all its children to the new parent and leaves it empty, ready to reuse.",
      difficulty: 1,
    },
    {
      id: "r-read",
      ideaId: "read-write",
      kind: "choice",
      prompt: "Which property read can force the browser to calculate layout?",
      options: [
        { id: "text", text: "el.textContent" },
        { id: "offset", text: "el.offsetHeight" },
        { id: "class", text: "el.classList" },
      ],
      answerId: "offset",
      why: "offsetHeight depends on layout. Reading it makes the browser bring layout up to date.",
      difficulty: 1,
    },
    {
      id: "r-raf",
      ideaId: "raf-paint",
      kind: "choice",
      prompt: "What does `cancelAnimationFrame(id)` do?",
      options: [
        { id: "stop", text: "Stops the callback scheduled with that id" },
        { id: "pause", text: "Pauses every animation on the page" },
        { id: "clear", text: "Clears the element's styles" },
      ],
      answerId: "stop",
      why: "The id from requestAnimationFrame is how you cancel that one scheduled callback.",
      difficulty: 1,
    },
  ],

  summary: [
    "Live DOM changes can force layout; do one insert instead of thousands",
    "Build off-page in a DocumentFragment, then append it once",
    "Read layout before writes, never write-read-write in a loop",
    "requestAnimationFrame runs before a paint and passes a timestamp",
    "Use elapsed time so speed doesn't depend on the refresh rate",
  ],

  sources: [
    { label: "MDN: DocumentFragment", url: "https://developer.mozilla.org/en-US/docs/Web/API/DocumentFragment" },
    { label: "MDN: requestAnimationFrame()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame" },
    { label: "MDN: Optimizing your site's performance", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Optimizing_startup_performance" },
    { label: "web.dev: Rendering performance", url: "https://web.dev/articles/rendering-performance" },
  ],
};
