import { chooseService, listCasesService, startCaseService } from "../services/caseService.js";
import { dbOf, respond } from "../../../utils/respond.js";

export const listCases = respond((req) => listCasesService(dbOf(req), req.params.id, req.user._id));
export const startCase = respond((req) => startCaseService(dbOf(req), req.params.id, req.user._id, req.body.caseId), { status: 201 });
export const choose = respond((req) => chooseService(dbOf(req), req.params.runId, req.user._id, req.body.optionId));
