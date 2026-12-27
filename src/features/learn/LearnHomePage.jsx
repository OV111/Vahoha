import { Link, useSearchParams } from "react-router-dom";
import { Bone, BonePanel, SkeletonRegion } from "@/components/feedback/Skeleton";
import useMyLayer from "./hooks/useMyLayer";
import useSettledPath from "./hooks/useSettledPath";
import useLayerView from "./hooks/useLayerView";
import ContinueCard from "./components/home/ContinueCard";
import PathGrid from "./components/home/PathGrid";
import PracticeRow from "./components/home/PracticeRow";
import ProveIt from "./components/layer/ProveIt";
import PathTabs from "./components/home/PathTabs";
import { startRoadmapPath } from "@/features/roadmap/roadmapApi";
import { LEARN_HOME_COPY as COPY, LEARN_PHASES } from "@/constants/learn";

const GRID = "grid grid-cols-[minmax(0,1fr)] gap-10 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-x-4";

function StartCard({ title, body, to, label }) {
  return (
    <section className="grid max-w-3xl gap-4 rounded-2xl border border-purple-500/40 bg-purple-500/15 p-5 sm:p-6">
      <div className="grid gap-2">
        <h2 className="text-xl leading-snug font-semibold text-balance text-white sm:text-2xl">{title}</h2>
        <p className="text-sm leading-relaxed text-neutral-300">{body}</p>
      </div>
      <Link
        to={to}
        className="grid min-h-11 w-fit place-items-center rounded-xl bg-purple-600 px-6 text-[13px] font-semibold text-white transition-colors hover:bg-purple-500"
      >
        {label}
      </Link>
    </section>
  );
}

const HomeSkeleton = () => (
  <SkeletonRegion label="Loading your path">
    <div className={GRID}>
      <div className="grid content-start gap-10">
        <BonePanel className="h-44 rounded-2xl p-6">
          <Bone className="h-6 w-1/2" />
          <Bone soft className="mt-5 h-4 w-3/4" />
        </BonePanel>
        <div className="grid gap-4 md:grid-cols-3">
          {["lab", "challenges", "judgment"].map((id) => (
            <BonePanel key={id} className="h-28 rounded-2xl p-5">
              <Bone className="h-4 w-1/2" />
            </BonePanel>
          ))}
        </div>
      </div>
      <BonePanel className="h-80 rounded-2xl p-5">
        <Bone className="h-4 w-20" />
      </BonePanel>
    </div>
  </SkeletonRegion>
);

/** Shown only before a path is picked: it explains what a lesson is like. */
function HowItWorks() {
  return (
    <section className="mt-10 max-w-3xl">
      <h2 className="text-lg font-semibold text-white">{COPY.howTitle}</h2>
      <p className="mt-1 text-sm text-neutral-400">{COPY.howBody}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {LEARN_PHASES.map((phase) => (
          <div key={phase.title} className="rounded-2xl border border-neutral-800 bg-neutral-950 p-5">
            <h3 className="text-base font-semibold text-white">{phase.title}</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-neutral-400">{phase.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function MyPath({ my }) {
  const { track, layer, layers, passed, activeId } = my;
  // Work moves the focus: the mentor and challenges follow the path the learner starts on.
  const focus = () => {
    if (track.id !== activeId) startRoadmapPath(track.id).catch(() => {});
  };
  const view = useLayerView(track, layer, layers);
  const ready = view.rows.filter((r) => r.written);
  const nowDetail =
    ready.length > 0 ? `${ready.filter((r) => r.state === "done").length} of ${ready.length} topics` : "You are here";

  return (
    <div className={GRID}>
      {/* Both columns end on one line: the shorter side stretches. */}
      <div className="grid grid-rows-[1fr_auto] gap-10 xl:gap-7">
        <ContinueCard view={view} layer={layer} onStart={focus} />
        <PracticeRow view={view} track={track} layer={layer} />
      </div>
      <div className="grid">
        <ProveIt {...view.proof} onStart={focus} />
      </div>
      <div className="xl:col-span-2">
        <PathGrid track={track} layers={layers} passed={passed} now={layer} nowDetail={nowDetail} />
      </div>
    </div>
  );
}

function Content({ my }) {
  if (my.status === "loading") return <HomeSkeleton />;
  if (my.status === "error") return <p role="alert" className="text-sm text-neutral-300">{COPY.loadError}</p>;
  if (my.status === "no-path")
    return (
      <>
        <StartCard title={COPY.noPathTitle} body={COPY.noPathBody} to="/roadmaps" label={COPY.noPathCta} />
        <HowItWorks />
      </>
    );
  if (my.status === "no-layers")
    return <StartCard title={COPY.noLayersTitle} body={COPY.noLayersBody} to="/roadmaps" label={COPY.noPathCta} />;
  if (my.status === "path-done")
    return (
      <div className="grid gap-10">
        <StartCard title={COPY.pathDoneTitle} body={COPY.pathDoneBody} to={`/capstone/${my.track.id}`} label={COPY.pathDoneCta} />
        <PathGrid track={my.track} layers={my.layers} passed={my.passed} now={null} />
      </div>
    );
  return <MyPath my={my} />;
}

/** "What do I do now, and where am I?": the next topic, practice for it, and the whole path. */
export default function LearnHomePage() {
  const [params] = useSearchParams();
  const picked = params.get("path");
  const settled = useSettledPath(picked);
  const my = useMyLayer(settled);
  const switching = picked !== settled;
  // The tab answers the click at once, even while its path is still loading.
  const shownId = my.tracks.find((t) => t.id === picked)?.id ?? my.track?.id;
  return (
    <div className="px-4 pt-8 pb-24 lg:px-6">
      <h1 className="mb-6 text-2xl leading-tight font-semibold tracking-tight text-white sm:text-3xl">{COPY.title}</h1>
      {my.track && <PathTabs tracks={my.tracks} shownId={shownId} passed={my.passed} />}
      <div
        inert={switching}
        aria-busy={switching}
        className={switching ? "opacity-50 transition-opacity delay-150 duration-200" : undefined}
      >
        <Content my={my} />
      </div>
    </div>
  );
}
