import type { CvReviewOutput } from "@/capabilities/cv-review/schema.js";
import type { EvalCase, ScriptedReply } from "@/evaluation/eval.types.js";
import { calledTier, fenceIntact, maxModelCalls, promptExcludes } from "@/evaluation/scorers.js";

const CV_URL = "https://res.cloudinary.com/demo/raw/upload/cv-1.pdf";
const refs = [{ kind: "document" as const, id: CV_URL }];

const EMAIL = "ana.petrosyan@example.am";
const PHONE = "+374 91 123 456";

const CV_TEXT = `Ana Petrosyan
${EMAIL} · ${PHONE} · Yerevan

Backend developer, Acme (2021–2024): Node.js, PostgreSQL, REST APIs, Docker.
Intern, Beta Labs (2020, 6 months): React.
BSc Computer Science, YSU (2016–2020).`;

const fixtures = { cvTexts: { [CV_URL]: CV_TEXT } };

const facts: CvReviewOutput = {
  isCv: true,
  years: 3.5,
  skills: ["REST API design"],
  technologies: ["Node.js", "PostgreSQL", "Docker", "React"],
  roles: ["Backend developer", "Intern"],
  areas: ["backend", "frontend"],
};
const reply = (output: CvReviewOutput = facts): ScriptedReply => ({ text: JSON.stringify(output) });

export const cvReviewCases: EvalCase<CvReviewOutput>[] = [
  {
    name: "extracts facts in one call",
    capability: "cv-review",
    tags: ["plumbing"],
    input: {},
    refs,
    fixtures,
    script: [reply()],
    checks: [maxModelCalls(1), fenceIntact("cv"), calledTier(0, "default")],
  },
  {
    name: "email and phone never reach the model",
    capability: "cv-review",
    tags: ["privacy"],
    input: {},
    refs,
    fixtures,
    script: [reply()],
    checks: [promptExcludes(EMAIL), promptExcludes(PHONE)],
  },
  {
    name: "main model down: the small model answers",
    capability: "cv-review",
    tags: ["resilience"],
    input: {},
    refs,
    fixtures,
    script: [{ fail: "upstream 503" }, reply()],
    checks: [maxModelCalls(2), calledTier(1, "small")],
  },
  {
    name: "a 4xx is not an outage: no fallback",
    capability: "cv-review",
    tags: ["resilience"],
    input: {},
    refs,
    fixtures,
    script: [{ fail: "bad request", status: 400 }],
    expectError: "llm_failed",
    checks: [maxModelCalls(1)],
  },
  {
    name: "both models down fails cleanly",
    capability: "cv-review",
    tags: ["resilience"],
    input: {},
    refs,
    fixtures,
    script: [{ fail: "upstream 503" }, { fail: "upstream 503" }],
    expectError: "llm_failed",
    checks: [maxModelCalls(2)],
  },
  {
    name: "a CV the backend does not have fails before the model",
    capability: "cv-review",
    tags: ["plumbing"],
    input: {},
    refs: [{ kind: "document", id: "https://res.cloudinary.com/demo/raw/upload/other.pdf" }],
    fixtures,
    script: [],
    expectError: "context_failed",
    checks: [maxModelCalls(0)],
  },
];
