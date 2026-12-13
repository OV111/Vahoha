// Module hooks that let Node import frontend files written with the `@/` alias
// (Vite resolves it to src/ in the browser build; Node has no such alias).
// Registered by learnTopicSeeder.js before it imports the topic files.
const SRC = new URL("../../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("@/")) return next(new URL(specifier.slice(2), SRC).href, context);
  return next(specifier, context);
}
