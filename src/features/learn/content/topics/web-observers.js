// Same shape as js-closures.js (learn_topics).
export default {
  topicId: "web-observers",
  title: "IntersectionObserver",
  mystery: "The page loaded all 10,000 images at once, though the user could see five of them. Why did the browser fetch the rest?",
  minutes: 30,
  lang: "html",
  requires: ["web-dom", "web-events"],

  shortAnswer:
    "IntersectionObserver watches elements and calls one callback when they enter or leave the viewport, or cross a threshold. The browser does the checking, so you don't run layout reads on every scroll. Use it for lazy images and infinite scroll. ResizeObserver and MutationObserver watch size and DOM changes.",

  ideas: [
    { id: "observer-callback", text: "One observer watches many elements and calls a callback with an entry for each change" },
    { id: "not-scroll-handler", text: "It replaces position checks in a scroll handler, so the browser can batch the work" },
    { id: "unobserve", text: "Unobserve an element once it no longer needs watching, or it keeps being checked" },
    { id: "other-observers", text: "ResizeObserver reports size changes and MutationObserver reports DOM changes" },
  ],

  misconceptions: [
    {
      id: "scroll-needed",
      belief: "you have to listen to scroll and compare getBoundingClientRect for every element",
      correction: "That reads layout on every scroll event. IntersectionObserver lets the browser check intersections during its own work and call you with a batch.",
    },
    {
      id: "one-each",
      belief: "each element needs its own observer",
      correction: "One observer can watch many elements. entry.target tells you which one changed.",
    },
    {
      id: "fully-visible",
      belief: "isIntersecting means the element is fully visible",
      correction: "It means it crossed the threshold. With a small threshold, a corner can be enough; intersectionRatio says how much is visible.",
    },
  ],

  sections: [
    {
      id: "why",
      title: "The cost of checking on scroll",
      simpler:
        "Instead of asking a guard to look at every door after every step, you tell the guard which doors matter and let them report when one opens.",
      blocks: [
        {
          id: "why-1",
          type: "text",
          body: `The old way to detect "is this element visible?" was a scroll listener:

\`\`\`js
window.addEventListener("scroll", () => {
  for (const card of cards) {
    const box = card.getBoundingClientRect();
    if (box.top < innerHeight) load(card);
  }
});
\`\`\`

It looks harmless, but \`getBoundingClientRect\` asks for the current layout. If the handler changes the page, the next read forces the browser to calculate layout again. Scroll events fire many times per second, and the work grows with the number of elements.

\`IntersectionObserver\` turns it around. You tell the browser which elements to watch. The browser checks intersections during its own rendering work and calls you with a **batch** of entries. Your callback runs only when something crosses a threshold, not on every scroll pixel.

Each entry has \`target\`, \`isIntersecting\`, \`intersectionRatio\` and rectangles. Options:

- \`root\`: the box to compare against. The viewport by default; an element for a scrollable panel.
- \`rootMargin\`: grows or shrinks that box, so you can start loading before the element is visible.
- \`threshold\`: the ratios at which to call you, from 0 to 1.`,
        },
        { id: "why-pic", type: "picture", diagram: "render-path", alt: "The browser calculates layout and paint; an observer can report intersections without your scroll code reading layout" },
        {
          id: "why-code",
          type: "code",
          lang: "html",
          runnable: true,
          caption: "One observer, many cards. Scroll the box.",
          source: `<div id="box" style="height:180px;overflow:auto;border:1px solid #ccc">
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 1</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 2</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 3</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 4</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 5</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 6</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 7</div>
  <div class="card" style="padding:12px;border-bottom:1px solid #eee">Card 8</div>
  <div class="card" style="padding:12px">Card 9</div>
</div>
<p id="out" style="color:#555">Scroll the box to see the observer work.</p>

<script>
  const box = document.querySelector("#box");
  const out = document.querySelector("#out");

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.style.background = "#dcfce7";
        out.textContent = entry.target.textContent + " is visible";
      }
    }
  }, { root: box });

  for (const card of box.querySelectorAll(".card")) observer.observe(card);
</script>`,
        },
        {
          id: "q-why",
          type: "question",
          ideaId: "not-scroll-handler",
          kind: "choice",
          prompt: "Why is IntersectionObserver usually better than a scroll listener that calls `getBoundingClientRect` for every card?",
          options: [
            { id: "faster", text: "It runs the same checks on a faster thread", misconceptionId: "scroll-needed" },
            { id: "batch", text: "It avoids forcing layout on every scroll and lets the browser batch the reports" },
            { id: "images", text: "It downloads images by itself" },
          ],
          answerId: "batch",
          why: "The browser can check intersections as part of its own layout work, and your code runs only when a threshold is crossed.",
          difficulty: 1,
        },
        {
          id: "q-root",
          type: "question",
          ideaId: "not-scroll-handler",
          kind: "choice",
          prompt: "Cards scroll inside a panel, not the page. Which option makes the observer watch the panel?",
          options: [
            { id: "root", text: "root: panel" },
            { id: "margin", text: "rootMargin: \"0px\"" },
            { id: "threshold", text: "threshold: 0.5" },
          ],
          answerId: "root",
          why: "root is the box the observer compares against. The viewport is the default; the scrollable panel is the right root here.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "lazy",
      title: "Lazy images",
      simpler:
        "Leave the photo face-down until someone walks up to it, then turn it over. That is lazy loading.",
      blocks: [
        {
          id: "lazy-1",
          type: "text",
          body: `A gallery with a thousand images should not download a thousand images at load. Lazy loading delays the request until the image is near the viewport.

The pattern: the HTML holds the address in a data attribute, not in \`src\`. An observer watches the image. When it intersects, copy \`data-src\` into \`src\` and stop watching that image. If loading fails, show a placeholder and keep a retry path.

\`\`\`html
<img data-src="/photos/1.jpg" alt="Dune at sunrise" width="400" height="300">
\`\`\`

Modern browsers also support \`<img loading="lazy">\` with no JavaScript. It is the simplest choice for ordinary images. Use an observer when you need control: a placeholder, a fade-in, a different source per screen size, or a background image.

Always set width and height, or a CSS aspect ratio. Otherwise the page jumps when each image arrives, and every element below it moves.`,
        },
        {
          id: "lazy-code",
          type: "code",
          lang: "html",
          runnable: false,
          caption: "Load the real image when it gets close",
          source: `<img data-src="/photos/1.jpg" alt="Dune at sunrise" width="400" height="300">

<script>
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target;
      img.src = img.dataset.src;
      observer.unobserve(img);
    }
  }, { rootMargin: "300px" });

  observer.observe(document.querySelector("img[data-src]"));
</script>`,
        },
        {
          id: "lazy-case",
          type: "realCase",
          title: "The gallery that downloaded a gigabyte",
          situation: "A photo gallery rendered every image for a collection of 10,000 photos, all with a src, and then hid the ones outside the page.",
          problem: "Opening the page on mobile used over a gigabyte of data and took a minute. Users on a data plan were furious.",
          cause: "Every img started loading as soon as it entered the DOM. CSS only hid the result; the browser had already fetched it.",
          fix: "The list puts data-src on each image and watches them with one IntersectionObserver. Only images near the viewport get a src. The browser's own loading=\"lazy\" covered the rest.",
        },
        {
          id: "q-lazy",
          type: "question",
          ideaId: "unobserve",
          kind: "choice",
          prompt: "A lazy image just received its real `src`. What should the callback do next?",
          options: [
            { id: "keep", text: "Keep observing it in case it changes" },
            { id: "stop", text: "Unobserve it, because this image is done" },
            { id: "disconnect", text: "Disconnect the observer for every image" },
          ],
          answerId: "stop",
          why: "The image no longer needs the observer. Unobserve removes just this one; the other images keep loading.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "infinite",
      title: "Infinite scroll",
      simpler:
        "Put a flag at the end of the list. When the reader reaches the flag, fetch the next page and put a new flag behind it.",
      blocks: [
        {
          id: "infinite-1",
          type: "text",
          body: `Infinite scroll watches a **sentinel**: an empty element after the last row. When the sentinel approaches the viewport, load the next page.

\`\`\`js
const sentinel = document.querySelector("#end");
const observer = new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting) loadNextPage();
}, { rootMargin: "400px" });

observer.observe(sentinel);
\`\`\`

Two guards matter.

**One request at a time.** The sentinel stays visible while the request is running, so the callback can fire again. Keep a \`loading\` flag and return early while it is true.

**Stop at the end.** When the server says there is no next page, unobserve the sentinel and show "You're all caught up". Otherwise the page keeps asking.

Use the same observer for a scrollable panel by setting \`root\` to that panel. Do not attach a scroll listener as well; that is the work the observer replaced.`,
        },
        {
          id: "infinite-code",
          type: "code",
          lang: "html",
          runnable: true,
          caption: "Scroll the box: the sentinel loads one page at a time.",
          source: `<div id="feed" style="height:180px;overflow:auto;border:1px solid #ccc;padding:4px"></div>

<script>
  const feed = document.querySelector("#feed");
  const end = document.createElement("div");
  end.textContent = "Loading…";
  feed.append(end);

  let loading = false;
  let page = 0;

  function addPage() {
    for (let i = 1; i <= 6; i++) {
      const row = document.createElement("div");
      row.textContent = "Item " + (page * 6 + i);
      feed.insertBefore(row, end);
    }
    page++;
  }

  addPage();

  const observer = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting || loading) return;
    loading = true;
    setTimeout(() => {
      if (page < 3) addPage();
      else {
        observer.disconnect();
        end.textContent = "You're all caught up";
      }
      loading = false;
    }, 300);
  }, { root: feed, rootMargin: "60px" });

  observer.observe(end);
</script>`,
        },
        {
          id: "infinite-case",
          type: "realCase",
          title: "Five pages at once",
          situation: "An infinite feed loads the next page when a sentinel becomes visible.",
          problem: "On a fast connection, it sometimes appended page 2, page 3 and page 4 at the same moment, with duplicates.",
          cause: "The sentinel stayed visible during the request. Each callback started a load because nothing marked the previous one as running, and each read the same page number.",
          fix: "A loading flag is set before the request and cleared in finally. The page number is incremented once, and the observer is disconnected when there is no next page.",
        },
        {
          id: "q-infinite",
          type: "question",
          ideaId: "observer-callback",
          kind: "choice",
          prompt: "An observer watches a sentinel. What does `entries[0].isIntersecting` tell the scrolling code?",
          options: [
            { id: "visible", text: "The sentinel crossed the configured threshold and is visible enough to act on" },
            { id: "loaded", text: "The next page finished loading" },
            { id: "top", text: "The page is at the top" },
          ],
          answerId: "visible",
          why: "isIntersecting is about geometry, not about your data. The loading flag and the server response decide whether more rows exist.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "others",
      title: "ResizeObserver and MutationObserver",
      simpler:
        "Three guards, three jobs: one watches what you can see, one watches how big a thing is, one watches what appears in the tree.",
      blocks: [
        {
          id: "others-1",
          type: "text",
          body: `IntersectionObserver is not the only observer.

**ResizeObserver** calls you when an element's size changes. Use it for a chart that must redraw at a new width, or a component that must switch layouts inside a container. A \`window\` resize listener misses changes caused by other elements.

**MutationObserver** calls you when the DOM changes: a child was added or removed, an attribute changed, text changed. Use it to integrate with third-party code you can't edit, or to react to content inserted elsewhere. Its callbacks are asynchronous and batched.

Two traps:

- A MutationObserver callback that changes the DOM can trigger itself. Make the change idempotent or disconnect before writing.
- These observers measure what they are told to. They are not a licence to lay out the page in JavaScript. Prefer CSS for size and position.

All three are well supported. \`ResizeObserver\` entered browsers in 2020; there is no reason to polyfill it for current targets.`,
        },
        {
          id: "others-code",
          type: "code",
          lang: "html",
          runnable: false,
          caption: "A chart that redraws when its box changes",
          source: `<div id="chart"></div>

<script>
  const chart = document.querySelector("#chart");
  const resize = new ResizeObserver((entries) => {
    const box = entries[0].contentRect;
    draw(chart, box.width, box.height);
  });

  resize.observe(chart);
</script>`,
        },
        {
          id: "q-others",
          type: "question",
          ideaId: "other-observers",
          kind: "choice",
          prompt: "A library inserts rows into a table you don't control, and you must add a class to each new row. Which observer fits?",
          options: [
            { id: "intersection", text: "IntersectionObserver" },
            { id: "resize", text: "ResizeObserver" },
            { id: "mutation", text: "MutationObserver" },
          ],
          answerId: "mutation",
          why: "The event is a DOM change, which is exactly what MutationObserver reports.",
          difficulty: 1,
        },
        {
          id: "q-mutation-loop",
          type: "question",
          ideaId: "other-observers",
          kind: "find-bug",
          prompt: "A MutationObserver adds a class to every new row, and that class change is also a mutation it reports. What is the risk?",
          options: [
            { id: "loop", text: "The callback can trigger itself repeatedly" },
            { id: "crash", text: "The browser throws a quota error" },
            { id: "none", text: "Observers ignore attribute changes" },
          ],
          answerId: "loop",
          why: "A callback that writes to what it watches can keep waking itself. Make the write idempotent, filter the record, or disconnect first.",
          difficulty: 2,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Lazy-loading images or components near the viewport",
      "Infinite scroll with a sentinel and a loading guard",
      "Knowing whether a widget is actually seen",
    ],
    avoid: [
      "A scroll handler that reads layout for every element",
      "Forgetting to unobserve or disconnect",
      "Using observers to do layout that CSS can do",
    ],
  },

  explain: {
    prompt: "How does IntersectionObserver replace scroll checks, and how would you use it for lazy images and infinite scroll?",
    modelAnswer:
      "Instead of listening to scroll and calling getBoundingClientRect for every element, I observe the elements and the browser calls one callback with batches of entries when they cross a threshold. For lazy images, the address sits in data-src; when entry.isIntersecting is true I copy it to src and unobserve that image. For infinite scroll, I observe a sentinel after the list with a rootMargin, guard with a loading flag so only one request runs, and disconnect when the server says there are no more pages. One observer can watch many elements. ResizeObserver and MutationObserver do similar jobs for size and DOM changes.",
  },

  reviewQuestions: [
    {
      id: "r-batch",
      ideaId: "observer-callback",
      kind: "choice",
      prompt: "Ten images cross the threshold at the same moment. How often does the observer's callback run?",
      options: [
        { id: "ten", text: "Ten times, once per image", misconceptionId: "one-each" },
        { id: "one", text: "Once, with ten entries in the list" },
        { id: "never", text: "Once per scroll event" },
      ],
      answerId: "one",
      why: "Callbacks are batched. Loop over entries and use entry.target.",
      difficulty: 2,
    },
    {
      id: "r-ratio",
      ideaId: "unobserve",
      kind: "choice",
      prompt: "A sentinel is no longer needed. What is the smallest correct cleanup?",
      options: [
        { id: "none", text: "Nothing: observers forget removed elements", misconceptionId: "one-each" },
        { id: "unobserve", text: "observer.unobserve(sentinel)" },
        { id: "reload", text: "Reload the page" },
      ],
      answerId: "unobserve",
      why: "unobserve stops this target. disconnect stops all targets of that observer.",
      difficulty: 1,
    },
    {
      id: "r-others",
      ideaId: "other-observers",
      kind: "choice",
      prompt: "Which observer tells you that an element's width changed because its container changed?",
      options: [
        { id: "intersection", text: "IntersectionObserver" },
        { id: "resize", text: "ResizeObserver" },
        { id: "mutation", text: "MutationObserver" },
      ],
      answerId: "resize",
      why: "ResizeObserver reports an element's own box changing, whatever caused it.",
      difficulty: 1,
    },
  ],

  summary: [
    "Observe elements instead of checking positions on every scroll",
    "One observer can watch many targets and reports entries in batches",
    "Unobserve what is done; disconnect the whole observer at the end",
    "Infinite scroll needs a sentinel, a loading guard and a stop condition",
    "ResizeObserver watches size, MutationObserver watches DOM changes",
  ],

  sources: [
    { label: "MDN: IntersectionObserver", url: "https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API" },
    { label: "MDN: ResizeObserver", url: "https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver" },
    { label: "MDN: MutationObserver", url: "https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver" },
    { label: "web.dev: Lazy loading images", url: "https://web.dev/articles/lazy-loading-images" },
  ],
};
