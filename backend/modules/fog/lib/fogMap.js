/**
 * Fog map policy: turns mastery rows and layer passes into one state per topic.
 *
 * Pure, so the rules can be read and tested without a database. The fog module
 * owns no score: statuses come from learnerMastery, passes from exam_attempts.
 * See docs/product/FOG.md.
 */

import { FADE_AFTER_DAYS } from "#shared/fog.js";
import { toTopicSlug } from "../../../utils/topicKey.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_DAYS = 7;

export const daysSince = (date, now) => {
  if (!date) return null;
  const ms = now.getTime() - new Date(date).getTime();
  return Number.isNaN(ms) ? null : Math.max(0, Math.floor(ms / DAY_MS));
};

const latest = (a, b) => {
  if (!a) return b ?? null;
  if (!b) return a;
  return new Date(a) > new Date(b) ? a : b;
};

/** "Python — functions, classes" → { title: "Python", detail: "functions, classes" } */
export const splitTopic = (text) => {
  const [head, ...rest] = String(text).split(/\s+[—–]\s+/);
  return { title: head.trim(), detail: rest.join(" — ").trim() || null };
};

const proven = (proofAt, now) => {
  const days = daysSince(proofAt, now);
  return { state: days != null && days > FADE_AFTER_DAYS ? "fading" : "lit", daysSinceProof: days };
};

/**
 * One topic's state. Weak evidence outranks a pass: a layer exam can be passed
 * while one of its topics was missed, and that topic is not proven.
 *
 * @param {{ mastery?: object|null, layerDone?: boolean, passedAt?: Date|null, now: Date }} input
 */
export const deriveFogState = ({ mastery = null, layerDone = false, passedAt = null, now }) => {
  const status = mastery?.status;
  if (status === "shaky" || status === "developing") return { state: "weak", daysSinceProof: null };
  if (status === "solid") return proven(latest(mastery.lastEvidenceAt, passedAt), now);
  if (layerDone) return proven(passedAt, now);
  return { state: "fog", daysSinceProof: null };
};

/** What the learner can be shown as proof. Text is the page's job; this is data only. */
export const evidenceOf = (mastery, layerDone, passedAt) => {
  const out = [];
  if (typeof mastery?.teachBackScore === "number") out.push({ kind: "teachBack", score: mastery.teachBackScore });
  if (typeof mastery?.examScore === "number") out.push({ kind: "examMissed", score: mastery.examScore });
  if (mastery?.failCount) out.push({ kind: "confused", count: mastery.failCount });
  if (layerDone) out.push({ kind: "layerPassed", at: passedAt ?? null });
  return out;
};

const summarize = (regions) => {
  const counts = { lit: 0, weak: 0, fading: 0, fog: 0 };
  for (const region of regions) for (const topic of region.topics) counts[topic.state] += 1;
  const total = counts.lit + counts.weak + counts.fading + counts.fog;
  const foggedPercent = total ? Math.round(((counts.fog + counts.fading) / total) * 100) : 0;
  return { counts, total, foggedPercent };
};

// Only what the stored data can actually answer: proofs in the last 7 days, and
// proofs that crossed the fading line in the last 7 days. "New fog" needs a
// history of past maps and is left out until one exists.
const thisWeek = (regions) => {
  let cleared = 0;
  let fading = 0;
  for (const region of regions) {
    for (const t of region.topics) {
      if (t.daysSinceProof == null) continue;
      if (t.state === "lit" && t.daysSinceProof <= WEEK_DAYS) cleared += 1;
      if (t.state === "fading" && t.daysSinceProof - FADE_AFTER_DAYS <= WEEK_DAYS) fading += 1;
    }
  }
  return { cleared, fading };
};

/**
 * The one next step, so the page never shows fog without a way out: weak first
 * (known gaps hurt most), then the first fog in layer order, then the oldest fade.
 */
const pickNextStep = (regions) => {
  const all = regions.flatMap((r) => r.topics.map((t) => ({ ...t, regionId: r.id })));
  const weak = all.find((t) => t.state === "weak");
  const fog = all.find((t) => t.state === "fog");
  const fading = all
    .filter((t) => t.state === "fading")
    .sort((a, b) => (b.daysSinceProof ?? 0) - (a.daysSinceProof ?? 0))[0];
  const pick = weak ?? fog ?? fading;
  return pick ? { slug: pick.slug, regionId: pick.regionId, state: pick.state } : null;
};

/**
 * @param {{
 *   track: { trackId: string, title: string } | null,
 *   layers: Array<{ layerId: string, title: string, order: number, topics?: string[] }>,
 *   masteryBySlug: Map<string, object>,
 *   doneLayerIds: Set<string>,
 *   passedAtByLayer: Map<string, Date>,
 *   now: Date,
 * }} input
 */
export const buildFogMap = ({ track, layers, masteryBySlug, doneLayerIds, passedAtByLayer, now }) => {
  const regions = [...layers]
    .sort((a, b) => a.order - b.order)
    .map((layer) => {
      const layerDone = doneLayerIds.has(layer.layerId);
      const passedAt = passedAtByLayer.get(layer.layerId) ?? null;
      const seen = new Set();
      const topics = [];

      for (const text of layer.topics ?? []) {
        const slug = toTopicSlug(text);
        if (!slug || seen.has(slug)) continue;
        seen.add(slug);
        const mastery = masteryBySlug.get(slug) ?? null;
        topics.push({
          slug,
          ...splitTopic(text),
          ...deriveFogState({ mastery, layerDone, passedAt, now }),
          evidence: evidenceOf(mastery, layerDone, passedAt),
        });
      }

      return { id: layer.layerId, title: layer.title, order: layer.order, topics };
    })
    .filter((region) => region.topics.length > 0);

  return {
    goal: track ? { trackId: track.trackId, title: track.title } : null,
    regions,
    summary: summarize(regions),
    week: thisWeek(regions),
    nextStep: pickNextStep(regions),
  };
};
