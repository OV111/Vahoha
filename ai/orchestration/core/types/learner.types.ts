export interface LearnerSnapshot {
  learnerId: string;
  goals?: string[];
  preferences?: Record<string, unknown>;
  mastery?: Record<string, unknown>;
  weaknesses?: string[];
  recentAssessments?: unknown[];
}
