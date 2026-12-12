import { ROADMAP_DOMAINS } from "./categories.js";
import { TRACKS } from "./roadmapPaths.js";

export const COMMUNITY_SPACES = ROADMAP_DOMAINS.filter(({ id }) => TRACKS[id]?.length).map(({ id, title }) => ({
  id,
  title,
  tracks: TRACKS[id].map((track) => ({ id: track.id, title: track.title })),
}));

const spaceByTrack = new Map(COMMUNITY_SPACES.flatMap((space) => space.tracks.map((track) => [track.id, space.id])));
const titleByTrack = new Map(COMMUNITY_SPACES.flatMap((space) => space.tracks.map((track) => [track.id, track.title])));

export const findSpace = (id) => COMMUNITY_SPACES.find((space) => space.id === id) ?? null;

export const trackOfLayer = (layerId) => /^(.+)-\d+$/.exec(layerId)?.[1] ?? null;

export const spaceOfTrack = (trackId) => spaceByTrack.get(trackId) ?? null;

export const trackTitle = (trackId) => titleByTrack.get(trackId) ?? null;
