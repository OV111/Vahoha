import { useEffect } from "react";
import useAuthStore from "@/stores/useAuthStore";
import useCachedResource from "@/hooks/useCachedResource";
import useViewOnly from "@/features/hiring/useViewOnly";
import { fetchRoadmapProgress, recordStartedPath } from "@/features/roadmap/roadmapApi";

/** Saves a path as started when a lesson opens on it, so it shows on every device. */
export default function useRecordStartedPath(trackId, lessonOpen) {
  const auth = useAuthStore((s) => s.auth);
  const viewOnly = useViewOnly();
  const enabled = Boolean(auth) && !viewOnly && lessonOpen;
  const { data, loading, error } = useCachedResource("roadmap-progress", fetchRoadmapProgress, { enabled });
  const missing = enabled && !loading && !error && !data?.startedPaths?.includes(trackId);

  useEffect(() => {
    // Not saved is fine: this browser still remembers it, and the next lesson tries again.
    if (missing) recordStartedPath(trackId).catch(() => {});
  }, [missing, trackId]);
}
