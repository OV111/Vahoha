import type {
  ExamRecord,
  MasteryEntryRecord,
  MasteryStatus,
  ProgressRecord,
  RoadmapLayerRecord,
  WeakSpotRecord,
} from "@/shared/learner.types.js";

export interface ProgressPort {
  getProgress(learnerId: string): Promise<ProgressRecord | null>;
}

export interface MasteryPort {
  /** Highest-priority entries first. Defaults to 20. */
  getMastery(
    learnerId: string,
    options?: { limit?: number; statuses?: MasteryStatus[] },
  ): Promise<MasteryEntryRecord[]>;
}

export interface AssessmentPort {
  /** Newest first. Defaults to 5. */
  getRecentExams(
    learnerId: string,
    options?: { limit?: number; layerId?: string },
  ): Promise<ExamRecord[]>;
}

export interface WeakSpotPort {
  /** Highest fail count first. Defaults to openOnly: true and limit: 20. */
  getWeakSpots(
    learnerId: string,
    options?: { openOnly?: boolean; limit?: number },
  ): Promise<WeakSpotRecord[]>;
}

export interface RoadmapPort {
  getLayer(layerId: string): Promise<RoadmapLayerRecord | null>;
  /** `order` is the 1-based position on the track. */
  getLayerByOrder(pathId: string, order: number): Promise<RoadmapLayerRecord | null>;
}

export interface LearnerContextPort
  extends ProgressPort,
    MasteryPort,
    AssessmentPort,
    WeakSpotPort,
    RoadmapPort {}
