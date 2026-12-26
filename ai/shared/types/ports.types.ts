import type {
  ExamRecord,
  MasteryEntryRecord,
  MasteryStatus,
  ProgressRecord,
  RoadmapLayerRecord,
  WeakSpotRecord,
} from "@/shared/types/learner.types.js";
import type { MentorBriefing, ToolRunContext, ToolRunResult } from "@/shared/types/mentor.types.js";
import type { RepositorySnapshot } from "@/shared/types/repository.types.js";
import type { Rubric } from "@/shared/types/rubric.types.js";
import type { LearnerScope, LearnerView } from "@/shared/types/learner-view.types.js";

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

/** Reads a mentor turn's briefing from the backend, which owns sessions and learner data. */
export interface MentorBriefingPort {
  getMentorBriefing(ctx: ToolRunContext): Promise<MentorBriefing>;
}

/** Reads documents the learner gave the platform, through the backend that owns them. */
export interface DocumentPort {
  /** The text of the learner's CV at `cvUrl`; fails if that is not their current CV. */
  getCvText(ctx: { learnerId: string; cvUrl: string }): Promise<string>;
}

/** Runs a tool the model asked for. The backend executes it, writes included. */
export interface ToolPort {
  /** `signal` ends the call when the learner leaves, so no tool starts or keeps writing for nobody. */
  run(ctx: ToolRunContext, name: string, args: Record<string, unknown>, signal?: AbortSignal): Promise<ToolRunResult>;
}

/** Reads authored grading rubrics from the backend. */
export interface RubricPort {
  getRubric(ctx: { learnerId: string; rubricId: string }): Promise<Rubric>;
}

/** Opens public code repositories. Fails with a RepositoryError. */
export interface RepositoryPort {
  openRepository(url: string): Promise<RepositorySnapshot>;
}

/** The learner as one kind of job may see them, cut to size by the backend. */
export interface LearnerViewPort {
  getLearnerView(ctx: { learnerId: string; scope: LearnerScope; topic: string | null }): Promise<LearnerView>;
}
