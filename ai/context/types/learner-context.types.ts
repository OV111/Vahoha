import type {
  ExamRecord,
  MasteryEntryRecord,
  ProgressRecord,
  RoadmapLayerRecord,
  WeakSpotRecord,
} from "@/shared/learner.types.js";

export interface LearnerContextOptions {
  recentExamLimit: number;
  masteryLimit: number;
  weakSpotLimit: number;
  openWeakSpotsOnly: boolean;
}

export const DEFAULT_LEARNER_CONTEXT_OPTIONS: LearnerContextOptions = {
  recentExamLimit: 5,
  masteryLimit: 20,
  weakSpotLimit: 20,
  openWeakSpotsOnly: true,
};

export interface LearnerContextRequest {
  learnerId: string;
  layerId?: string | null;
}

export interface LearnerContextSnapshot {
  learnerId: string;
  progress: ProgressRecord | null;
  mastery: MasteryEntryRecord[];
  recentExams: ExamRecord[];
  weakSpots: WeakSpotRecord[];
  currentLayer: RoadmapLayerRecord | null;
  warnings: string[];
}

export interface LearnerContextPromptOptions {
  topicLimit: number;
  resourceLimit: number;
}
