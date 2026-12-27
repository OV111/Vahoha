import { createSharedCache } from "../utils/sharedCache.js";

// Cached reads of roadmap_layers and roadmap_tracks, for the places that only
// DISPLAY them (titles, order, tra
// ck names). They are the same for every user and
// change only when the roadmap seeder runs, which clears these caches after it
// writes. A layer or track that does not exist yet is remembered for only a
// minute, so a newly seeded one shows up quickly even if the clear failed.
//
// NOT for access decisions (isPathComplete, assertLayerUnlocked, proposal
// validation): those must read the live data. Cached docs are shared: read only.

const FRESH_MS = 10 * 60 * 1000;
const KEEP_MS = 24 * 60 * 60 * 1000;

const LAYER_CACHE = "roadmap-layers";
const TRACK_CACHE = "roadmap-tracks";

/** Names the roadmap seeder clears. */
export const ROADMAP_CACHES = [LAYER_CACHE, TRACK_CACHE];

const layerCache = createSharedCache({ name: LAYER_CACHE, freshMs: FRESH_MS, keepMs: KEEP_MS, maxEntries: 2000 });
const trackCache = createSharedCache({ name: TRACK_CACHE, freshMs: FRESH_MS, keepMs: KEEP_MS, maxEntries: 500 });

const LAYER_PROJECTION = { _id: 0, layerId: 1, title: 1, trackId: 1, order: 1 };
const TRACK_PROJECTION = { _id: 0, trackId: 1, title: 1, categoryId: 1 };

/**
 * @returns {Promise<Map<string, { layerId: string, title: string, trackId: string, order: number }>>}
 *   only the layers that exist
 */
export const getLayers = (db, layerIds) =>
  layerCache.getMany(
    layerIds,
    (ids) => db.collection("roadmap_layers").find({ layerId: { $in: ids } }, { projection: LAYER_PROJECTION }).toArray(),
    (doc) => doc.layerId,
  );

/** @returns {Promise<Map<string, { trackId: string, title: string, categoryId?: string }>>} */
export const getTracks = (db, trackIds) =>
  trackCache.getMany(
    trackIds,
    (ids) => db.collection("roadmap_tracks").find({ trackId: { $in: ids } }, { projection: TRACK_PROJECTION }).toArray(),
    (doc) => doc.trackId,
  );

/** For tests: forget everything this process cached. */
export const clearRoadmapCache = () => {
  layerCache.clearMemory();
  trackCache.clearMemory();
};
