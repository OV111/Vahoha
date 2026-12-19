import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LabTile from "./LabTile";
import { PracticePanel, PracticeSwitcher } from "./LayerPractice";
import { PRACTICE_KINDS } from "@/features/labs/preview/workdayPreview";
import { TASK_TYPES } from "@/features/labs/taskTypes";

const CODE_STEPS = ["fix", "write", "review"].map((k) => TASK_TYPES[k]);

const layerNumber = (layerId) => Number(layerId.split("-").pop());

/** The track's layers that have labs, in roadmap order: [{ id, title, labs }]. */
const layersOf = (labs) => {
  const byId = new Map();
  for (const lab of labs) {
    if (!byId.has(lab.layerId)) byId.set(lab.layerId, { id: lab.layerId, title: lab.layerTitle, labs: [] });
    byId.get(lab.layerId).labs.push(lab);
  }
  return [...byId.values()].sort((a, b) => layerNumber(a.id) - layerNumber(b.id));
};

// One track inside a room: a row of layer tabs and only the picked layer's labs,
// so a track with many layers never becomes one long list.
export default function TrackLabs({ track, labs, layerId, backHref, layerHref, accent }) {
  const layers = layersOf(labs);
  const layer = layers.find((l) => l.id === layerId) ?? layers[0] ?? null;
  const [params] = useSearchParams();
  const kind = PRACTICE_KINDS.includes(params.get("practice")) ? params.get("practice") : "code";

  return (
    <div className="mt-6">
      <Link
        to={backHref}
        preventScrollReset
        className="inline-flex min-h-11 items-center gap-2 text-[13px] text-neutral-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-purple-400"
      >
        <ArrowLeft size={14} aria-hidden="true" /> All tracks
      </Link>
      <h2 className="mt-1 text-xl font-semibold text-white">{track.title}</h2>

      {!layer ? (
        <p className="mt-3 text-sm text-neutral-400">No labs for this track yet. Its lessons are on the roadmap.</p>
      ) : (
        <>
          <div role="tablist" aria-label={`${track.title} layers`} className="mt-4 flex flex-wrap gap-2">
            {layers.map((l) => {
              const active = l.id === layer.id;
              return (
                <Link
                  key={l.id}
                  to={layerHref(l.id)}
                  replace
                  preventScrollReset
                  role="tab"
                  aria-selected={active}
                  className={`flex min-h-9 shrink-0 items-center gap-2 rounded-lg border px-3 text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${
                    active ? `${accent.border} ${accent.bg} text-white` : "border-neutral-800 text-neutral-300 hover:border-neutral-600"
                  }`}
                >
                  <span className={`tabular-nums ${active ? accent.text : "text-neutral-500"}`}>{layerNumber(l.id)}</span>
                  <span>{l.title}</span>
                  <span className="rounded-full border border-neutral-700 px-1.5 text-[11px] tabular-nums text-neutral-400">{l.labs.length}</span>
                </Link>
              );
            })}
          </div>

          <PracticeSwitcher labs={layer.labs} layerId={layer.id} active={kind} hrefOf={(k) => `${layerHref(layer.id)}&practice=${k}`} />

          {kind === "code" ? (
            <>
              {/* The step names, once for the whole grid: the tiles only show colors. */}
              <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-400" aria-label="Steps in every lab">
                {CODE_STEPS.map((t) => (
                  <li key={t.short} className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className={`h-1 w-4 -skew-x-[30deg] ${t.dot}`} />
                    {t.short}
                  </li>
                ))}
              </ul>

              <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3" role="tabpanel" aria-label={layer.title}>
                {layer.labs.map((lab, i) => (
                  <li key={lab.slug}>
                    <LabTile lab={lab} number={`${layerNumber(layer.id)}.${i + 1}`} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div role="tabpanel" aria-label={layer.title}>
              <PracticePanel kind={kind} trackId={track.id} layerId={layer.id} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
