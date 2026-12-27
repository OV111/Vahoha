import { Link } from "react-router-dom";
import { Code2, FlaskConical, Scale } from "lucide-react";
import useCachedResource from "@/hooks/useCachedResource";
import { labHref } from "@/features/labs/content/manifest";
import { finishedTasks } from "@/features/labs/lib/labProgress";
import { judgmentCaseFor } from "@/features/labs/preview/workdayPreview";
import { roomOfTrack } from "@/features/labs/rooms";
import { fetchLayerChallenges } from "@/features/learn/learnApi";

function PracticeCard({ Icon, title, body, meta, to }) {
  return (
    <li
      className={`relative grid content-start gap-2 rounded-2xl border border-neutral-800 bg-neutral-950 p-5 transition-colors ${to ? "hover:border-neutral-600" : ""}`}
    >
      <div className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3">
        <Icon size={18} className="text-neutral-400" aria-hidden="true" />
        <h3 className="text-base leading-snug font-semibold text-white">
          {to ? (
            <Link
              to={to}
              className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-purple-400"
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        <span className="text-xs tabular-nums text-neutral-400">{to ? meta : "Coming soon"}</span>
      </div>
      <p className="text-[13px] leading-relaxed text-pretty text-neutral-400">{body}</p>
    </li>
  );
}

const isLabDone = (lab) => finishedTasks(lab.trackId, lab.layerId, lab.slug).size >= lab.tasks.length;

/** Hands-on work that fits the layer the learner is on. */
export default function PracticeRow({ view, track, layer }) {
  const { data } = useCachedResource("layer-challenges", fetchLayerChallenges, { staleMs: 60_000 });
  const { labs, row, challengesHref } = view;
  // The current topic's lab first: practice should follow the theory just read.
  const lab = row?.lab && !isLabDone(row.lab) ? row.lab : (labs.find((l) => !isLabDone(l)) ?? labs[0]);
  const judgment = judgmentCaseFor(layer.id);
  // The server decides its own active layer, so its count is shown only when it is this one.
  const challenges = data?.layerId === layer.id ? data : null;
  const noChallenges = challenges?.total === 0;

  return (
    <section aria-labelledby="practice-title" className="grid gap-4">
      <h2 id="practice-title" className="text-lg font-semibold text-white">Practice</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        <PracticeCard
          Icon={FlaskConical}
          title="Lab"
          body={lab ? lab.lessonTitle : "Fix broken code, write your own, and review what an AI wrote."}
          meta={lab && `${labs.filter(isLabDone).length} of ${labs.length} done`}
          to={lab && labHref(lab)}
        />
        <PracticeCard
          Icon={Code2}
          title="Challenges"
          body="Solve coding challenges picked for this layer."
          meta={challenges && `${challenges.solved} of ${challenges.total} solved`}
          to={noChallenges ? null : challengesHref}
        />
        <PracticeCard
          Icon={Scale}
          title="Judgment"
          body={judgment ? judgment.title : "Make the calls a senior makes, and see what each one costs."}
          meta={judgment && `${judgment.minutes} min`}
          to={judgment && `/labs/${roomOfTrack(track.id)}?track=${track.id}&layer=${layer.id}&practice=judgment`}
        />
      </ul>
    </section>
  );
}
