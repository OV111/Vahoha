import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import useLayerView from "./hooks/useLayerView";
import useLearnLayer from "./hooks/useLearnLayer";
import LearnState from "./components/LearnState";
import LayerContents from "./components/layer/LayerContents";
import LayerPractice from "./components/layer/LayerPractice";
import LayerProgress from "./components/layer/LayerProgress";
import ProveIt from "./components/layer/ProveIt";
import { topicLoader } from "./content/topics";
import { shortIntro } from "./lib/shortIntro";

const whenIdle = (fn) =>
  "requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 1500);

/**
 * Once the page is idle, download what the most likely next click needs: the
 * lesson page's code and the Up next lesson. Both are cached as modules, so
 * the click then opens without a wait. Failures are ignored: it's a head start,
 * not a requirement.
 */
function usePrefetchNext(layer, slug) {
  useEffect(() => {
    if (!slug) return;
    const id = whenIdle(() => {
      import("./TopicPage").catch(() => {});
      topicLoader(layer, slug)?.().catch(() => {});
    });
    return () => ("cancelIdleCallback" in window ? cancelIdleCallback(id) : clearTimeout(id));
  }, [layer, slug]);
}

/**
 * One layer as a path: learn its topics, practice them, then prove it. The
 * one filled button is the step to take now: the next topic, then the test, then
 * the next layer.
 */
export default function LayerLearnPage() {
  const { trackId, layerId } = useParams();
  const { status, track, layer, layers } = useLearnLayer(trackId, layerId);
  const view = useLayerView(track, layer, layers);
  usePrefetchNext(layer, view?.row?.slug);

  if (status !== "ready") return <LearnState status={status} />;

  const { rows, labs, resuming, challengesHref, test, proof } = view;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-10 px-4 pb-24 pt-5 lg:px-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-x-4">
      <header className="grid content-start gap-6">
        <Link to="/learn" className="inline-flex min-h-11 w-fit items-center gap-2 text-[13px] text-neutral-400 hover:text-white">
          <ArrowLeft size={16} aria-hidden="true" /> My learning
        </Link>
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold leading-tight tracking-tight text-balance text-white">{layer.title}</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-pretty text-neutral-300">
            {layer.outcome ? `After this layer you can ${layer.outcome}` : shortIntro(layer.description)}
          </p>
        </div>
        <LayerProgress rows={rows} labs={labs} test={test} />
      </header>

      <div className="grid content-start gap-10 xl:row-start-2">
        <section aria-labelledby="learn-title" className="grid gap-4">
          <h2 id="learn-title" className="text-lg font-semibold text-white">Learn</h2>
          {rows.length === 0 ? (
            <p className="text-sm text-neutral-400">Topics for this layer are still being written.</p>
          ) : (
            <LayerContents lessons={rows} resuming={resuming} />
          )}
        </section>
        <LayerPractice labs={labs} challenge={layer.challenge} challengesHref={challengesHref} />
      </div>

      {/* The offset lines the panel up with the title, below the back link. */}
      <div className="xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:pt-17">
        <div className="xl:sticky xl:top-[calc(var(--navbar-h,56px)+24px)]">
          <ProveIt {...proof} />
        </div>
      </div>
    </div>
  );
}
