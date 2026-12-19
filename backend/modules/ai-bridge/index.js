/**
 * ai-bridge module: the routes only the AI service (ai/) calls, mounted by app.js
 * at /api/internal/ai before express.json() and the IP limiter. Each request is
 * signed (utils/serviceSignature.js) over the exact body bytes and names its
 * learner; the data comes from each module's public exports, so the AI service
 * reads through the same code as the rest of the backend.
 */
export { default } from "./routes/internal.routes.js";
