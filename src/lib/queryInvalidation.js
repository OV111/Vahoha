const RULES = [
  [/^\/api\/exams\//, ["mastery", "fog", "journey", "readiness", "roadmap-progress", "profile", "layer-challenges"]],
  [/^\/api\/challenges\//, ["mastery", "fog", "journey", "readiness", "profile", "layer-challenges"]],
  [/^\/api\/capstone\//, ["capstone", "readiness", "profile"]],
  [/^\/api\/teams\//, ["readiness", "profile"]],
  [/^\/api\/voice-exam\//, ["voice-verified", "profile"]],
  [/^\/api\/roadmaps\//, ["roadmap-progress", "fog", "journey", "readiness", "layer-challenges"]],
  [/^\/api\/mentor\/stream/, ["journey"]],
  [/^\/my-profile\/notifications/, ["notifications"]],
  [/^\/my-profile\/(settings|cv)/, ["profile"]],
  [/^\/users\/[^/]+\/follow/, ["profile", "community"]],
  [/^\/api\/community\//, ["community"]],
  [/^\/blogs/, ["community"]],
  [/^\/auth\/(github|google)\//, ["profile"]],
  [/^\/api\/billing\//, ["billing"]],
  [/^\/api\/system-maps\//, ["system-map-cases"]],
];

export function keysForWrite(url) {
  let pathname;
  try {
    pathname = new URL(String(url), "http://localhost").pathname;
  } catch {
    return [];
  }
  return RULES.find(([pattern]) => pattern.test(pathname))?.[1] ?? [];
}

export const createWriteHandler = (cache) => (url) => {
  keysForWrite(url).forEach((key) => cache.invalidate(key));
};
