import { memo } from "react";
import { motion } from "framer-motion"; // eslint-disable-line no-unused-vars
import { Link } from "react-router-dom";
import { Check, Play, Flag } from "lucide-react";
import useRoadmapStore from "@/features/roadmap/hooks/useRoadmapStore";
import useAuthStore from "@/stores/useAuthStore";
import { TREE_SURFACES } from "./tree/treeTokens";

// Central layer card: top of the visual hierarchy. It answers three things only: which
// layer, how far along, what to press. The rest is in the details panel it opens.
// Its badge and button both come from one `view` (nodeProgress.layerView), so they
// can't contradict.
//
// Never fade the whole card with opacity: that drops the title under WCAG AA.
const TONES = {
  // No badge: the fill and edge mark the layer to start now. Its aria-label still says so.
  "up-next": { card: "border-purple-500", surface: TREE_SURFACES.currentLayer },
  "in-progress": { card: "border-purple-500", surface: TREE_SURFACES.currentLayer, badge: "text-purple-300", Icon: Play },
  ready: { card: "border-emerald-500/60", badge: "text-emerald-300", Icon: Flag },
  done: { card: "border-neutral-700", badge: "text-emerald-300", Icon: Check },
  // No badge: most layers are in this state, so a mark on each would say nothing.
  locked: { card: "border-neutral-800" },
};

const BUTTON =
  "flex min-h-10 flex-1 items-center justify-center rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-300";
const PRIMARY = "bg-purple-600 text-white hover:bg-purple-500";
const SECONDARY = "border border-neutral-700 text-neutral-200 hover:border-neutral-500 hover:text-white";

/**
 * @param {{ layer: object, index: number,
 *           view: import("@/features/roadmap/lib/nodeProgress").LayerView,
 *           summary: import("@/features/roadmap/lib/nodeProgress").Summary,
 *           languages?: { name: string, href: string, Icon: Function, color: string }[],
 *           connectorId?: string, connectorRef?: Function }} props
 */
const LayerNode = memo(({ layer, index, view, summary, languages, connectorId, connectorRef }) => {
  const { activeLayer, setActiveLayer, selectedTrack, selectedCategory } = useRoadmapStore();
  const auth = useAuthStore((s) => s.auth);
  const isActive = activeLayer?.id === layer.id;
  const tone = TONES[view.tone] ?? TONES.locked;
  const started = summary.completed > 0 || summary.inProgress > 0;
  // Guests see no test button: the exam needs an account, and the panel already says so.
  const showTest = Boolean(auth) && view.testOpen;
  const testFirst = showTest && view.tone === "ready";
  const layerName = `Layer ${layer.order ?? index + 1}`;

  return (
    <motion.div
      ref={connectorRef}
      id={connectorId}
      // ExamPage's Back link scrolls here (RoadmapTree reads ?layer=).
      data-layer-id={layer.id}
      data-tour={index === 0 ? "first-layer" : undefined}
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, delay: Math.min(index * 0.05, 0.3) }}
      className={`relative w-full rounded-2xl border text-left transition-colors duration-200 ${tone.surface ?? TREE_SURFACES.layer} ${tone.card} ${
        isActive ? "ring-2 ring-violet-500/60" : ""
      }`}
    >
      {/* The details button and the learn link are siblings: a link can't live inside a button. */}
      <button
        type="button"
        onClick={() => setActiveLayer(layer)}
        aria-label={`${layerName}: ${layer.title}. ${view.badge}. ${summary.completed} of ${summary.total} lessons finished. Show details`}
        className="block w-full cursor-pointer rounded-2xl p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
      >
        <span className="flex items-center justify-between text-xs">
          <span className="text-neutral-400">{layerName}</span>
          {tone.Icon && (
            <span className={`flex items-center gap-1.5 font-medium ${tone.badge}`}>
              <tone.Icon size={12} aria-hidden="true" />
              {view.badge[0].toUpperCase() + view.badge.slice(1)}
            </span>
          )}
        </span>

        <span className="mt-2 block text-base leading-snug font-semibold text-neutral-50">{layer.title}</span>

        <span className="mt-1.5 block text-[13px] text-neutral-400">
          {layer.estimatedTime}
          {summary.total > 0 &&
            ` · ${started && view.tone !== "done" ? `${summary.completed} of ${summary.total}` : summary.total} lessons`}
        </span>

        {started && view.tone !== "done" && (
          <span
            role="progressbar"
            aria-label={`${layerName} progress`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={summary.percent}
            className="mt-4 block h-1 overflow-hidden rounded-full bg-neutral-800"
          >
            <span
              className="block h-full rounded-full bg-purple-500 transition-[width] duration-200"
              style={{ width: `${summary.percent}%` }}
            />
          </span>
        )}
      </button>

      {languages && (
        <div className="-mt-2 flex flex-wrap items-center gap-x-3 px-5 pb-3 text-xs text-neutral-400">
          <span aria-hidden="true">Learn</span>
          {languages.map(({ name, href, Icon, color }) => (
            <Link
              key={name}
              to={href}
              data-tree-node
              aria-label={`Learn ${name}`}
              className="flex min-h-8 items-center gap-1.5 rounded font-medium text-neutral-200 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400"
            >
              <Icon size={13} color={color} aria-hidden="true" />
              {name}
            </Link>
          ))}
        </div>
      )}

      {selectedTrack && (
        <div className={`flex gap-2 px-5 pb-5 ${testFirst ? "flex-row-reverse" : ""}`}>
          <Link
            to={`/learn/${selectedTrack.id}/${layer.id}`}
            data-tree-node
            className={`${BUTTON} ${view.primaryCta ? PRIMARY : SECONDARY}`}
          >
            {view.cta}
          </Link>
          {showTest && (
            <Link
              to={`/roadmaps/exam/${layer.id}?path=${selectedCategory?.id ?? "backend"}`}
              data-tree-node
              className={`${BUTTON} ${testFirst ? PRIMARY : SECONDARY}`}
            >
              Take test
            </Link>
          )}
        </div>
      )}
    </motion.div>
  );
});

export default LayerNode;
