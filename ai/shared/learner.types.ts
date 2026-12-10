/**
 * All date fields in shared AI records are ISO strings.
 * IDs are normalized in repositories before they reach the AI app.
 */

export type SkillLevel = "beginner" | "some" | "intermediate" | "advanced";

export type LayerProgressStatus = "locked" | "in-progress" | "done";

export type MasteryStatus = "untested" | "shaky" | "developing" | "solid";

export interface ProgressRecord {
  learnerId: string;
  pathId: string | null;
  currentLayerId: string | null;
  /** 1-based position on the active path, when the backend stored an ordinal. */
  currentLayerOrder: number | null;
  completedLayerIds: string[];
  skillLevel: SkillLevel;
  setup: Record<string, unknown> | null;
  xpTotal: number;
  streak: number;
  lastActiveAt: string | null;
  lastLearningDay: string | null;
  streakTimeZone: string | null;
  layerProgress: Record<string, LayerProgressStatus>;
  updatedAt: string | null;
}

export interface MissedTopicRecord {
  slug: string;
  title: string;
}

export interface MasteryEntryRecord {
  slug: string;
  title: string;
  pathId: string | null;
  layerId: string | null;
  status: MasteryStatus;
  failCount: number;
  examScore: number | null;
  teachBackScore: number | null;
  misconceptions: string[];
  lastEvidenceAt: string | null;
  updatedAt: string | null;
}

export interface ExamRecord {
  examId: string;
  learnerId: string;
  pathId: string | null;
  layerId: string | null;
  score: number;
  passed: boolean;
  totalQuestions: number | null;
  correctAnswers: number | null;
  missedTopics: MissedTopicRecord[];
  timeTakenSecs: number | null;
  takenAt: string;
}

export interface WeakSpotRecord {
  weakSpotId: string;
  learnerId: string;
  topic: string;
  slug: string;
  pathId: string | null;
  layerId: string | null;
  source: string | null;
  failCount: number;
  resolvedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface RoadmapSourceRecord {
  title: string;
  url: string | null;
  platform: string | null;
  type: string | null;
}

export interface RoadmapLayerRecord {
  layerId: string;
  pathId: string;
  pathTitle: string | null;
  categoryId: string | null;
  order: number;
  requires: string[];
  required: boolean;
  stage: string | null;
  title: string;
  description: string;
  techs: string[];
  topics: string[];
  resources: RoadmapSourceRecord[];
  practicePrompt: string | null;
  estimatedTime: string | null;
}
