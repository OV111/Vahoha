import { useMemo } from "react";
import useAuthStore from "@/stores/useAuthStore";
import useCachedResource from "@/hooks/useCachedResource";
import { fetchRoadmapProgress } from "@/features/roadmap/roadmapApi";
import { useTrackLayers } from "@/features/roadmap/hooks/useTrackLayers";
import { layerStatus } from "@/features/roadmap/lib/layerPrereqs";
import { tracksWithProgress } from "@/features/learn/lib/lessonStatus";
import { findTrack } from "@/features/learn/lib/tracks";

const trackIdOf = (layerId) => layerId.replace(/-\d+$/, "");

/** Every path the learner works on, in a steady order so switching never moves a tab. */
const myTracks = (progress) => {
  const passedOn = Object.entries(progress?.layerProgress ?? {})
    .filter(([, status]) => status === "done")
    .map(([layerId]) => trackIdOf(layerId));
  const ids = [...(progress?.startedPaths ?? []), ...passedOn, ...tracksWithProgress(), progress?.activePath];
  return [...new Set(ids)].map(findTrack).filter(Boolean);
};

/**
 * The learner's paths, the one shown now, and the layer to work on in it: the
 * first one that is open and not passed. `pickedId` is the path to show; without
 * it, the active one.
 * `status` is "loading" | "ready" | "no-path" | "no-layers" | "path-done" | "error".
 */
export default function useMyLayer(pickedId) {
  const auth = useAuthStore((s) => s.auth);
  const authLoading = useAuthStore((s) => s.isLoading);
  const progress = useCachedResource("roadmap-progress", fetchRoadmapProgress, { enabled: Boolean(auth) });

  const tracks = useMemo(() => myTracks(progress.data), [progress.data]);
  const activeId = progress.data?.activePath ?? null;
  const track = tracks.find((t) => t.id === pickedId) ?? tracks.find((t) => t.id === activeId) ?? tracks[0] ?? null;
  const { layers, loading, error } = useTrackLayers(track?.domain.id, track?.id);

  const layer = useMemo(() => {
    const passed = progress.data?.layerProgress ?? {};
    return layers?.find((l, i) => ["in-progress", "up-next"].includes(layerStatus(l, i, layers, passed))) ?? null;
  }, [layers, progress.data]);

  let status = "ready";
  if (authLoading) status = "loading";
  else if (!auth) status = "no-path";
  else if (progress.loading) status = "loading";
  else if (progress.error && !progress.data) status = "error";
  else if (!track) status = "no-path";
  else if (loading) status = "loading";
  else if (error) status = "error";
  else if (!layers) status = "no-layers"; // the track has no authored layers yet
  else if (!layer) status = "path-done";

  return { status, tracks, activeId, track, layer, layers: layers ?? [], passed: progress.data?.layerProgress ?? {} };
}
