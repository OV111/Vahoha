import { Link } from "react-router-dom";
import LabLink from "@/features/learn/components/LabLink";
import { LEARN_HOME_COPY as COPY } from "@/constants/learn";

const CARD = "relative grid content-between gap-4 rounded-2xl border border-purple-500/40 bg-purple-500/15 p-5 sm:p-6";
const BUTTON =
  "grid min-h-10 place-items-center justify-self-end rounded-xl bg-purple-600 px-6 text-[13px] font-semibold text-white transition-colors group-hover:bg-purple-500";

/** The one thing to do now: the next topic, or the layer page once its topics are done. */
export default function ContinueCard({ view, layer, onStart }) {
  const { row, resuming, base, rows } = view;
  const title = row ? (row.short ?? row.title) : rows.length > 0 ? COPY.layerReadTitle : layer.title;
  const body = row ? (row.mystery ?? row.description) : rows.length > 0 ? COPY.layerReadBody : COPY.noTopicsBody;

  return (
    <section aria-labelledby="continue-title" className={`${CARD} group`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-1">
        <p className="self-center text-[13px] text-purple-200">{layer.title}</p>
        {row && (
          <span className="flex items-center gap-3 text-xs tabular-nums text-neutral-300">
            <span>{row.written ? `${row.minutes} min` : "Soon"}</span>
            <LabLink lesson={row} />
          </span>
        )}
        <h2 id="continue-title" className="col-span-full text-xl leading-snug font-semibold text-balance text-white sm:text-2xl">
          <Link
            to={row ? row.href : base}
            onClick={onStart}
            className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-purple-400"
          >
            {title}
          </Link>
        </h2>
      </div>
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <p className="line-clamp-3 max-w-[60ch] text-sm leading-relaxed text-pretty text-neutral-300">{body}</p>
        <span className={BUTTON}>{row ? (resuming ? COPY.continue : COPY.start) : COPY.seeLayer}</span>
      </div>
    </section>
  );
}
