import { Link } from "react-router-dom";
import { Check, Lock, Trophy } from "lucide-react";
import { layerStatus } from "@/features/roadmap/lib/layerPrereqs";

const LOOK = {
  now: "border-purple-500/40 bg-purple-500/15 hover:bg-purple-500/20",
  open: "border-neutral-700 bg-neutral-950 hover:border-neutral-500",
  passed: "border-neutral-800 bg-neutral-950 hover:border-neutral-600",
  locked: "border-neutral-800/70 hover:border-neutral-600",
};

function Block({ to, number, title, look, status }) {
  return (
    <li className="grid">
      <Link
        to={to}
        className={`grid grid-cols-[20px_minmax(0,1fr)] content-start gap-x-3 gap-y-1 rounded-2xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-400 ${LOOK[look]}`}
      >
        <span className="text-sm leading-snug tabular-nums text-neutral-400">{number}</span>
        <span className={`text-sm leading-snug font-medium ${look === "locked" ? "text-neutral-400" : "text-white"}`}>{title}</span>
        <span className="col-start-2 flex items-center gap-1.5 text-xs tabular-nums text-neutral-400">{status}</span>
      </Link>
    </li>
  );
}

const Passed = () => (
  <span className="flex items-center gap-1.5 text-emerald-300">
    <Check size={13} strokeWidth={2.5} aria-hidden="true" /> Passed
  </span>
);
const Locked = () => (
  <>
    <Lock size={12} aria-hidden="true" /> Locked
  </>
);

/** The whole track as blocks, ending at the capstone. `now` is the layer to work on. */
export default function PathGrid({ track, layers, passed, now, nowDetail }) {
  const passedCount = layers.filter((l) => passed[l.id] === "done").length;
  const pathDone = passedCount === layers.length;

  const block = (layer, i) => {
    if (layer === now) return { look: "now", status: nowDetail };
    const status = layerStatus(layer, i, layers, passed);
    if (status === "done") return { look: "passed", status: <Passed /> };
    return status === "locked" ? { look: "locked", status: <Locked /> } : { look: "open", status: "Open" };
  };

  return (
    <section aria-labelledby="path-title" className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="path-title" className="text-lg font-semibold text-white">{track.title} path</h2>
        <p className="text-[13px] tabular-nums text-neutral-400">
          {passedCount} of {layers.length} layers passed
        </p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {layers.map((layer, i) => (
          <Block key={layer.id} to={`/learn/${track.id}/${layer.id}`} number={layer.order ?? i + 1} title={layer.title} {...block(layer, i)} />
        ))}
        <Block
          to={`/capstone/${track.id}`}
          number={<Trophy size={15} aria-hidden="true" />}
          title="Capstone"
          look={pathDone ? "now" : "locked"}
          status={pathDone ? "Ready to build" : "Opens after the last layer"}
        />
      </ol>
    </section>
  );
}
