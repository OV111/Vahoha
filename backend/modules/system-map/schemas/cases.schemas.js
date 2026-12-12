import { z } from "zod";

const objectId = z.string().regex(/^[a-f0-9]{24}$/, "Invalid id");
const slug = z.string().regex(/^[a-z0-9-]{1,60}$/, "Invalid id");

export const mapParamSchema = z.object({ id: objectId });
export const startBodySchema = z.object({ caseId: slug.optional() });

export const runParamSchema = z.object({ runId: objectId });
export const choiceBodySchema = z.object({ optionId: slug });
