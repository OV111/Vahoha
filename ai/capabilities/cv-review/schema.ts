import { z } from "zod";

// Must match TASK_AREAS minus "other" in shared/teams.js (the backend's CV_AREAS).
export const CV_AREAS = ["frontend", "backend", "ops", "data"] as const;

// The model only extracts; the backend normalizes, caps and decides the level
// (backend/modules/teams/lib/cvEstimate.js). These bounds just keep a bad answer out.
const list = z.array(z.string().max(200)).max(50);

export const cvReviewInputSchema = z.object({}).strict();

export const cvReviewOutputSchema = z
  .object({
    isCv: z.boolean(),
    years: z.number().min(0).max(80),
    skills: list,
    technologies: list,
    roles: list,
    areas: z.array(z.enum(CV_AREAS)).max(CV_AREAS.length * 2),
  })
  .strict();

export type CvReviewInput = z.infer<typeof cvReviewInputSchema>;
export type CvReviewOutput = z.infer<typeof cvReviewOutputSchema>;

/** Sent to Groq as strict structured output. Ported from CV_SCHEMA in the backend's cvEstimate.js. */
export const CV_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["isCv", "years", "skills", "technologies", "roles", "areas"],
  properties: {
    isCv: { type: "boolean", description: "false if the text is not a CV or resume" },
    years: {
      type: "number",
      description: "Years of paid software development work. Internships count half. Education does not count.",
    },
    skills: { type: "array", items: { type: "string" }, description: "Engineering skills, e.g. 'REST API design', 'testing'" },
    technologies: {
      type: "array",
      items: { type: "string" },
      description: "Languages, frameworks, tools, e.g. 'Node.js', 'PostgreSQL'",
    },
    roles: { type: "array", items: { type: "string" }, description: "Job titles held, newest first" },
    areas: { type: "array", items: { type: "string", enum: [...CV_AREAS] } },
  },
};
