import useAuthStore from "@/stores/useAuthStore";
import useCachedResource from "@/hooks/useCachedResource";
import useViewOnly from "@/features/hiring/useViewOnly";
import { fetchRoadmapProgress } from "@/features/roadmap/roadmapApi";
import { layerStatus } from "@/features/roadmap/lib/layerPrereqs";

/**
 * Where the learner stands with this layer's test:
 * "guest" | "view-only" | "locked" | "open" | "passed".
 * Reads "open" until progress loads. The server decides either way.
 */
export default function useLayerTest(layer, layers) {
  const auth = useAuthStore((s) => s.auth);
  const viewOnly = useViewOnly();
  const { data } = useCachedResource("roadmap-progress", fetchRoadmapProgress, { enabled: Boolean(auth) });

  if (!auth) return "guest";
  if (viewOnly) return "view-only";
  if (!data || !layer) return "open";
  const status = layerStatus(layer, layers.indexOf(layer), layers, data.layerProgress ?? {});
  if (status === "done") return "passed";
  return status === "locked" ? "locked" : "open";
}
