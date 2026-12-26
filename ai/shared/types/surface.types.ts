/** Where a request comes from. Each surface is served by at most one capability. */
export type RequestSurface =
  | "mentor"
  | "challenge"
  | "exam"
  | "voice"
  | "capstone"
  | "roadmap"
  | "api"
  | "internal";
