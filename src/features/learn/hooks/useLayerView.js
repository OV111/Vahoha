import { useMemo } from "react";
import useAuthStore from "@/stores/useAuthStore";
import { hasVoiceExam } from "@/features/voice-exam/lib/pilotLayers";
import { useVerifiedLayers } from "@/features/voice-exam/hooks/useVerifiedLayers";
import { LAB_MANIFEST } from "@/features/labs/content/manifest";
import { hasTopic, topicMeta } from "@/features/learn/content/topics";
import { buildLessons } from "@/features/learn/lib/curriculum";
import { useLayerStatuses } from "@/features/learn/lib/lessonStatus";
import { nextLesson } from "@/features/learn/lib/nextLesson";
import useLayerTest from "./useLayerTest";

/**
 * Everything the learn pages show about one layer: its topics with their state
 * and lab, the topic to do now, and what ProveIt needs. Null until the layer loads.
 */
export default function useLayerView(track, layer, layers) {
  const auth = useAuthStore((s) => s.auth);
  const statuses = useLayerStatuses(track?.id, layer?.id);
  const verifiedLayers = useVerifiedLayers(Boolean(auth));
  const test = useLayerTest(layer, layers);
  const lessons = useMemo(() => (layer ? buildLessons(layer) : []), [layer]);

  if (!track || !layer) return null;

  const base = `/learn/${track.id}/${layer.id}`;
  const isWritten = (slug) => hasTopic(layer, slug);
  const next = nextLesson(lessons, statuses, isWritten);
  const labs = LAB_MANIFEST.filter((lab) => lab.trackId === track.id && lab.layerId === layer.id);
  const labBySlug = new Map(labs.map((lab) => [lab.slug, lab]));

  const rows = lessons.map((lesson) => ({
    ...lesson,
    href: `${base}/${lesson.slug}`,
    state: statuses[lesson.slug] === "done" ? "done" : lesson === next ? "next" : "todo",
    written: isWritten(lesson.slug),
    lab: labBySlug.get(lesson.slug),
    ...topicMeta(layer, lesson.slug), // minutes and mystery, when written
  }));
  const row = rows.find((l) => l.state === "next") ?? null;
  const nextLayer = layers[layers.indexOf(layer) + 1];
  // The challenges API filters by layer number, with everything past 3 in one group.
  const challengeLayer = layer.order > 3 ? "4%2B" : layer.order;

  return {
    base,
    rows,
    row,
    resuming: Boolean(row) && statuses[row.slug] === "in_progress",
    labs,
    challengesHref: `/coding-challenges?track=${track.id}&layer=${challengeLayer}`,
    test,
    proof: {
      test,
      testHref: `/roadmaps/exam/${layer.id}?path=${track.domain.id}`,
      voiceHref: hasVoiceExam(layer.id) ? `/voice-exam/${layer.id}?path=${track.domain.id}&track=${track.id}` : null,
      verified: verifiedLayers.has(layer.id),
      topicsDone: !row,
      nextLayerHref: nextLayer ? `/learn/${track.id}/${nextLayer.id}` : null,
    },
  };
}
