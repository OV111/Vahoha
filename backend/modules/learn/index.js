/**
 * Learn module: the only public entry point. `app.js` mounts this router at /api/learn.
 * Topic content is authored in src/features/learn/content/topics and copied into
 * learn_topics by backend/seeders/learnTopicSeeder.js.
 */
export { default } from "./routes/learn.routes.js";
export { searchTopics } from "./services/topicSearchService.js";
