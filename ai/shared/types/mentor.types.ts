/** Shapes the backend returns from /api/internal/ai/mentor/*. Must match backend/modules/mentor/services/ai-service/aiBridgeService.js. */

export type ActivitySurface = "chat" | "exam-results" | "roadmap" | "challenge" | "library" | "lesson" | "progress";

/** What page the learner asked from. Validated by the backend's activitySchema. */
export interface MentorActivity {
  surface: ActivitySurface;
  path?: string;
  layer?: string;
  topic?: string;
  challengeSlug?: string;
}

export interface MentorHistoryTurn {
  role: "user" | "assistant";
  content: string;
}

/** Everything the mentor knows before the model's first round, read by the backend's own services. */
export interface MentorBriefing {
  /** summarizeLearnerContext output: rendered by the backend, null when unavailable. */
  learnerSummary: string | null;
  activity: MentorActivity | null;
  /** The backend's decision that this chat coaches a challenge. */
  challengeSlug: string | null;
  challengeAttempt: unknown;
  topicDetail: unknown;
  /** Notes on turns no longer sent word for word. */
  conversationSummary: string | null;
  /** The chat's live messages, oldest first, without the new message. */
  history: MentorHistoryTurn[];
  /** The mentor's replies so far in this chat. */
  priorReplies: number;
}

export interface ToolRunContext {
  learnerId: string;
  turnId: string;
  /** Makes each tool request unique, so two identical calls in one round are not taken for a replay. */
  callId?: string;
}

export interface ToolRunResult {
  /** What the model reads. */
  result: unknown;
  /** The small allow-listed summary the learner's screen may show. */
  display: unknown;
}
