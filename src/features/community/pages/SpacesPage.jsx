import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import useCachedResource from "@/hooks/useCachedResource";
import { findSection } from "@/constants/community";
import EmptyState from "@/features/community/components/EmptyState";
import LoadingCards from "@/features/community/components/LoadingCards";
import PageIntro from "@/features/community/components/PageIntro";
import { fetchSpaces } from "@/features/community/lib/communityApi";
import { TILE } from "@/features/community/lib/styles";

const SpacesPage = () => {
  const { data: spaces, loading, error } = useCachedResource("community:spaces", fetchSpaces, { staleMs: 60_000 });

  return (
    <div className="space-y-5">
      <PageIntro section={findSection("spaces")} />

      {loading && <LoadingCards label="Loading spaces" />}
      {error && !spaces && <EmptyState title="Couldn't load spaces" text="Check your connection and try again." />}

      {spaces && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {spaces.map((space) => (
            <Link key={space.id} to={`/community/spaces/${space.id}`} className={TILE}>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#F7F7F8]">{space.title}</span>
                <span className="mt-0.5 block text-xs leading-5 text-[#A1A0AB]">
                  {space.posts} posts · {space.learners} learners · {space.trackCount} tracks
                </span>
              </span>
              <ArrowRight
                size={15}
                className="shrink-0 text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:text-purple-400"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default SpacesPage;
