import type { EvalFixtures, ScriptedReply } from "@/evaluation/types/index.js";

const REPO_URL = "https://github.com/learner/todo-api";
export const refs = [{ kind: "repository" as const, id: REPO_URL }];

export const withRepository = (repository: NonNullable<EvalFixtures["repositories"]>[string]): EvalFixtures => ({
  repositories: { [REPO_URL]: repository },
});

export const TODO_API: Record<string, string> = {
  "package.json": '{ "name": "todo-api", "dependencies": { "express": "5" } }',
  "src/server.js": 'import express from "express";\nconst app = express();\napp.listen(3000); // SERVER_TEXT',
  "src/auth.js": "export const auth = (req, res, next) => next(); // AUTH_TEXT",
};

export const read = (...paths: string[]): ScriptedReply => ({
  toolCalls: paths.map((path) => ({ name: "read_file", args: { path } })),
});

export const questions: ScriptedReply = {
  text: "A small Express API.\n1. In src/auth.js, what happens to a request without a user?",
};
