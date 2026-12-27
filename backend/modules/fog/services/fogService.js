import { ObjectId } from "mongodb";
import { getMastery } from "../../../services/mastery/learnerMasteryService.js";
import { getUserProgress } from "../../../services/progress/userProgressService.js";
import { doneLayerIds } from "../../../services/progress/layerProgress.js";
import { getTracks } from "../../../services/roadmapCache.js";
import { buildFogMap } from "../lib/fogMap.js";

const EMPTY = Object.freeze({
  goal: null,
  regions: [],
  summary: { counts: { lit: 0, weak: 0, fading: 0, fog: 0 }, total: 0, foggedPercent: 0 },
  week: { cleared: 0, fading: 0 },
  nextStep: null,
});

/**
 * The learner's fog map for their active track.
 *
 * Pass dates come from exam_attempts, not examHistory: teach-back sessions also
 * write examHistory rows with `passed`, and a passed teach-back is not a passed layer.
 */
export const getFogMap = async (db, userId) => {
  const progress = await getUserProgress(db, userId);
  const trackId = progress?.activePath;
  if (!trackId) return EMPTY;

  const uid = new ObjectId(userId);
  const [layers, tracks, mastery, passes] = await Promise.all([
    db
      .collection("roadmap_layers")
      .find({ trackId }, { projection: { _id: 0, layerId: 1, title: 1, order: 1, topics: 1 } })
      .toArray(),
    getTracks(db, [trackId]),
    getMastery(db, userId),
    db
      .collection("exam_attempts")
      .find(
        { userId: uid, path: trackId, submitted: true, passed: true },
        { projection: { _id: 0, layer: 1, submittedAt: 1 } },
      )
      .toArray(),
  ]);

  const passedAtByLayer = new Map();
  for (const p of passes) {
    const prev = passedAtByLayer.get(p.layer);
    if (p.submittedAt && (!prev || p.submittedAt > prev)) passedAtByLayer.set(p.layer, p.submittedAt);
  }

  return buildFogMap({
    track: tracks.get(trackId) ?? { trackId, title: trackId },
    layers,
    masteryBySlug: new Map(mastery.map((m) => [m.slug, m])),
    doneLayerIds: new Set(doneLayerIds(progress)),
    passedAtByLayer,
    now: new Date(),
  });
};
