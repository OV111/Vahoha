import { Bone, BoneControl, BoneLines, BonePanel, SkeletonRegion } from "@/components/feedback/Skeleton";

/** Cards shaped like InboxIntroCard, so the list doesn't jump when data lands. */
export default function IntroInboxSkeleton({ rows = 3 }) {
  return (
    <SkeletonRegion label="Loading intro requests" className="mt-6 flex max-w-3xl flex-col gap-4">
      {Array.from({ length: rows }, (_, i) => (
        <BonePanel key={i} className="rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <BoneLines widths={["w-40", "w-56"]} />
            <Bone className="h-5 w-16 rounded-full" />
          </div>
          <BoneLines className="mt-5" widths={["w-3/4", "w-1/2"]} />
          <div className="mt-5 flex gap-3">
            <BoneControl className="h-9 w-24" />
            <BoneControl className="h-9 w-24" />
          </div>
        </BonePanel>
      ))}
    </SkeletonRegion>
  );
}
