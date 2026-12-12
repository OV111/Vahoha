import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import useCachedResource from "@/hooks/useCachedResource";
import { findSection } from "@/constants/community";
import EmptyState from "@/features/community/components/EmptyState";
import PageIntro from "@/features/community/components/PageIntro";
import PostGrid from "@/features/community/components/PostGrid";
import { fetchSpace } from "@/features/community/lib/communityApi";
import { GHOST_BUTTON } from "@/features/community/lib/styles";

const SpacePage = () => {
  const { spaceId } = useParams();
  const fetcher = useCallback(() => fetchSpace(spaceId), [spaceId]);
  const { data: space, error } = useCachedResource(`community:space:${spaceId}`, fetcher, { staleMs: 60_000 });

  return (
    <div className="space-y-5">
      <Link to="/community/spaces" className="inline-flex items-center gap-1.5 text-sm text-[#A1A0AB] hover:text-white">
        <ArrowLeft size={14} aria-hidden="true" />
        All spaces
      </Link>

      {error && !space && <EmptyState title="Couldn't open this space" text={error.message} />}

      {space && (
        <>
          <PageIntro
            section={findSection("spaces")}
            title={space.title}
            body={`${space.posts} posts · ${space.learners} learners · ${space.tracks.length} tracks`}
            action={
              <Link to={`/roadmaps?domain=${space.id}`} className={GHOST_BUTTON}>
                See the roadmaps
              </Link>
            }
          />
          <PostGrid key={space.id} space={space.id} emptyText="Tag a post with one of this space's layers and it shows up here." />
        </>
      )}
    </div>
  );
};

export default SpacePage;
