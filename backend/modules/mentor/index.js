/**
 * mentor module: the only public entry point. app.js mounts this router at
 * /api/mentor. The learner context and the tool definitions live in services/.
 */
export { default } from "./routes/mentor.routes.js";

// Used by ai-bridge: what the AI service reads for a live mentor turn.
export { getMentorBriefing, runMentorTool } from "./services/ai-service/aiBridgeService.js";
export { getLearnerView } from "./services/learner/learnerViewService.js";
