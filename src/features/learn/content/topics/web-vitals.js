import { text, question, compare, realCase, reviewQuestion } from "@/features/learn/lib/topicBlocks.js";

const code = (id, lang, runnable, source, outputOrCaption, caption) => ({
  id,
  type: "code",
  lang,
  source,
  runnable,
  ...(Array.isArray(outputOrCaption) ? { output: outputOrCaption } : { caption: outputOrCaption }),
  ...(caption ? { caption } : {}),
});

export default {
  topicId: "web-vitals",
  title: "Core Web Vitals and page speed",
  mystery:
    "Your Lighthouse score is 95, your analytics say users love the product, and your bounce rate is climbing anyway. The score measured the wrong moment — the one your users actually feel is invisible to it. What are you missing?",
  minutes: 20,
  lang: "js",
  requires: ["web-dom-performance"],

  shortAnswer:
    "Core Web Vitals are three user-centric metrics: LCP (loading — is the page useful?), INP (interactivity — does it respond?), CLS (stability — does it jump?). They're measured in the real world via the web-vitals library and field data, not just Lighthouse lab scores. Optimizing them means attacking render-blocking resources, long tasks, and layout shifts.",

  ideas: [
    { id: "three-metrics", text: "LCP, INP, CLS measure loading, responsiveness, and visual stability" },
    { id: "field-vs-lab", text: "Field data (real users, p75) is what Google ranks; lab data (Lighthouse) is for debugging" },
    { id: "lcp-fix", text: "LCP improves by cutting render-blocking resources and prioritizing the hero content" },
    { id: "inp-fix", text: "INP improves by breaking long tasks and deferring non-critical work" },
    { id: "cls-fix", text: "CLS improves by reserving space for images/fonts/ads before they load" },
  ],

  misconceptions: [
    {
      id: "score-is-truth",
      belief: "A high Lighthouse score means users have a fast experience",
      correction: "Lighthouse is a lab test on one simulated device. Field data from real users on real networks is what Google uses — they diverge constantly.",
    },
    {
      id: "fid-inp",
      belief: "FID is still the interactivity metric",
      correction: "FID was replaced by INP in March 2024. INP measures the worst interaction latency across the whole page visit, not just the first input.",
    },
    {
      id: "speed-only",
      belief: "Web Vitals are just about making things faster",
      correction: "CLS is about stability, not speed — a fast page that jumps as fonts load still fails. INP is about responsiveness to input, not load time.",
    },
    {
      id: "optimize-lcp-only",
      belief: "If LCP is good, the page is fine",
      correction: "A page can paint fast then freeze on interaction (bad INP) or jump constantly (bad CLS). All three must pass — 'good' is p75 under thresholds for all.",
    },
  ],

  sections: [
    {
      id: "metrics",
      title: "The three metrics, decoded",
      simpler:
        "LCP asks 'when did the main thing appear?', INP asks 'does it respond when I touch it?', CLS asks 'does the page jump while I read?'. Each maps to a different moment of the user's experience.",
      blocks: [
        text(
          "metrics-1",
          `**LCP — Largest Contentful Paint** (loading): when the biggest visible element renders. Good ≤ 2.5s. Usually the hero image or headline — everything blocking it (CSS, fonts, JS) delays it.

**INP — Interaction to Next Paint** (responsiveness): the latency of interactions across the visit, reported at the 98th percentile of the worst ones. Good ≤ 200ms. Long tasks (>50ms) on the main thread are the enemy.

**CLS — Cumulative Layout Shift** (stability): a score of unexpected layout movement, summed over the visit. Good ≤ 0.1. Images without dimensions, late-loading fonts, injected ads/embeds are the usual suspects.

Google ranks on **field data** (CrUX, p75 of real users) — lab tools only approximate it.`,
        ),
        code(
          "metrics-code",
          "js",
          true,
          `// Reading the metrics in the browser (web-vitals library pattern)
// These are the thresholds Google uses for 'good'
const thresholds = { LCP: 2500, INP: 200, CLS: 0.1 };

const report = { LCP: 1800, INP: 320, CLS: 0.05 };
for (const [name, value] of Object.entries(report)) {
  const good = value <= thresholds[name];
  console.log(name + ":", value, good ? "GOOD" : "NEEDS WORK");
}`,
          ["LCP: 1800 GOOD", "INP: 320 NEEDS WORK", "CLS: 0.05 GOOD"],
          "INP fails even though the page loads fast — responsiveness is a separate problem",
        ),
        question(
          "metrics-q",
          "three-metrics",
          "A page loads in 1s, responds instantly, but an ad injects above the fold pushing content down. Which metric fails?",
          {
            cls: "CLS — unexpected layout shift",
            lcp: "LCP — the ad delayed the paint",
            inp: "INP — the ad is an interaction",
          },
          "cls",
          "Content moving after paint is exactly what CLS measures — regardless of how fast everything loaded.",
        ),
      ],
    },
    {
      id: "field-vs-lab",
      title: "Field vs lab: why your score lies to you",
      simpler:
        "Lighthouse tests your page on a simulated Moto G4 with throttled CPU — once, in a controlled room. CrUX measures real users on real phones on real 4G — a crowd-sourced average. They answer different questions.",
      blocks: [
        text(
          "field-1",
          `**Lab data** (Lighthouse, DevTools): reproducible, debuggable, runs on demand. Great for finding problems; terrible at predicting real-user experience because the simulation is one device, one network, one run.

**Field data** (Chrome UX Report / CrUX): the p75 of actual page loads from opted-in Chrome users. This is what Google Search uses for ranking and what 'good' officially means.

The \`web-vitals\` npm package reports LCP/INP/CLS from real sessions — send them to analytics (or use \`onLCP\`, \`onINP\`, \`onCLS\` callbacks) to see your field numbers. Vercel/Netlify analytics and Search Console's Core Web Vitals report show CrUX data for your origin.`,
        ),
        compare(
          "field-compare",
          `// Lab: one simulated run
// Lighthouse: LCP 4.2s on Moto G4 + slow 4G
// 'Your site is slow' — but is it?`,
          `// Field: p75 of real users
// CrUX: LCP 1.8s, INP 120ms, CLS 0.02
// Real users on real networks — the number that ranks`,
          "Lab tells you what's theoretically possible to fix; field tells you what users actually get. Optimize for field, debug with lab.",
        ),
        question(
          "field-q",
          "field-vs-lab",
          "Google Search ranks pages by…",
          {
            crux: "CrUX field data — p75 of real user experiences",
            lighthouse: "Lighthouse lab scores",
            pagespeed: "PageSpeed Insights score only",
          },
          "crux",
          "Ranking uses real-user field data (CrUX). PageSpeed Insights shows both, but the ranking signal is field data.",
        ),
      ],
    },
    {
      id: "fixes",
      title: "Fixing each metric",
      simpler:
        "Each metric has a signature fix: LCP wants the critical path short, INP wants the main thread free, CLS wants space reserved before content arrives.",
      blocks: [
        text(
          "fixes-1",
          `**LCP**: preload the hero image (\`<link rel="preload" as="image">\`), inline critical CSS, defer non-critical JS, use a CDN, serve modern image formats (AVIF/WebP), and avoid client-side rendering for the hero.

**INP**: break long tasks (>50ms) into chunks, move heavy work off the main thread (Web Workers), debounce input handlers, use \`scheduler.yield()\` or \`requestIdleCallback\` for non-urgent work, and lazy-load below-the-fold interactive components.

**CLS**: always set \`width\`/\`height\` on images and videos, reserve space for ads/embeds with aspect-ratio boxes, use \`font-display: optional\` or preload fonts, and avoid injecting content above existing content after load.`,
        ),
        realCase(
          "hero-lcp",
          "The hero image that loaded last",
          "A marketing page had a beautiful hero — a 4 MB PNG served from the app server, discovered only after HTML+CSS+JS parsed.",
          "LCP was 6.1s on field data; mobile users bounced before the hero appeared.",
          "The image wasn't preloaded and wasn't prioritized — the browser found it late in the waterfall.",
          "Converted to AVIF (~180 KB), added <link rel=\"preload\" as=\"image\" href=\"...\">, and set fetchpriority=\"high\". LCP dropped to 1.9s.",
        ),
        realCase(
          "chatty-input",
          "The search box that froze",
          "A search input fired a heavy filter+render on every keystroke synchronously — each keystroke blocked the main thread for 300ms+.",
          "INP was 480ms; typing felt laggy even though the page loaded fast.",
          "Every input event ran the full pipeline synchronously — no debounce, no chunking.",
          "Debounced the input 150ms, moved filtering to a Web Worker, and yielded between chunks with scheduler.yield(). INP dropped under 200ms.",
        ),
        question(
          "fixes-q",
          "cls-fix",
          "An image without width/height attributes causes layout shift. The fix is…",
          {
            dims: "Set explicit width/height (or aspect-ratio) so space is reserved before load",
            lazy: "Add loading=\"lazy\"",
            preload: "Preload the image",
          },
          "dims",
          "CLS is about reserved space — dimensions let the browser allocate the box before the image arrives. Lazy/preload don't reserve layout space.",
        ),
      ],
    },
    {
      id: "measure",
      title: "Measuring in production",
      simpler:
        "You can't optimize what you can't see. The web-vitals library reports the three metrics from real sessions — the same numbers CrUX aggregates.",
      blocks: [
        text(
          "measure-1",
          `The \`web-vitals\` package gives you callbacks for each metric:

\`\`\`
import { onLCP, onINP, onCLS } from "web-vitals";
onLCP(console.log);
onINP(console.log);
onCLS(console.log);
\`\`\`

Send them to analytics or your RUM tool. Each reports once per page load (or on visibility change for the final value). For attribution — *why* LCP was slow — the library also exposes \`onLCP.attribution\` with element and phase details.

In DevTools: Performance panel records the page load with filmstrip frames; Lighthouse audits give lab scores and specific recommendations.`,
        ),
        code(
          "measure-code",
          "js",
          true,
          `// Simulating what web-vitals reports look like
const vitals = [
  { name: "LCP", value: 2100, rating: "good" },
  { name: "INP", value: 180, rating: "good" },
  { name: "CLS", value: 0.12, rating: "needs-improvement" },
];
for (const v of vitals) {
  console.log(v.name + ": " + v.value + " — " + v.rating);
}
console.log("All good?", vitals.every(v => v.rating === "good"));`,
          ["LCP: 2100 — good", "INP: 180 — good", "CLS: 0.12 — needs-improvement", "All good? false"],
          "One failing metric fails the page — CLS needs work even though LCP/INP pass",
        ),
        question(
          "measure-q",
          "field-vs-lab",
          "Where do you see your actual field Core Web Vitals?",
          {
            psi: "PageSpeed Insights / CrUX report for your origin",
            lighthouse: "Lighthouse tab in DevTools",
            guess: "Guess from analytics bounce rate",
          },
          "psi",
          "CrUX aggregates real-user data — PageSpeed Insights and Search Console show it per origin. Lighthouse is lab-only.",
        ),
      ],
    },
  ],

  whenToUse: {
    use: [
      "Setting performance budgets or investigating slow pages",
      "Reading CrUX/PageSpeed Insights reports",
      "Prioritizing performance work by user impact",
    ],
    avoid: [
      "Micro-optimizing lab scores without field data",
      "Framework-specific rendering performance (React has its own patterns)",
    ],
  },

  explain: {
    prompt: "Explain the difference between LCP, INP, and CLS, and why field data matters more than Lighthouse scores.",
    modelAnswer:
      "LCP measures when the main content paints (loading), INP measures interaction responsiveness across the visit (replacing FID), and CLS measures unexpected layout shifts (stability). Lighthouse is a lab simulation on one device; CrUX field data from real users is what Google ranks on — a page can score 95 in the lab and still fail in the field.",
  },

  reviewQuestions: [
    reviewQuestion(
      "rq-lcp",
      "three-metrics",
      "LCP measures…",
      {
        paint: "When the largest visible element renders",
        load: "When window.onload fires",
        first: "When the first byte arrives",
      },
      "paint",
      "LCP is about the main content painting, not the load event or first byte.",
    ),
    reviewQuestion(
      "rq-inp",
      "three-metrics",
      "INP replaced which metric?",
      {
        fid: "FID — First Input Delay",
        ttfb: "TTFB — Time to First Byte",
        fcp: "FCP — First Contentful Paint",
      },
      "fid",
      "INP (March 2024) replaced FID, measuring worst interaction latency across the visit instead of just the first input.",
    ),
    reviewQuestion(
      "rq-cls",
      "cls-fix",
      "The most common cause of high CLS?",
      {
        dims: "Images/embeds without reserved dimensions",
        slow: "Slow server response",
        js: "Too much JavaScript",
      },
      "dims",
      "Layout shifts come from content arriving without reserved space — missing width/height, late fonts, injected ads.",
    ),
    reviewQuestion(
      "rq-field",
      "field-vs-lab",
      "Why optimize for field data over Lighthouse?",
      {
        real: "Field data is real users on real devices/networks — it's what Google ranks",
        easy: "Field data is easier to collect",
        same: "They're identical measurements",
      },
      "real",
      "Lab simulates one device once; field aggregates p75 of actual sessions — the ranking signal.",
    ),
    reviewQuestion(
      "rq-all",
      "three-metrics",
      "A page with great LCP but terrible INP is…",
      {
        fail: "Still failing — all three metrics must pass",
        pass: "Passing — LCP is the main one",
        partial: "Partially passing — INP doesn't count",
      },
      "fail",
      "Core Web Vitals requires all three at 'good' thresholds — loading, responsiveness, and stability are separate problems.",
    ),
  ],

  summary: [
    "LCP (≤2.5s), INP (≤200ms), CLS (≤0.1) measure loading, responsiveness, stability.",
    "Field data (CrUX, p75 real users) is what Google ranks; Lighthouse is lab debugging.",
    "INP replaced FID — it measures worst interaction latency across the visit.",
    "LCP fixes: preload hero, critical CSS, defer JS, modern images, CDN.",
    "INP fixes: break long tasks, Web Workers, debounce, yield to main thread.",
    "CLS fixes: reserve space with dimensions/aspect-ratio, font-display, avoid late injections.",
    "web-vitals library reports real-user metrics to analytics; all three must pass.",
  ],

  sources: [
    { label: "web.dev — Core Web Vitals", url: "https://web.dev/articles/vitals" },
    { label: "web.dev — LCP", url: "https://web.dev/articles/lcp" },
    { label: "web.dev — INP", url: "https://web.dev/articles/inp" },
    { label: "web.dev — CLS", url: "https://web.dev/articles/cls" },
    { label: "npm — web-vitals package", url: "https://github.com/GoogleChrome/web-vitals" },
    { label: "Chrome — CrUX / PageSpeed Insights", url: "https://developer.chrome.com/docs/crux" },
    { label: "MDN — Largest Contentful Paint", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Largest_contentful_paint" },
  ],
};
