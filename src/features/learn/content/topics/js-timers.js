// Same shape as js-closures.js (learn_topics).
export default {
  topicId: "js-timers",
  title: "Timers: setTimeout and setInterval",
  mystery: "A setTimeout(fn, 100) fired after 400 ms — the machine wasn't busy. What delayed it?",
  minutes: 30,
  lang: "js",
  requires: ["js-event-loop"],

  shortAnswer:
    "A timer asks the host to call your function after at least that many milliseconds. The delay is a minimum: the callback waits for the stack and every microtask, and browsers clamp short and background timers. Keep the handle to stop it.",

  ideas: [
    { id: "minimum-delay", text: "The delay is a minimum, and the callback runs only when the stack is empty" },
    { id: "clamping", text: "Browsers clamp very short delays and slow timers in background tabs" },
    { id: "clear-handles", text: "Each timer returns a handle, and clearing it needs that handle" },
    { id: "recursive-over-interval", text: "setInterval starts on a fixed schedule; a recursive setTimeout waits for the work to finish" },
  ],

  misconceptions: [
    {
      id: "exact-time",
      belief: "setTimeout(fn, 100) runs exactly 100 ms later",
      correction: "100 ms is the earliest moment. The callback runs when the stack is free, which can be much later.",
    },
    {
      id: "interval-clock",
      belief: "setInterval is a reliable clock",
      correction: "It only asks for a callback around each period. Work, background tabs and clamping make it late, drift and sometimes pile up.",
    },
    {
      id: "clear-kinds",
      belief: "clearTimeout only works on setTimeout and clearInterval only on setInterval",
      correction: "In browsers both clear functions share the same timers, so either handle works on either. Use the matching one for readability.",
    },
  ],

  sections: [
    {
      id: "delay",
      title: "A minimum, not a promise",
      simpler:
        "You ask a friend to call you after lunch. If their meeting runs long, the call comes later. Lunch was the earliest time, not the exact time.",
      blocks: [
        {
          id: "delay-1",
          type: "text",
          body: `A timer doesn't run your function. It asks the **host** (the browser or Node) to put it in a queue after **at least** that many milliseconds.

The rest is the event loop you already know. The callback runs only when the call stack is empty and every microtask has been handled. So \`setTimeout(fn, 100)\` means "not before 100 ms", not "at 100 ms".

If a 400 ms calculation is on the stack when the 100 ms pass, \`fn\` runs after the calculation. The timer didn't fail. There was simply no free moment.

That makes timers poor clocks. For measuring elapsed time, read \`performance.now()\`. For ordering asynchronous work, use promises and \`await\`.`,
        },
        { id: "delay-pic", type: "picture", diagram: "event-loop", alt: "A timer's callback joins the task queue and waits for the stack and microtasks to clear" },
        {
          id: "delay-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const start = Date.now();

setTimeout(() => {
  console.log("timer after at least 200 ms:", Date.now() - start >= 200);
}, 0);

// Keep the stack busy, so the due timer cannot run
while (Date.now() - start < 200) {}

console.log("loop done");`,
          output: ["loop done", "timer after at least 200 ms: true"],
        },
        {
          id: "q-delay",
          type: "question",
          ideaId: "minimum-delay",
          kind: "choice",
          prompt: "A 0 ms timer is set, then a calculation keeps the stack busy for 300 ms. When does the callback run?",
          options: [
            { id: "at-zero", text: "Right away, at 0 ms", misconceptionId: "exact-time" },
            { id: "middle", text: "Between two turns of the calculation" },
            { id: "after", text: "After the calculation, when the stack is empty" },
          ],
          answerId: "after",
          why: "The delay only decides when the callback becomes ready. It still waits for the running task to finish.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "clamp",
      title: "Why 0 is not 0",
      simpler:
        "The browser rounds very short waits up, and it slows timers down when nobody is looking at the page. It is protecting the battery and the screen.",
      blocks: [
        {
          id: "clamp-1",
          type: "text",
          body: `Browsers do not honour every delay exactly.

- After **five nested timers**, the delay is clamped to about **4 ms**. A loop of \`setTimeout(fn, 0)\` therefore runs at roughly 250 calls per second.
- A page in a **background tab** gets timers only about once per second, sometimes far less. On a phone with the screen off, almost nothing runs.
- Delays are 32-bit integers. A value above 2,147,483,647 ms (about 24.8 days) overflows: some engines run it immediately, and Node warns and uses 1 ms.

Node is its own host and has its own rules. It doesn't paint or throttle tabs, but a 0 ms timer still waits for the current turn to finish.

The practical rule: use timers for **later**, not for **exactly then**. If a countdown must stay correct while the tab sleeps, store the end time and compare it with \`Date.now()\` when the page wakes up.`,
        },
        {
          id: "clamp-case",
          type: "realCase",
          title: "The session that ended early",
          situation: "A page shows \"Your session ends in 15 minutes\" and subtracts one from the number every 60 seconds with setInterval.",
          problem: "A user left the tab in the background for ten minutes. On return the counter had barely moved, but the server rejected the next request.",
          cause: "The background tab was throttled, so the interval ran far fewer times than minutes had passed. The display was counting its own ticks, not real time.",
          fix: "The page stores the expiry timestamp and renders the remaining time from `Date.now()`. The number is correct after any pause, and it agrees with the server.",
        },
        {
          id: "q-clamp",
          type: "question",
          ideaId: "clamping",
          kind: "choice",
          prompt: "A background tab runs `setInterval(tick, 100)`. The user returns after a minute. What happened?",
          options: [
            { id: "exact", text: "It called tick exactly 600 times, on time", misconceptionId: "interval-clock" },
            { id: "throttled", text: "The browser throttled it, so there were far fewer calls" },
            { id: "error", text: "It threw an error and stopped" },
          ],
          answerId: "throttled",
          why: "Background pages are slowed to save power, so the 100 ms period is not kept. A countdown must compare with the real time.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "clear",
      title: "Keeping the handle",
      simpler:
        "When you book a wake-up call, you get a number. Quote that number to cancel it. A different number cancels nothing.",
      blocks: [
        {
          id: "clear-1",
          type: "text",
          body: `Both functions return a **handle**:

\`\`\`js
const id = setTimeout(show, 1000);
clearTimeout(id);
\`\`\`

Keep the handle and pass it to \`clearTimeout\` or \`clearInterval\` to stop the timer. Clearing one that already ran does nothing, so calling it twice is safe.

In browsers the two clear functions share the same list, so either clears either. In Node they both return a \`Timeout\` object, and you should still use the matching function for readability.

Arguments after the delay are passed to the callback: \`setTimeout(show, 1000, "Ada")\` calls \`show("Ada")\`. A **string** as the first argument is evaluated as code. Never do that.

A timer nobody clears keeps its callback and everything it remembers alive. In a component, clear it when the component goes away.`,
        },
        {
          id: "clear-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `const cancelled = setTimeout(() => console.log("never"), 10);
clearTimeout(cancelled);

// Extra arguments after the delay go to the callback
const kept = setTimeout((name, count) => {
  console.log("kept:", name, count);
}, 10, "Ada", 2);

console.log("scheduled:", Boolean(kept));`,
          output: ["scheduled: true", "kept: Ada 2"],
        },
        {
          id: "q-clear",
          type: "question",
          ideaId: "clear-handles",
          kind: "choice",
          prompt: "You saved the handle from `setInterval`. Which call reliably stops it?",
          options: [
            { id: "matching", text: "clearInterval(handle)" },
            { id: "only", text: "Only setTimeout can clear an interval", misconceptionId: "clear-kinds" },
            { id: "name", text: "Calling the callback with null" },
          ],
          answerId: "matching",
          why: "A timer is stopped through its handle. In browsers the other clear function also works, but the matching one says what you mean.",
          difficulty: 1,
        },
        {
          id: "q-clear-run",
          type: "question",
          ideaId: "clear-handles",
          kind: "choice",
          prompt: "A timer has already run. The cleanup code then calls `clearTimeout` with its old handle. What happens?",
          options: [
            { id: "nothing", text: "Nothing: the timer is finished, so there is nothing left to stop" },
            { id: "throws", text: "It throws, because the handle is no longer valid" },
            { id: "rerun", text: "It runs the callback again" },
          ],
          answerId: "nothing",
          why: "Clearing a timer that already fired is a harmless no-op, which makes cleanup safe even when the timing is uncertain.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "repeat",
      title: "Interval or recursive timeout",
      simpler:
        "An interval is an alarm that rings every minute, even if you are still busy with the last ring. A recursive timeout sets the next alarm after you have finished.",
      blocks: [
        {
          id: "repeat-1",
          type: "text",
          body: `\`setInterval(fn, 1000)\` keeps to a schedule. It does **not** wait for \`fn\` to finish. If fn takes 700 ms, the calls can pile up. If the tab was asleep, several may arrive in a burst.

A recursive \`setTimeout\` schedules the next call **after** the work is done:

\`\`\`js
function poll() {
  load().finally(() => setTimeout(poll, 1000));
}
\`\`\`

Now there is one second between the end of one round and the start of the next. The gap is stable, and the clock drifts. That is usually what you want for polling.

If a clock must not drift, schedule against an absolute time: keep the start time and pass \`start + n * 1000 - Date.now()\`. For animation, use neither: \`requestAnimationFrame\` is tied to the screen.`,
        },
        {
          id: "repeat-code",
          type: "code",
          lang: "js",
          runnable: true,
          source: `let n = 0;

function step() {
  n++;
  console.log("step", n);
  if (n < 3) setTimeout(step, 5);
}

step();`,
          output: ["step 1", "step 2", "step 3"],
        },
        {
          id: "repeat-case",
          type: "realCase",
          title: "The countdown that ticked twice as fast",
          situation: "A countdown component starts `setInterval(tick, 1000)` when it appears.",
          problem: "After a hot reload during development, it counted down twice as fast. In production, opening and closing the dialog left a second interval running.",
          cause: "The component started a new interval on every mount, and nothing cleared the old one. Two handles, two ticks per second.",
          fix: "Store the handle and clear it in the effect's cleanup, which runs when the component is unmounted. The same rule applies to every timer on `window` or on elements that stay.",
        },
        {
          id: "q-repeat",
          type: "question",
          ideaId: "recursive-over-interval",
          kind: "choice",
          prompt: "A polling request must start one second **after the previous one finishes**. Which do you use?",
          options: [
            { id: "interval", text: "setInterval(poll, 1000)" },
            { id: "recursive", text: "A recursive setTimeout, scheduled when the request finishes" },
            { id: "raf", text: "requestAnimationFrame(poll)" },
          ],
          answerId: "recursive",
          why: "An interval keeps its own schedule and can start a second request while the first is still running. The recursive timer waits for the work.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "mistakes",
      title: "Common mistakes",
      simpler:
        "Don't treat a timer as a clock. Clear what you started. And let the finish of the work decide when the next round begins.",
      blocks: [
        {
          id: "mistakes-1",
          type: "text",
          body: `**Waiting for a timer instead of the data.** \`await new Promise((r) => setTimeout(r, 1000))\` is fine as a pause, but don't use it to wait for a request. The request has its own promise.

**Expecting \`setTimeout(fn, 0)\` to run before the current task.** It can't. It is a new task.

**Forgetting a running timer.** An interval keeps firing after its element was removed unless you clear it.

**Using a delay as an interval.** A timeout at the end of the work is usually safer than \`setInterval\`, because the work decides when the next round can start.`,
        },
        {
          id: "mistakes-compare",
          type: "compare",
          wrong: `setInterval(sync, 1000);`,
          right: `function sync() {
  doWork().finally(() => setTimeout(sync, 1000));
}

sync();`,
          why: "The interval starts a call every second even while the last one is still running. The recursive timer waits for the work to finish first.",
        },
        {
          id: "q-mistakes",
          type: "question",
          ideaId: "minimum-delay",
          kind: "predict",
          prompt: "What does this print?",
          code: `setTimeout(() => console.log("later"), 0);
console.log("now");`,
          options: [
            { id: "later-now", text: "later, now", misconceptionId: "exact-time" },
            { id: "now-later", text: "now, later" },
            { id: "both", text: "Both at the same time" },
          ],
          answerId: "now-later",
          why: "The timer is a new task. The current script finishes first.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "A pause between steps that really needs time",
      "Polling with a recursive setTimeout",
      "Clearing timers in cleanup when a view goes away",
    ],
    avoid: [
      "Precise scheduling or measuring elapsed time",
      "setInterval for work that can take longer than the period",
      "Code in a string instead of a function",
    ],
  },

  explain: {
    prompt: "Why is a timer's delay a minimum, and when should you prefer a recursive setTimeout over setInterval?",
    modelAnswer:
      "The timer hands the waiting to the host, and the callback goes into the task queue. It runs only when the stack is empty and all microtasks are done, so a busy stack or a background tab can delay it far beyond the number I passed. Browsers also clamp very short delays and throttle background pages. setInterval keeps its own schedule and can start the next call before the previous one finished, which makes calls pile up. A recursive setTimeout schedules the next call after the work, so there is a stable gap and no overlap. For a clock that must not drift I compare against an absolute time.",
  },

  reviewQuestions: [
    {
      id: "r-order",
      ideaId: "minimum-delay",
      kind: "predict",
      prompt: "What does this print?",
      code: `setTimeout(() => console.log("T"), 0);
Promise.resolve().then(() => console.log("P"));
console.log("S");`,
      options: [
        { id: "tps", text: "T, P, S", misconceptionId: "exact-time" },
        { id: "spt", text: "S, P, T" },
        { id: "stp", text: "S, T, P" },
      ],
      answerId: "spt",
      why: "The script runs first (S), then the microtask (P), and the timer is the next task (T).",
      difficulty: 2,
    },
    {
      id: "r-interval",
      ideaId: "recursive-over-interval",
      kind: "choice",
      prompt: "`setInterval(sync, 100)` starts a sync that takes 300 ms. What happens?",
      options: [
        { id: "wait", text: "The next call waits until the current one ends", misconceptionId: "interval-clock" },
        { id: "pile", text: "Calls become due while the work runs, so they can pile up" },
        { id: "throw", text: "It throws an overlap error" },
      ],
      answerId: "pile",
      why: "The interval doesn't wait for the callback. Later calls become ready and join the queue.",
      difficulty: 2,
    },
    {
      id: "r-clear",
      ideaId: "clear-handles",
      kind: "choice",
      prompt: "A component starts a timer and is removed a moment later. What should the cleanup do?",
      options: [
        { id: "nothing", text: "Nothing: the timer stops with the element" },
        { id: "clear", text: "Call clearTimeout or clearInterval with the saved handle" },
        { id: "reload", text: "Reload the page" },
      ],
      answerId: "clear",
      why: "Timers are independent of elements. Without clearing, the callback keeps running and keeps its memory.",
      difficulty: 1,
    },
  ],

  summary: [
    "A timer's delay is a minimum; the callback waits for an empty stack",
    "Browsers clamp short delays and throttle background tabs",
    "Keep the handle to clear a timer, and clear it in cleanup",
    "setInterval keeps a schedule; recursive setTimeout waits for the work",
    "Use a real clock for elapsed time, not a count of ticks",
  ],

  sources: [
    { label: "MDN: setTimeout()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout" },
    { label: "MDN: setInterval()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval" },
    { label: "HTML Standard: Timers", url: "https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers" },
    { label: "Node.js: Timers", url: "https://nodejs.org/api/timers.html" },
  ],
};
