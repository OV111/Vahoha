import { Bone, BoneControl, SkeletonRegion } from "@/components/feedback/Skeleton";

// Placeholders shaped like the real pages, so nothing jumps when content arrives.

export function LayerSkeleton() {
  return (
    <SkeletonRegion label="Loading layer">
      <div className="grid gap-8 px-4 pb-24 pt-8 lg:px-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-x-4">
        <div>
          <Bone className="h-4 w-32" />
          <Bone className="mt-8 h-9 w-80 max-w-full" />
          <Bone soft className="mt-5 h-4 w-[36rem] max-w-full" />
          <Bone soft className="mt-2 h-4 w-[28rem] max-w-full" />
        </div>
        <div>
          <Bone className="h-5 w-20" />
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {["w-28", "w-36", "w-24", "w-32"].map((width) => (
              <div key={width} className="rounded-2xl border border-neutral-800 p-5">
                <Bone className={`h-5 ${width}`} />
                <Bone soft className="mt-6 h-4 w-4/5" />
                <Bone soft className="mt-3 h-4 w-3/5" />
              </div>
            ))}
          </div>
        </div>
        <div className="xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:pt-12">
          <div className="rounded-2xl border border-neutral-800 p-5">
            <Bone className="h-5 w-20" />
            <Bone soft className="mt-6 h-4 w-4/5" />
            <BoneControl className="mt-4 h-11 w-full rounded-xl" bar="w-1/3" />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  );
}

/** One topic: the written page or the summary. */
export function ArticleSkeleton() {
  return (
    <SkeletonRegion label="Loading lesson">
      <div className="mx-auto max-w-3xl px-6 pb-24 pt-10 sm:px-10">
        <Bone className="h-4 w-32" />
        <Bone className="mt-8 h-3 w-40" />
        <Bone className="mt-3 h-8 w-4/5" />
        <Bone soft className="mt-8 h-4 w-full" />
        <Bone soft className="mt-2 h-4 w-3/4" />
        <BoneControl className="mt-8 h-14 w-full rounded-xl" bar="w-1/3" />
      </div>
    </SkeletonRegion>
  );
}
