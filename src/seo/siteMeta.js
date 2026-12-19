// Single source of truth for SEO. The build-time sitemap script and the
// <RouteSeo /> component both read from here, so a page cannot be in one
// and forgotten in the other. Titles stay under 60 characters and
// descriptions under 155, or search results cut them off.

export const SITE_URL = "https://vahoha.com";
export const SITE_NAME = "vahoha";

// One link preview image per page type, rendered from shared/ogCards.js
// by scripts/generateOgImages.js.
export const ogImage = (card) => `${SITE_URL}/og/${card}.png`;
export const DEFAULT_OG_IMAGE = ogImage("home");

export const DEFAULT_META = {
  title: "Vahoha: Developer roadmaps you have to earn",
  description:
    "Code is cheap. Understanding isn't. Roadmaps you unlock with graded and voice exams, and a mentor that finds the gaps you didn't know you had.",
};

// Public, indexable pages. Key = pathname.
export const PUBLIC_PAGES = {
  "/": DEFAULT_META,
  "/roadmaps": {
    title: `Developer Roadmaps | ${SITE_NAME}`,
    description:
      "Browse developer roadmaps and unlock each layer by passing a graded test. Guests can explore every path.",
    image: ogImage("roadmaps"),
  },
  "/labs": {
    title: `Coding Labs: Debug, Build, Review AI Code | ${SITE_NAME}`,
    description:
      "Ten free lab rooms, one per field. Fix broken code, build it yourself, then catch the bug in code an AI wrote. Tests grade every step.",
    image: ogImage("labs"),
  },
  "/labs/foundations": {
    title: `Programming Foundations for Beginners | ${SITE_NAME}`,
    description:
      "Free lessons on how computers work, the command line and Git: the basics every developer needs before choosing a path.",
    image: ogImage("foundations"),
  },
  "/pricing": {
    title: `Pricing: Every Roadmap Is Free | ${SITE_NAME}`,
    description:
      "Every roadmap and exam is free. Pro adds unlimited AI mentor messages, unlimited capstone defenses and a certificate you can show.",
    image: ogImage("pricing"),
  },
  "/about": {
    title: `About | ${SITE_NAME}`,
    description:
      "Why Vahoha exists: junior developers grow faster when every step is proven with a graded exam and a mentor that knows their weak spots.",
  },
  "/contact": {
    title: `Contact | ${SITE_NAME}`,
    description: `Questions, feedback or a cohort to bring to ${SITE_NAME}? Get in touch.`,
  },
  "/privacy": {
    title: `Privacy Policy | ${SITE_NAME}`,
    description: `How ${SITE_NAME} collects, uses and protects your data.`,
  },
  "/terms": {
    title: `Terms of Service | ${SITE_NAME}`,
    description: `The terms that apply when you use ${SITE_NAME}.`,
  },
};

// Lab rooms. Must match the ids and titles in src/features/labs/rooms.js; that
// file imports icons, which the Node SEO build can't load. Foundations is above.
const LAB_ROOMS = {
  "build-software": ["Build Software Labs", "Debug, build and review real code for web, backend, mobile and CS. Pass the tests, then catch the bug an AI left in its code."],
  "data-storage": ["Database Labs", "Model data, write SQL and NoSQL queries and keep databases alive under load, in short hands-on labs graded by tests."],
  "data-ai": ["Data & AI Labs", "Clean data, train models and check the conclusions, in hands-on labs for AI, ML and data science."],
  "infra-cloud": ["Infrastructure & Cloud Labs", "Deploy services, read the signals and fix outages, in hands-on DevOps and cloud labs."],
  security: ["Security Labs", "Find, exploit and defend: offensive, defensive and investigation labs for security engineers."],
  quality: ["Quality & Testing Labs", "Hunt bugs and prove software works, with labs for test automation, SDET and specialized testing."],
  "blockchain-web3": ["Blockchain & Web3 Labs", "Write smart contracts that survive attacks, in hands-on blockchain and Web3 labs."],
  quantum: ["Quantum Computing Labs", "Build quantum circuits and predict their states, in labs for quantum software and hardware."],
  "games-graphics": ["Games & Graphics Labs", "Game loops, mechanics and shaders: hands-on labs for engines, gameplay and graphics."],
};
for (const [id, [title, description]] of Object.entries(LAB_ROOMS)) {
  PUBLIC_PAGES[`/labs/${id}`] = { title: `${title} | ${SITE_NAME}`, description, image: ogImage("labs") };
}

// Foundations lesson pages are public too, but their entries live in
// lessonPages.js and TopicPage renders their tags (see RouteSeo).
// One segment after /labs/foundations/, so the system labs under .../lab/ don't match.
export const isFoundationLessonPath = (pathname) => /^\/labs\/foundations\/(?!lab\/)[^/]+$/.test(pathname);

// Pages that must never be indexed (account, auth, per-user, admin).
// Anything under these prefixes gets <meta name="robots" content="noindex">
// and a Disallow line in robots.txt.
export const PRIVATE_PREFIXES = [
  "/project-map",
  "/map",
  "/my-profile",
  "/users",
  "/get-started",
  "/forgot-password",
  "/reset-password",
  "/oauth-success",
  "/mentor",
  "/billing",
  "/progress",
  "/team",
  "/teams",
  "/capstone",
  "/blogs",
  "/libs",
  "/coding-challenges",
  "/roadmaps/exam",
];

export const isPrivatePath = (pathname) =>
  PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

// JSON-LD per page type. Uses only facts already on the page (name, description).
// The home page's WebSite + Organization graph lives in index.html.
export const jsonLdFor = ({ title, description, path }) => {
  if (path.startsWith("/labs/foundations/")) {
    return {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: title.replace(/ \|.*$/, ""),
      description,
      url: `${SITE_URL}${path}`,
      isAccessibleForFree: true,
      provider: { "@id": `${SITE_URL}/#organization` },
    };
  }
  if (path === "/labs" || path.startsWith("/labs/")) {
    return {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: title.replace(/ \|.*$/, ""),
      description,
      url: `${SITE_URL}${path}`,
      isAccessibleForFree: true,
      publisher: { "@id": `${SITE_URL}/#organization` },
    };
  }
  return null;
};
