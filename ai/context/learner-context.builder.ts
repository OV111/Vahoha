import type { LearnerContextPort } from "@/shared/types/index.js";
import {
  DEFAULT_LEARNER_CONTEXT_OPTIONS,
  type LearnerContextOptions,
  type LearnerContextRequest,
  type LearnerContextSnapshot,
} from "@/context/types/learner-context.types.js";

const MAX_EXAMS = 50;
const MAX_MASTERY = 100;
const MAX_WEAK_SPOTS = 100;

function clamp(value: number, fallback: number, max: number): number {
  if (!Number.isInteger(value) || value < 1) return fallback;
  return Math.min(value, max);
}

// One bad source becomes a warning; it must not break the mentor turn.
async function safe<T>(
  label: string,
  call: () => Promise<T>,
  warnings: string[],
): Promise<T | null> {
  try {
    return await call();
  } catch (error) {
    console.error(`learner context: ${label} failed`, error);
    warnings.push(`${label} unavailable`);
    return null;
  }
}

export async function buildLearnerContext(
  ports: LearnerContextPort,
  request: LearnerContextRequest,
  options: Partial<LearnerContextOptions> = {},
): Promise<LearnerContextSnapshot> {
  const learnerId = request.learnerId.trim();
  if (!learnerId) throw new Error("learnerId is required");

  const defaults = DEFAULT_LEARNER_CONTEXT_OPTIONS;
  const settings = { ...defaults, ...options };

  const examLimit = clamp(settings.recentExamLimit, defaults.recentExamLimit, MAX_EXAMS);
  const masteryLimit = clamp(settings.masteryLimit, defaults.masteryLimit, MAX_MASTERY);
  const weakSpotLimit = clamp(settings.weakSpotLimit, defaults.weakSpotLimit, MAX_WEAK_SPOTS);
  const requestedLayerId = request.layerId?.trim() || null;
  const warnings: string[] = [];

  const [progress, mastery, recentExams, weakSpots] = await Promise.all([
    safe("progress", () => ports.getProgress(learnerId), warnings),
    safe("mastery", () => ports.getMastery(learnerId, { limit: masteryLimit }), warnings),
    safe(
      "recent exams",
      () =>
        ports.getRecentExams(learnerId, {
          limit: examLimit,
          ...(requestedLayerId ? { layerId: requestedLayerId } : {}),
        }),
      warnings,
    ),
    safe(
      "weak spots",
      () =>
        ports.getWeakSpots(learnerId, {
          openOnly: settings.openWeakSpotsOnly,
          limit: weakSpotLimit,
        }),
      warnings,
    ),
  ]);

  // The layer needs progress first when no layer was requested.
  const layerId = requestedLayerId ?? progress?.currentLayerId ?? null;
  const pathId = progress?.pathId ?? null;
  const order = progress?.currentLayerOrder ?? null;
  let currentLayer = null;
  if (layerId) {
    currentLayer = await safe("current layer", () => ports.getLayer(layerId), warnings);
  } else if (pathId && order) {
    currentLayer = await safe("current layer", () => ports.getLayerByOrder(pathId, order), warnings);
  }

  return {
    learnerId,
    progress,
    mastery: mastery ?? [],
    recentExams: recentExams ?? [],
    weakSpots: weakSpots ?? [],
    currentLayer,
    warnings,
  };
}
