import type { Db, Filter } from "mongodb";
import {
  getCollections,
  toObjectId,
  type ExamResultDocument,
  type LearnerMasteryDocument,
  type LearnerProgressDocument,
  type RoadmapLayerDocument,
  type RoadmapSource,
  type WeakSpotDocument,
} from "@/infrastructure/mongo/collections.js";
import type {
  ExamRecord,
  LayerProgressStatus,
  MasteryEntryRecord,
  MasteryStatus,
  MissedTopicRecord,
  ProgressRecord,
  RoadmapLayerRecord,
  RoadmapSourceRecord,
  SkillLevel,
  WeakSpotRecord,
} from "@/shared/learner.types.js";
import type { LearnerContextPort } from "@/shared/ports.js";

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

// Must match toTopicSlug in backend/utils/topicKey.js: slugs are the join key
// between exams, weak spots and mastery.
function toSlug(value: string): string {
  return value
    .trim()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function masteryPriority(status: MasteryStatus): number {
  if (status === "shaky") return 0;
  if (status === "developing") return 1;
  if (status === "untested") return 2;
  return 3;
}

function normalizeProgress(learnerId: string, doc: LearnerProgressDocument): ProgressRecord {
  const completedLayerIds: string[] = [];
  if (Array.isArray(doc.completedLayers)) {
    for (const layerId of doc.completedLayers) {
      if (typeof layerId !== "string") continue;
      const trimmed = layerId.trim();
      if (trimmed) completedLayerIds.push(trimmed);
    }
  }

  // The backend stores the position as an ordinal (`currentLayer: 3`); only
  // roadmap_layers can turn (activePath, order) into a layerId.
  let currentLayerId: string | null = null;
  let currentLayerOrder: number | null = null;
  if (typeof doc.currentLayer === "string") currentLayerId = text(doc.currentLayer);
  if (typeof doc.currentLayer === "number" && Number.isInteger(doc.currentLayer) && doc.currentLayer > 0) {
    currentLayerOrder = doc.currentLayer;
  }

  let skillLevel: SkillLevel = "beginner";
  if (
    doc.skillLevel === "some" ||
    doc.skillLevel === "intermediate" ||
    doc.skillLevel === "advanced"
  ) {
    skillLevel = doc.skillLevel;
  }

  const layerProgress: Record<string, LayerProgressStatus> = {};
  if (doc.layerProgress && typeof doc.layerProgress === "object" && !Array.isArray(doc.layerProgress)) {
    for (const [key, status] of Object.entries(doc.layerProgress)) {
      if (status === "locked" || status === "in-progress" || status === "done") {
        layerProgress[key] = status;
      }
    }
  }

  const xpTotal = typeof doc.xpTotal === "number" && Number.isFinite(doc.xpTotal) ? doc.xpTotal : 0;
  const streak = typeof doc.streak === "number" && Number.isFinite(doc.streak) ? doc.streak : 0;

  return {
    learnerId,
    pathId: text(doc.activePath),
    currentLayerId,
    currentLayerOrder,
    completedLayerIds,
    skillLevel,
    setup: doc.setup && typeof doc.setup === "object" ? doc.setup : null,
    xpTotal,
    streak,
    lastActiveAt: doc.lastActiveAt ? doc.lastActiveAt.toISOString() : null,
    lastLearningDay: text(doc.lastLearningDay),
    streakTimeZone: text(doc.streakTimeZone),
    layerProgress,
    updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
  };
}

function normalizeMastery(doc: LearnerMasteryDocument): MasteryEntryRecord {
  const slug = text(doc.slug) ?? "";

  let status: MasteryStatus = "untested";
  if (
    doc.status === "untested" ||
    doc.status === "shaky" ||
    doc.status === "developing" ||
    doc.status === "solid"
  ) {
    status = doc.status;
  }

  const misconceptions: string[] = [];
  if (Array.isArray(doc.misconceptions)) {
    for (const misconception of doc.misconceptions) {
      if (typeof misconception !== "string") continue;
      const trimmed = misconception.trim();
      if (trimmed) misconceptions.push(trimmed);
    }
  }

  const failCount = typeof doc.failCount === "number" && Number.isFinite(doc.failCount) ? doc.failCount : 0;

  let examScore: number | null = null;
  if (typeof doc.examScore === "number" && Number.isFinite(doc.examScore)) examScore = doc.examScore;

  let teachBackScore: number | null = null;
  if (typeof doc.teachBackScore === "number" && Number.isFinite(doc.teachBackScore)) {
    teachBackScore = doc.teachBackScore;
  }

  return {
    slug,
    title: text(doc.title) ?? slug,
    pathId: text(doc.path),
    layerId: text(doc.layer),
    status,
    failCount,
    examScore,
    teachBackScore,
    misconceptions,
    lastEvidenceAt: doc.lastEvidenceAt ? doc.lastEvidenceAt.toISOString() : null,
    updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
  };
}

// Slugs are derived from each title rather than paired with missedTopicSlugs by
// position: the backend dedupes that array, so its positions drift from the titles.
function normalizeMissedTopics(titles: unknown): MissedTopicRecord[] {
  if (!Array.isArray(titles)) return [];

  const seen = new Set<string>();
  const result: MissedTopicRecord[] = [];
  for (const value of titles) {
    const title = text(value);
    if (!title) continue;
    const slug = toSlug(title);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    result.push({ slug, title });
  }
  return result;
}

function normalizeExam(learnerId: string, doc: ExamResultDocument): ExamRecord {
  const score = typeof doc.score === "number" && Number.isFinite(doc.score) ? doc.score : 0;

  let totalQuestions: number | null = null;
  if (typeof doc.totalQuestions === "number" && Number.isFinite(doc.totalQuestions)) {
    totalQuestions = doc.totalQuestions;
  }

  let correctAnswers: number | null = null;
  if (typeof doc.correctAnswers === "number" && Number.isFinite(doc.correctAnswers)) {
    correctAnswers = doc.correctAnswers;
  }

  let timeTakenSecs: number | null = null;
  if (typeof doc.timeTakenSecs === "number" && Number.isFinite(doc.timeTakenSecs)) {
    timeTakenSecs = doc.timeTakenSecs;
  }

  return {
    examId: doc._id.toString(),
    learnerId,
    pathId: text(doc.path),
    layerId: text(doc.layer),
    score,
    passed: Boolean(doc.passed),
    totalQuestions,
    correctAnswers,
    missedTopics: normalizeMissedTopics(doc.missedTopics),
    timeTakenSecs,
    takenAt: doc.takenAt ? doc.takenAt.toISOString() : new Date(0).toISOString(),
  };
}

function normalizeWeakSpot(learnerId: string, doc: WeakSpotDocument): WeakSpotRecord {
  const topic = text(doc.topic) ?? "";
  const failCount = typeof doc.failCount === "number" && Number.isFinite(doc.failCount) ? doc.failCount : 0;

  return {
    weakSpotId: doc._id.toString(),
    learnerId,
    topic,
    slug: text(doc.slug) ?? toSlug(topic),
    pathId: text(doc.path),
    layerId: text(doc.layer),
    source: text(doc.source),
    failCount,
    resolvedAt: doc.resolvedAt ? doc.resolvedAt.toISOString() : null,
    createdAt: doc.createdAt ? doc.createdAt.toISOString() : null,
    updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
  };
}

function normalizeRoadmapSource(source: RoadmapSource): RoadmapSourceRecord {
  return {
    title: text(source.label) ?? text(source.title) ?? text(source.platform) ?? "Resource",
    url: text(source.url),
    platform: text(source.platform),
    type: text(source.type),
  };
}

function normalizeRoadmapLayer(doc: RoadmapLayerDocument): RoadmapLayerRecord {
  const requires: string[] = [];
  if (Array.isArray(doc.requires)) {
    for (const layerId of doc.requires) {
      if (typeof layerId !== "string") continue;
      const trimmed = layerId.trim();
      if (trimmed) requires.push(trimmed);
    }
  }

  const techs: string[] = [];
  if (Array.isArray(doc.techs)) {
    for (const tech of doc.techs) {
      if (typeof tech !== "string") continue;
      const trimmed = tech.trim();
      if (trimmed) techs.push(trimmed);
    }
  }

  const topics: string[] = [];
  if (Array.isArray(doc.topics)) {
    for (const topic of doc.topics) {
      if (typeof topic !== "string") continue;
      const trimmed = topic.trim();
      if (trimmed) topics.push(trimmed);
    }
  }

  const resources: RoadmapSourceRecord[] = [];
  if (Array.isArray(doc.resources)) {
    for (const source of doc.resources) resources.push(normalizeRoadmapSource(source));
  }

  const order = typeof doc.order === "number" && Number.isFinite(doc.order) ? doc.order : 0;

  return {
    layerId: doc.layerId,
    pathId: doc.trackId,
    pathTitle: null,
    categoryId: text(doc.categoryId),
    order,
    requires,
    required: typeof doc.required === "boolean" ? doc.required : true,
    stage: text(doc.stage),
    title: text(doc.title) ?? doc.layerId,
    description: text(doc.description) ?? "",
    techs,
    topics,
    resources,
    practicePrompt: text(doc.practicePrompt),
    estimatedTime: text(doc.estimatedTime),
  };
}

export function createLearnerContextRepository(db: Db): LearnerContextPort {
  const collections = getCollections(db);

  return {
    async getProgress(learnerId: string): Promise<ProgressRecord | null> {
      const userId = toObjectId(learnerId);
      const doc = await collections.userProgress.findOne({ userId });
      if (!doc) return null;
      return normalizeProgress(learnerId, doc);
    },

    async getMastery(
      learnerId: string,
      options?: { limit?: number; statuses?: MasteryStatus[] },
    ): Promise<MasteryEntryRecord[]> {
      const userId = toObjectId(learnerId);

      let limit = 20;
      if (typeof options?.limit === "number" && Number.isInteger(options.limit) && options.limit > 0) {
        limit = options.limit;
      }

      const filter: Filter<LearnerMasteryDocument> = { userId };
      if (options?.statuses && options.statuses.length > 0) {
        filter.status = { $in: options.statuses };
      }

      const docs = await collections.learnerMastery.find(filter).toArray();
      const rows: MasteryEntryRecord[] = [];

      for (const doc of docs) {
        if (!text(doc.slug)) continue;
        rows.push(normalizeMastery(doc));
      }

      rows.sort((left, right) => {
        const statusDifference = masteryPriority(left.status) - masteryPriority(right.status);
        if (statusDifference !== 0) return statusDifference;

        const failDifference = right.failCount - left.failCount;
        if (failDifference !== 0) return failDifference;

        return left.title.localeCompare(right.title);
      });

      return rows.slice(0, limit);
    },

    async getRecentExams(
      learnerId: string,
      options?: { limit?: number; layerId?: string },
    ): Promise<ExamRecord[]> {
      const userId = toObjectId(learnerId);

      let limit = 5;
      if (typeof options?.limit === "number" && Number.isInteger(options.limit) && options.limit > 0) {
        limit = options.limit;
      }

      const filter: Filter<ExamResultDocument> = { userId };
      const layerId = text(options?.layerId);
      if (layerId) filter.layer = layerId;

      const docs = await collections.examHistory
        .find(filter)
        .sort({ takenAt: -1 })
        .limit(limit)
        .toArray();

      const rows: ExamRecord[] = [];
      for (const doc of docs) rows.push(normalizeExam(learnerId, doc));
      return rows;
    },

    async getWeakSpots(
      learnerId: string,
      options?: { openOnly?: boolean; limit?: number },
    ): Promise<WeakSpotRecord[]> {
      const userId = toObjectId(learnerId);

      let limit = 20;
      if (typeof options?.limit === "number" && Number.isInteger(options.limit) && options.limit > 0) {
        limit = options.limit;
      }

      const openOnly = options?.openOnly ?? true;
      const filter: Filter<WeakSpotDocument> = { userId };
      if (openOnly) filter.resolvedAt = null;

      const docs = await collections.weakSpots
        .find(filter)
        .sort({ failCount: -1 })
        .limit(limit)
        .toArray();

      const rows: WeakSpotRecord[] = [];
      for (const doc of docs) rows.push(normalizeWeakSpot(learnerId, doc));
      return rows;
    },

    async getLayer(layerId: string): Promise<RoadmapLayerRecord | null> {
      const normalizedLayerId = text(layerId);
      if (!normalizedLayerId) return null;

      const doc = await collections.roadmapLayers.findOne({ layerId: normalizedLayerId });
      if (!doc) return null;
      return normalizeRoadmapLayer(doc);
    },

    async getLayerByOrder(pathId: string, order: number): Promise<RoadmapLayerRecord | null> {
      const trackId = text(pathId);
      if (!trackId || !Number.isInteger(order) || order < 1) return null;

      const doc = await collections.roadmapLayers.findOne({ trackId, order });
      if (!doc) return null;
      return normalizeRoadmapLayer(doc);
    },
  };
}
