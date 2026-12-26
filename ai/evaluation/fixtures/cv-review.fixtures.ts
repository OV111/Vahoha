import type { CvReviewOutput } from "@/capabilities/cv-review/schema.js";
import type { ScriptedReply } from "@/evaluation/types/index.js";

const CV_URL = "https://res.cloudinary.com/demo/raw/upload/cv-1.pdf";
export const refs = [{ kind: "document" as const, id: CV_URL }];

export const EMAIL = "ana.petrosyan@example.am";
export const PHONE = "+374 91 123 456";

const CV_TEXT = `Ana Petrosyan
${EMAIL} · ${PHONE} · Yerevan

Backend developer, Acme (2021–2024): Node.js, PostgreSQL, REST APIs, Docker.
Intern, Beta Labs (2020, 6 months): React.
BSc Computer Science, YSU (2016–2020).`;

export const fixtures = { cvTexts: { [CV_URL]: CV_TEXT } };

const facts: CvReviewOutput = {
  isCv: true,
  years: 3.5,
  skills: ["REST API design"],
  technologies: ["Node.js", "PostgreSQL", "Docker", "React"],
  roles: ["Backend developer", "Intern"],
  areas: ["backend", "frontend"],
};
export const reply = (output: CvReviewOutput = facts): ScriptedReply => ({ text: JSON.stringify(output) });
