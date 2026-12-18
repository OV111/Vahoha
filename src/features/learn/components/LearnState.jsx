import { Link } from "react-router-dom";
import { ArrowLeft, RotateCcw, WifiOff } from "lucide-react";
import NotFound from "@/components/screens/NotFound";
import { SURFACE } from "@/components/primitives/styles";
import { ArticleSkeleton, LayerSkeleton } from "./LearnSkeletons";

const SKELETONS = { layer: LayerSkeleton, article: ArticleSkeleton };

function LoadError({ what, onRetry, back }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-6 py-20">
      <div role="alert" className={`${SURFACE} flex w-full max-w-md flex-col items-center gap-4 p-8 text-center`}>
        <span className="grid size-12 place-items-center rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300">
          <WifiOff size={22} aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-lg font-semibold text-white">This {what} didn&apos;t load</h1>
          <p className="text-sm leading-relaxed text-neutral-400">
            Usually a brief connection problem. Your progress is saved. Try again in a moment.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-purple-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-purple-500"
            >
              <RotateCcw size={14} aria-hidden="true" />
              Try again
            </button>
          )}
          {back && (
            <Link
              to={back.to}
              className="flex min-h-10 items-center gap-1.5 rounded-lg border border-white/15 px-4 text-sm text-neutral-300 transition-colors hover:border-white/30 hover:text-white"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              {back.label}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// One place for the non-happy states so the learn pages behave the same.
// `variant` picks the loading placeholder that matches the page being loaded.
export default function LearnState({ status, variant = "layer", what = "track", onRetry, back }) {
  if (status === "loading") {
    const Skeleton = SKELETONS[variant];
    return <Skeleton />;
  }
  if (status === "error") return <LoadError what={what} onRetry={onRetry} back={back} />;
  return <NotFound />;
}
