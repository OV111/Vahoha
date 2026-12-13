import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { Bone, BonePanel, SkeletonRegion } from "@/components/feedback/Skeleton";
import useCachedResource from "@/hooks/useCachedResource";
import MentorPanel from "@/features/mentor/components/MentorPanel";
import { FOG_COPY as COPY } from "@/constants/fog";
import { PAGE } from "@/constants/layout";
import { TEXT, MUTED, BORDER, FOCUS } from "@/features/mastery/lib/tone";
import FogSummary from "./components/FogSummary";
import RegionGrid from "./components/RegionGrid";
import TopicPanel from "./components/TopicPanel";
import { fetchFog } from "./fogApi";

const LoadError = ({ error, onRetry }) => (
  <div
    role="alert"
    className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-[13px] text-amber-200"
  >
    <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
    <p className="flex-1">{error.message}</p>
    <button type="button" onClick={onRetry} className={`cursor-pointer rounded font-medium underline ${FOCUS}`}>
      {COPY.retry}
    </button>
  </div>
);

const MapSkeleton = () => (
  <SkeletonRegion label="Loading your fog map" className="grid gap-10">
    <BonePanel className="h-36 rounded-xl" />
    {[0, 1].map((i) => (
      <div key={i} className="grid gap-3">
        <Bone className="h-4 w-40" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((j) => (
            <BonePanel key={j} className="h-20 rounded-lg" />
          ))}
        </div>
      </div>
    ))}
  </SkeletonRegion>
);

const NoPath = () => (
  <section className={`rounded-xl border border-dashed px-6 py-8 ${BORDER}`}>
    <h2 className={`text-base font-semibold ${TEXT}`}>{COPY.noPath.title}</h2>
    <p className={`mt-1 max-w-md text-[13px] ${MUTED}`}>{COPY.noPath.body}</p>
    <Link to="/roadmaps" className={`mt-3 inline-block rounded text-[13px] text-purple-400 hover:underline ${FOCUS}`}>
      {COPY.noPath.cta}
    </Link>
  </section>
);

const findTopic = (regions, regionId, slug) => {
  const region = regions.find((r) => r.id === regionId);
  const topic = region?.topics.find((t) => t.slug === slug);
  return topic ? { topic, region } : null;
};

/**
 * The fog map: every topic of the learner's active track, shown as proven,
 * weak, fading or still in fog. Every state comes from the server
 * (GET /api/fog); this page only lays it out.
 */
const FogPage = () => {
  const { data, loading, error, refetch } = useCachedResource("fog", fetchFog, { staleMs: 60_000 });
  // { regionId, slug }: kept as ids so a refresh shows the fresh topic, not a stale copy.
  const [selectedKey, setSelectedKey] = useState(null);
  const [mentor, setMentor] = useState(null);
  const closeMentor = useCallback(() => setMentor(null), []);

  const regions = useMemo(() => data?.regions ?? [], [data]);
  const selected = selectedKey ? findTopic(regions, selectedKey.regionId, selectedKey.slug) : null;
  const next = data?.nextStep ? findTopic(regions, data.nextStep.regionId, data.nextStep.slug) : null;

  const askMentor = (topic) =>
    setMentor({
      // "progress" until the mentor schema accepts a "fog" surface.
      origin: { surface: "progress" },
      prompt: COPY.panel.mentorPrompt(topic.title, COPY.states[topic.state].label),
      subtitle: topic.title,
    });

  const showMap = data?.goal && regions.length > 0;

  return (
    // `dark` pins the page to dark styles, like /progress: MainLayout is always black.
    <div className={`dark ${PAGE.dashboard} py-16 pt-28`}>
      <header className="mb-8">
        <h1 className={`text-3xl font-semibold tracking-tight ${TEXT}`}>{COPY.title}</h1>
        <p className={`mt-2 max-w-xl text-sm ${MUTED}`}>{COPY.intro}</p>
      </header>

      {loading && <MapSkeleton />}
      {error && <LoadError error={error} onRetry={refetch} />}
      {data && !showMap && <NoPath />}

      {showMap && (
        <>
          <FogSummary
            goal={data.goal}
            week={data.week}
            summary={data.summary}
            nextTopic={next?.topic}
            onOpenNext={() => setSelectedKey(data.nextStep)}
          />

          <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="grid min-w-0 gap-10">
              {regions.map((region) => (
                <RegionGrid
                  key={region.id}
                  region={region}
                  selectedSlug={selected?.region.id === region.id ? selected.topic.slug : null}
                  nextSlug={data.nextStep?.regionId === region.id ? data.nextStep.slug : null}
                  onSelect={(topic) => setSelectedKey({ regionId: region.id, slug: topic.slug })}
                />
              ))}
            </div>

            {/* A bottom sheet on small screens so the panel opens where the thumb is;
                a sticky column beside the map on large ones. */}
            <aside
              aria-label="Topic details"
              className={`${
                selected ? "fixed inset-x-0 bottom-0 z-40 max-h-[75vh] overflow-y-auto p-3" : "hidden"
              } lg:sticky lg:top-28 lg:bottom-auto lg:z-auto lg:block lg:max-h-none lg:overflow-visible lg:p-0`}
            >
              <TopicPanel
                topic={selected?.topic}
                regionTitle={selected?.region.title}
                learnHref={selected ? `/learn/${data.goal.trackId}/${selected.region.id}` : null}
                onClose={() => setSelectedKey(null)}
                onAskMentor={askMentor}
              />
            </aside>
          </div>
        </>
      )}

      <MentorPanel
        open={Boolean(mentor)}
        onClose={closeMentor}
        origin={mentor?.origin}
        initialPrompt={mentor?.prompt}
        subtitle={mentor?.subtitle}
      />
    </div>
  );
};

export default FogPage;
