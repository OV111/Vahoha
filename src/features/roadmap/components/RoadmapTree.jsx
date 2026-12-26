import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { TreeLoading, TreeEmpty, TreeError } from "./tree/TreeStates";
import { handleTreeArrowKeys } from "@/features/roadmap/lib/treeKeyboard";
import useRoadmapStore from "@/features/roadmap/hooks/useRoadmapStore";
import { useTrackLayers } from "@/features/roadmap/hooks/useTrackLayers";
import { prereqsDone, layerStatus } from "@/features/roadmap/lib/layerPrereqs";
import { trackEta } from "@/features/roadmap/lib/trackEta";
import { languageLinksByLayer } from "@/features/roadmap/lib/languageLinks";
import { useMediaQuery } from "@/features/roadmap/hooks/useMediaQuery";
import LayerDetail from "./LayerDetail";
import { ConnectorProvider } from "./tree/ConnectorContext";
import DesktopTreeRow from "./tree/DesktopTreeRow";
import MobileTreeRow from "./tree/MobileTreeRow";
import CapstoneRoadmapNode from "@/features/capstone/components/CapstoneRoadmapNode";
import RoadmapMapNudge from "@/features/system-map/components/RoadmapMapNudge";

// Below this, the 3-column spine (left subtopics | sections | layer |
// sections | right subtopics) has nowhere near enough room — collapse to
// MobileTreeRow's single vertical flow instead. Matches Tailwind's own `xl`
// breakpoint so the same number isn't duplicated in a className vs a raw px.
const DESKTOP_BREAKPOINT = "(min-width: 1280px)";

const RoadmapTree = () => {
  const { selectedTrack, selectedCategory, isPanelOpen, layerProgress } = useRoadmapStore();
  const isDesktop = useMediaQuery(DESKTOP_BREAKPOINT);
  // Fetches only the selected track (~50 KB), not its whole category file.
  const { layers, loading, error } = useTrackLayers(selectedCategory?.id, selectedTrack?.id);

  const isLanguageTrack = selectedCategory?.id === "languages";
  const languageLinks = useMemo(() => (isLanguageTrack ? {} : languageLinksByLayer(layers)), [isLanguageTrack, layers]);

  // ?layer=<id> (set by ExamPage's Back) scrolls that layer into view once the
  // tree is drawn, then drops the param so a later reload starts normally.
  const [searchParams, setSearchParams] = useSearchParams();
  const layerParam = searchParams.get("layer");
  const ready = !loading && Boolean(layers?.length);
  useEffect(() => {
    if (!layerParam || !ready) return;
    const el = document.querySelector(`[data-layer-id="${CSS.escape(layerParam)}"]`);
    el?.scrollIntoView({ block: "center" });
    setSearchParams(
      (params) => {
        params.delete("layer");
        return params;
      },
      { replace: true },
    );
  }, [layerParam, ready, setSearchParams]);

  if (loading) return <TreeLoading />;
  // useTrackLayers has no refetch; a reload re-requests the track file.
  if (error) return <TreeError onRetry={() => window.location.reload()} />;
  if (!layers || layers.length === 0) return <TreeEmpty />;

  const totalLayers = layers.length;
  const doneCount = layers.filter(
    (l) => (layerProgress[l.id] ?? l.status) === "done",
  ).length;
  const eta = trackEta(layers);

  return (
    // reducedMotion="user": every framer animation below goes instant when the OS asks for less motion.
    <MotionConfig reducedMotion="user">
      <motion.div
        className="mt-20"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        <header className="mb-10 flex flex-col items-center text-center">
          <p className="rm-mono text-[11px] font-medium uppercase tracking-[0.8px] text-neutral-400">Your track</p>
          <h2 className="mt-3 bg-gradient-to-b from-white to-neutral-400 bg-clip-text text-3xl leading-tight font-normal tracking-[0.2px] text-transparent sm:text-4xl">
            {selectedTrack.title}
          </h2>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-balance text-neutral-400">
            {selectedTrack.techs.join(" · ")}
          </p>

          <div className="mt-8 w-full max-w-xs">
            <div className="rm-mono mb-2.5 flex justify-between gap-4 text-xs text-neutral-400">
              <span>
                {doneCount} of {totalLayers} layers passed
              </span>
              {eta && <span>{eta}</span>}
            </div>
            <div
              role="progressbar"
              aria-label={`${selectedTrack.title} progress`}
              aria-valuemin={0}
              aria-valuemax={totalLayers}
              aria-valuenow={doneCount}
              className="h-1 overflow-hidden rounded-full bg-neutral-800"
            >
              <div
                className="h-full rounded-full bg-purple-500 transition-[width] duration-500"
                style={{ width: `${(doneCount / totalLayers) * 100}%` }}
              />
            </div>
          </div>

          {/* No status legend: the map's only mark is the ✓, explained here. */}
          {isDesktop && (
            <p className="mt-8 text-[13px] text-neutral-400">
              Hover a lesson to preview it, click to open it. ✓ means finished.
            </p>
          )}
        </header>

        {isDesktop ? (
          // Tree fills the page width naturally (no max-content / scroll box). It is wider
          // than the page column, so below 1440px its cards shrink to keep a side margin.
          <ConnectorProvider className="w-full pb-10 [--tree-gap:32px] [--tree-layer:280px] [--tree-lesson:226px] [--tree-topic:180px] min-[1440px]:[--tree-gap:56px] min-[1440px]:[--tree-layer:300px] min-[1440px]:[--tree-lesson:260px] min-[1440px]:[--tree-topic:190px]">
            <div className="flex w-full flex-col items-center gap-0" onKeyDown={handleTreeArrowKeys}>
              {layers.map((layer, index) => (
                <DesktopTreeRow
                  key={layer.id}
                  layer={layer}
                  index={index}
                  isDone={(layerProgress[layer.id] ?? layer.status) === "done"}
                  status={layerStatus(layer, index, layers, layerProgress)}
                  isPrevDone={prereqsDone(layer, index, layers, layerProgress)}
                  languages={languageLinks[layer.id]}
                />
              ))}
              <RoadmapMapNudge done={doneCount} total={totalLayers} />
              {/* The track's final step; renders nothing if it has no capstone. */}
              <CapstoneRoadmapNode trackId={selectedTrack.id} />
            </div>
          </ConnectorProvider>
        ) : (
          <div className="flex flex-col gap-5 pb-10" onKeyDown={handleTreeArrowKeys}>
            {layers.map((layer, index) => (
              <MobileTreeRow
                key={layer.id}
                layer={layer}
                index={index}
                isDone={(layerProgress[layer.id] ?? layer.status) === "done"}
                status={layerStatus(layer, index, layers, layerProgress)}
                languages={languageLinks[layer.id]}
              />
            ))}
            <RoadmapMapNudge done={doneCount} total={totalLayers} />
            <CapstoneRoadmapNode trackId={selectedTrack.id} />
          </div>
        )}
      </motion.div>

      <AnimatePresence>{isPanelOpen && <LayerDetail />}</AnimatePresence>
    </MotionConfig>
  );
};

export default RoadmapTree;
