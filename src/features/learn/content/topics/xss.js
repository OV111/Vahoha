// Same shape as js-fetch.js (learn_topics). A concept topic shared by every
// backend and full-stack track: XSS, escaping, sanitizing and security
// headers. Runnable examples work on strings, never on a real DOM.
export default {
  topicId: "xss",
  title: "XSS and security headers",
  mystery: "A user wrote a profile bio. Everyone who opened their profile afterwards started following them and sharing their posts. Nobody clicked anything. How?",
  minutes: 30,
  lang: "js",
  requires: ["http-basics"],

  shortAnswer:
    "XSS happens when text from users is put into a page as HTML, so a script in it runs in other visitors' browsers with their session. Frameworks like React escape text by default; the holes are innerHTML, dangerouslySetInnerHTML, v-html and user-supplied links. When you need user HTML, sanitize it with an allowlist like DOMPurify. A Content-Security-Policy and headers set by helmet are a second layer that limits what injected code can do.",

  ideas: [
    { id: "what", text: "XSS: user text inserted into a page as HTML runs as script in other visitors' browsers, with their session" },
    { id: "escape", text: "Render user input as text: frameworks escape it by default; innerHTML, dangerouslySetInnerHTML and v-html don't" },
    { id: "sanitize", text: "When user HTML is needed, sanitize it with an allowlist (DOMPurify), and allow only http(s) links" },
    { id: "csp", text: "A Content-Security-Policy tells the browser which scripts may run, a second layer if one injection slips through" },
    { id: "headers", text: "Security headers (helmet) add CSP, HSTS, nosniff and frame-ancestors with one middleware" },
  ],

  misconceptions: [
    {
      id: "react-immune",
      belief: "React apps can't have XSS",
      correction: "React escapes text in JSX. dangerouslySetInnerHTML, href={userUrl} with javascript: links, and HTML built outside React are all still open.",
    },
    {
      id: "validate-input-enough",
      belief: "Stripping <script> tags on input stops XSS",
      correction: "Scripts run from many places: onerror=\"...\" on an img, javascript: links, SVG. Escape on output, or sanitize with a real allowlist library.",
    },
    {
      id: "csp-instead",
      belief: "With a Content-Security-Policy, escaping doesn't matter",
      correction: "CSP is a safety net with gaps (allowed domains, old browsers, policies loosened over time). Escaping is the fix; CSP limits the damage.",
    },
  ],

  sections: [
    {
      id: "what",
      title: "When text becomes code",
      simpler:
        "A notice board lets anyone pin a note. One note says \"Staff: give the bearer the keys\". If staff obey notes instead of just reading them, trouble follows.",
      blocks: [
        {
          id: "what-1",
          type: "text",
          body: `**Cross-site scripting** (XSS): an attacker gets their text into your page, and the browser runs it as code. The script runs **as your site**, in the victim's browser: it can read the page, call your API with the victim's cookies, read \`localStorage\`, and change what the victim sees.

That's the mystery. The profile page rendered the bio as HTML:

\`\`\`js
bioDiv.innerHTML = user.bio;
\`\`\`

The bio contained \`<img src=x onerror="fetch('/api/follow/42',{method:'POST'})">\`. Every visitor's browser tried to load the broken image, ran the \`onerror\` code, and followed the attacker. Some versions also copied themselves into the visitor's own bio, spreading like a worm.

Kinds: **stored** (saved in the database, like the bio), **reflected** (from the URL, like a search term echoed back), **DOM-based** (front-end code moves URL data into the page).`,
        },
        { id: "what-pic", type: "picture", diagram: "xss-flow", alt: "The attacker saves a bio containing script. The server sends it to every visitor, whose browser runs it with their own session." },
        {
          id: "q-what",
          type: "question",
          ideaId: "what",
          kind: "choice",
          prompt: "An injected script runs on your site in a logged-in visitor's browser. What can it do?",
          options: [
            { id: "act", text: "Call your API as that visitor and read what the page shows them" },
            { id: "nothing", text: "Nothing: scripts from users run in a sandbox" },
            { id: "server", text: "Read files on your server" },
          ],
          answerId: "act",
          why: "The browser can't tell the injected script from your own code, so it gets the visitor's powers on your site.",
          difficulty: 1,
        },
        {
          id: "q-kind",
          type: "question",
          ideaId: "what",
          kind: "find-bug",
          prompt: "What's wrong with this search page script?",
          code: `const q = new URLSearchParams(location.search).get("q");
document.getElementById("title").innerHTML = "Results for " + q;`,
          options: [
            { id: "dom", text: "A link with a crafted ?q= puts HTML into the page, so code runs for whoever opens it" },
            { id: "slow", text: "URLSearchParams is slow" },
            { id: "fine", text: "Nothing: the URL comes from the user's own browser" },
          ],
          answerId: "dom",
          why: "An attacker sends the victim the link. Use textContent instead of innerHTML.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "escape",
      title: "Render text as text",
      simpler:
        "Staff read every note out loud, word for word, and never obey one. \"Give the bearer the keys\" is just words on a board.",
      blocks: [
        {
          id: "escape-1",
          type: "text",
          body: `**Escaping** turns characters that mean something in HTML (\`<\`, \`>\`, \`&\`, \`"\`, \`'\`) into harmless codes, so the browser shows them instead of obeying them.

You rarely do it by hand. Frameworks escape by default:

\`\`\`jsx
<p>{user.bio}</p>                  // React: escaped, safe
<p dangerouslySetInnerHTML={{ __html: user.bio }} />   // not escaped
\`\`\`

The holes are the places that **skip** escaping: \`innerHTML\`, \`insertAdjacentHTML\`, \`document.write\`, React's \`dangerouslySetInnerHTML\`, Vue's \`v-html\`, Angular's \`bypassSecurityTrust*\`, and server templates with "raw" output (\`<%- %>\` in EJS, \`{{{ }}}\` in Handlebars). Search for these in code review.

Escape for the right **context**: HTML text, attribute values, URLs and inline JavaScript each have different rules. Frameworks handle text and attributes; links need a separate check.`,
        },
        {
          id: "escape-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "What escaping does to a malicious bio",
          source: `const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const bio = '<img src=x onerror="steal()">';
console.log("as HTML:", "<p>" + bio + "</p>");
console.log("escaped:", "<p>" + escapeHtml(bio) + "</p>");`,
          output: [
            "as HTML: <p><img src=x onerror=\"steal()\"></p>",
            "escaped: <p>&lt;img src=x onerror=&quot;steal()&quot;&gt;</p>",
          ],
        },
        {
          id: "q-react",
          type: "question",
          ideaId: "escape",
          kind: "find-bug",
          prompt: "Which line in this React component is open to XSS?",
          code: `function Comment({ c }) {
  return (
    <div>
      <b>{c.author}</b>
      <div dangerouslySetInnerHTML={{ __html: c.body }} />
    </div>
  );
}`,
          options: [
            { id: "inner", text: "dangerouslySetInnerHTML with the comment body" },
            { id: "author", text: "{c.author}" },
            { id: "none", text: "Neither: React escapes everything", misconceptionId: "react-immune" },
          ],
          answerId: "inner",
          why: "{c.author} is escaped. dangerouslySetInnerHTML inserts raw HTML, scripts included.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "sanitize",
      title: "When you need user HTML",
      simpler:
        "If notes may have bold and underline, a clerk copies each note onto a fresh card, keeping only bold, underline and plain words. Anything else is left off the card.",
      blocks: [
        {
          id: "sanitize-1",
          type: "text",
          body: `Sometimes users should format text: bold, lists, links. Options, safest first:

1. **Markdown** rendered by a library that escapes raw HTML (like \`react-markdown\` without raw HTML enabled).
2. **Sanitize** HTML with an **allowlist** library, like DOMPurify: keep \`<b>\`, \`<i>\`, \`<a href>\`, drop everything else, including every \`on*\` attribute.

Never write your own filter that removes \`<script>\`: \`<img onerror>\`, \`<svg onload>\`, odd casing and encodings all get past it.

**Links are a separate hole.** React escapes attributes, but \`<a href={user.website}>\` with \`javascript:alert(1)\` still runs code when clicked. Allow only \`http:\` and \`https:\` (and \`mailto:\` if needed).`,
        },
        {
          id: "sanitize-code",
          type: "code",
          lang: "js",
          runnable: true,
          caption: "Allow only http and https links",
          source: `function safeHref(input) {
  try {
    const url = new URL(input, "https://app.example");
    return ["http:", "https:"].includes(url.protocol) ? url.href : "#";
  } catch {
    return "#";
  }
}

console.log(safeHref("https://ada.dev"));
console.log(safeHref("javascript:alert(1)"));
console.log(safeHref("JaVaScRiPt:alert(1)"));`,
          output: ["https://ada.dev/", "#", "#"],
        },
        {
          id: "sanitize-case",
          type: "realCase",
          title: "The filter that missed an image",
          situation: "A forum let users post HTML and removed <script> tags with a regular expression before saving.",
          problem: "A post with <img src=x onerror=...> ran code for every reader and posted spam from their accounts.",
          cause: "The filter blocked one tag. Scripts can run from event attributes, links and SVG, none of which it looked for.",
          fix: "Posts are written in Markdown, rendered without raw HTML, and old posts were cleaned with DOMPurify. A Content-Security-Policy now blocks inline scripts.",
        },
        {
          id: "q-sanitize",
          type: "question",
          ideaId: "sanitize",
          kind: "choice",
          prompt: "Users may format their comments with bold and links. What's the safe approach?",
          options: [
            { id: "allowlist", text: "Markdown, or HTML sanitized with an allowlist library like DOMPurify" },
            { id: "strip", text: "Remove <script> tags with a regular expression", misconceptionId: "validate-input-enough" },
            { id: "trust", text: "Allow any HTML from logged-in users" },
          ],
          answerId: "allowlist",
          why: "Allowlists keep only known-safe tags and attributes. Blocklists miss the many other ways to run code.",
          difficulty: 1,
        },
      ],
    },
    {
      id: "csp",
      title: "Content-Security-Policy",
      simpler:
        "Even if a bad note gets through, staff have a rule from head office: only obey instructions on head-office paper. The note on plain paper is ignored.",
      blocks: [
        {
          id: "csp-1",
          type: "text",
          body: `A **Content-Security-Policy** header tells the browser which scripts, styles, images and connections the page may use:

\`\`\`
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'
\`\`\`

With \`script-src 'self'\`, inline scripts and \`onerror="..."\` handlers don't run, and scripts load only from your own origin. An injection that slips past escaping is blocked.

CSP is a **second layer**, not the fix. Policies need \`'unsafe-inline'\` removed to help, allowed third-party domains can host attacker code, and rollouts start with \`Content-Security-Policy-Report-Only\` to find what would break.`,
        },
        {
          id: "q-csp",
          type: "question",
          ideaId: "csp",
          kind: "choice",
          prompt: "Your CSP has script-src 'self'. An attacker injects <img src=x onerror=\"steal()\">. What happens?",
          options: [
            { id: "blocked", text: "The inline onerror handler is blocked, but the escaping bug should still be fixed" },
            { id: "runs", text: "It runs: CSP only blocks <script> tags" },
            { id: "fixed", text: "It's blocked, so the bug doesn't need fixing", misconceptionId: "csp-instead" },
          ],
          answerId: "blocked",
          why: "Without 'unsafe-inline', inline handlers don't run. CSP limits damage; escaping removes the cause.",
          difficulty: 2,
        },
      ],
    },
    {
      id: "headers",
      title: "Security headers in one line",
      simpler:
        "A set of standard signs on the building's doors: \"staff only\", \"no copies\", \"always use the main entrance\". Cheap to put up, and they stop several common tricks.",
      blocks: [
        {
          id: "headers-1",
          type: "text",
          body: `\`helmet\` for Express sets a group of headers with safe defaults:

| Header | Stops |
| --- | --- |
| \`Content-Security-Policy\` | Injected or foreign scripts |
| \`Strict-Transport-Security\` | Downgrades to plain HTTP |
| \`X-Content-Type-Options: nosniff\` | Browsers guessing an upload is a script |
| \`frame-ancestors\` / \`X-Frame-Options\` | Your page loaded in a hidden frame to trick clicks |
| \`Referrer-Policy\` | Full URLs (with tokens) leaking to other sites |

\`\`\`js
app.use(helmet());
\`\`\`

Tune the CSP for your frontend (CDNs, analytics) and test it. If the frontend is served by a host like Vercel, set the same headers there; helmet only covers what Express serves.

Together with HttpOnly cookies (scripts can't read sessions) and escaping (scripts don't get in), headers make one mistake much less costly.`,
        },
        {
          id: "headers-case",
          type: "realCase",
          title: "One CDN outage, one compromised script",
          situation: "A news site loaded a third-party widget script from a small CDN, with no Content-Security-Policy.",
          problem: "The CDN was hacked and the widget file replaced with a script that sent visitors' form inputs to another server, for three days.",
          cause: "The page ran whatever the CDN served, and could send data anywhere.",
          fix: "The site self-hosts the widget, sets a CSP with script-src 'self' and connect-src limited to its own API, and uses Subresource Integrity hashes for the scripts it still loads from CDNs.",
        },
        {
          id: "q-helmet",
          type: "question",
          ideaId: "headers",
          kind: "choice",
          prompt: "What does app.use(helmet()) add to an Express API?",
          options: [
            { id: "headers", text: "Security response headers like CSP, HSTS and nosniff" },
            { id: "auth", text: "Authentication for every route" },
            { id: "escape", text: "Automatic escaping of user input" },
          ],
          answerId: "headers",
          why: "It's a set of headers. Authentication and escaping are still your job.",
          difficulty: 1,
        },
      ],
    },
  ],

  whenToUse: {
    use: [
      "Framework rendering, which escapes text",
      "DOMPurify or Markdown for user formatting; http(s)-only links",
      "helmet and a tested Content-Security-Policy",
    ],
    avoid: [
      "innerHTML, dangerouslySetInnerHTML or v-html with user data",
      "Home-made filters that remove <script>",
      "CSP with 'unsafe-inline' as the only defence",
    ],
  },

  explain: {
    prompt: "Everyone who viewed one user's profile started following them, without clicking anything. Explain XSS and how you'd prevent it.",
    modelAnswer:
      "The bio was inserted into the page as HTML, so code in it, like an img onerror handler, ran in every visitor's browser as our site, with their session, and called the follow API for them. That's stored XSS. The fix is to render user input as text, which frameworks like React do by default, and to treat innerHTML, dangerouslySetInnerHTML, v-html and raw template output as red flags. If users need formatting, use Markdown or sanitize with an allowlist library like DOMPurify, and only allow http and https links. As a second layer, a Content-Security-Policy without unsafe-inline blocks inline scripts, helmet sets it with HSTS and nosniff, and HttpOnly cookies keep sessions out of scripts' reach.",
  },

  reviewQuestions: [
    {
      id: "r-href",
      ideaId: "sanitize",
      kind: "choice",
      prompt: "A React profile renders <a href={user.website}>. What's the risk?",
      options: [
        { id: "js", text: "A javascript: URL runs code when clicked; allow only http and https" },
        { id: "none", text: "None: React escapes attributes", misconceptionId: "react-immune" },
        { id: "seo", text: "Only an SEO problem" },
      ],
      answerId: "js",
      why: "Escaping keeps the attribute well-formed, but a javascript: URL is still a valid, dangerous link.",
      difficulty: 2,
    },
    {
      id: "r-stored",
      ideaId: "what",
      kind: "choice",
      prompt: "A comment saved in the database runs script for each reader. What kind of XSS is that?",
      options: [
        { id: "stored", text: "Stored XSS" },
        { id: "reflected", text: "Reflected XSS" },
        { id: "csrf", text: "CSRF" },
      ],
      answerId: "stored",
      why: "It's saved and served to everyone, which makes it the most damaging kind.",
      difficulty: 1,
    },
    {
      id: "r-escape",
      ideaId: "escape",
      kind: "choice",
      prompt: "Where should escaping happen?",
      options: [
        { id: "output", text: "When the text is put into the page, for that context (HTML, attribute, URL)" },
        { id: "input", text: "Only when saving, by removing tags" },
        { id: "never", text: "Nowhere, if a CSP is set" },
      ],
      answerId: "output",
      why: "The same text may be shown as HTML, in JSON or in an email. Escape for where it's going.",
      difficulty: 2,
    },
  ],

  summary: [
    "XSS: user text runs as script with the visitor's session",
    "Render as text; innerHTML-style APIs skip escaping",
    "Sanitize user HTML with an allowlist; http(s)-only links",
    "CSP blocks inline and foreign scripts as a second layer",
    "helmet adds CSP, HSTS, nosniff and frame protection",
  ],

  sources: [
    { label: "OWASP: Cross Site Scripting Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html" },
    { label: "MDN: Content Security Policy", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP" },
    { label: "DOMPurify", url: "https://github.com/cure53/DOMPurify" },
    { label: "helmet on npm", url: "https://www.npmjs.com/package/helmet" },
  ],
};
