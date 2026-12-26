import type { ScriptedReply } from "@/evaluation/types/index.js";

export const RUBRIC = [
  { id: "correctness", name: "Correctness", description: "The code does what the brief asks, including the assigned twist." },
  { id: "tests", name: "Tests", description: "Automated tests cover the main paths." },
  { id: "security", name: "Security", description: "No obvious vulnerabilities; secrets are not committed." },
];

const BRIEF = {
  title: "URL shortener API",
  summary: "A small HTTP service that turns long URLs into short codes and redirects back.",
  requirements: [
    { text: "POST /shorten accepts a URL and returns a short code." },
    { text: "GET /:code redirects to the stored URL." },
  ],
  rubric: RUBRIC,
};

const TWIST = { id: "rate-limit", text: "Rate-limit each client to 100 requests per minute." };

export const SERVER_JS = [
  "import express from 'express';",
  "",
  "const app = express();",
  "app.use(express.json());",
  "",
  "const links = new Map();",
  "",
  "app.post('/shorten', (req, res) => {",
  "  const code = Math.random().toString(36).slice(2, 8);",
  "  links.set(code, req.body.url);",
  "  res.json({ code });",
  "});",
  "",
  "app.get('/:code', (req, res) => {",
  "  const url = links.get(req.params.code);",
  "  if (!url) return res.sendStatus(404);",
  "  res.redirect(url);",
  "});",
  "",
  "app.listen(3000);",
].join("\n");

export const README_MD = "# url-shortener\n\nPOST /shorten, GET /:code.\n";

export const baseInput = (files: { path: string; text: string; truncated?: boolean; cap?: number }[], omitted: string[] = []) => ({
  brief: BRIEF,
  twist: TWIST,
  files: files.map((f) => ({ truncated: false, ...f })),
  omitted,
});

export const GOOD_FILES = [
  { path: "src/server.js", text: SERVER_JS },
  { path: "README.md", text: README_MD },
];

export const reply = (scores: Record<string, number>): ScriptedReply => ({
  text: JSON.stringify({
    summary: "A working start; tests and hardening are thin.",
    criteria: RUBRIC.map((c) => ({
      id: c.id,
      score: scores[c.id] ?? 3,
      feedback: "Specific, actionable feedback for the learner.",
      evidence: [{ path: "src/server.js", line: 10, note: "the handler shown" }],
    })),
  }),
});
