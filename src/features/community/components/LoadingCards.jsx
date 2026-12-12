import { BonePanel, SkeletonRegion } from "@/components/feedback/Skeleton";

const LoadingCards = ({ count = 6, label = "Loading" }) => (
  <SkeletonRegion label={label} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {Array.from({ length: count }, (_, i) => (
      <BonePanel key={i} className="h-28 rounded-2xl" />
    ))}
  </SkeletonRegion>
);

export default LoadingCards;
