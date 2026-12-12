import { useEffect, useState } from "react";
import useCachedResource from "@/hooks/useCachedResource";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import useAuthStore from "@/stores/useAuthStore";
import { INPUT_CLASS } from "@/components/primitives/styles";
import { findSection } from "@/constants/community";
import EmptyState from "@/features/community/components/EmptyState";
import ListingToggle from "@/features/community/components/ListingToggle";
import LoadingCards from "@/features/community/components/LoadingCards";
import MemberCard from "@/features/community/components/MemberCard";
import PageIntro from "@/features/community/components/PageIntro";
import SignInPrompt from "@/features/community/components/SignInPrompt";
import { fetchMyCommunity, fetchPeople } from "@/features/community/lib/communityApi";
import { GHOST_BUTTON, chipClass } from "@/features/community/lib/styles";
import { COMMUNITY_SPACES } from "@shared/communitySpaces";

const MemberList = ({ q, space }) => {
  const [members, setMembers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading");

  const loadMore = () => {
    setStatus("loading");
    setPage((current) => current + 1);
  };

  useEffect(() => {
    let cancelled = false;

    fetchPeople({ q, space, page })
      .then((data) => {
        if (cancelled) return;
        setMembers((current) => (page === 1 ? data.rows : [...current, ...data.rows]));
        setHasMore(data.hasMore);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [q, space, page]);

  if (status === "loading" && members.length === 0) return <LoadingCards label="Loading people" />;
  if (status === "error" && members.length === 0) {
    return <EmptyState title="Couldn't load people" text="Check your connection and try again." />;
  }
  if (status === "ready" && members.length === 0) {
    return <EmptyState title="Nobody here yet" text="Try another search, or list yourself so others can find you." />;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {members.map((member) => (
          <MemberCard key={member.id} member={member} />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={loadMore}
            disabled={status === "loading"}
            className={GHOST_BUTTON}
          >
            Load more
          </button>
        </div>
      )}
    </div>
  );
};

const PeoplePage = () => {
  const auth = useAuthStore((state) => state.auth);
  const [search, setSearch] = useState("");
  const [space, setSpace] = useState("");
  const q = useDebouncedValue(search.trim(), 300);
  const { data: me } = useCachedResource("community:me", fetchMyCommunity, { enabled: Boolean(auth) });

  return (
    <div className="space-y-5">
      <PageIntro section={findSection("people")} />

      {!auth && <SignInPrompt text="Sign in to find developers on your track." />}

      {auth && (
        <>
          {me && <ListingToggle listed={me.listed} />}

          <div className="space-y-3">
            <label className="block">
              <span className="sr-only">Search members</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name or username"
                className={INPUT_CLASS}
              />
            </label>

            <div className="-mx-6 overflow-x-auto px-6 pb-1 sm:mx-0 sm:px-0">
              <div className="flex w-max gap-2">
                <button type="button" onClick={() => setSpace("")} className={chipClass(!space)}>
                  All spaces
                </button>
                {COMMUNITY_SPACES.map(({ id, title }) => (
                  <button key={id} type="button" onClick={() => setSpace(id)} className={chipClass(space === id)}>
                    {title}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <MemberList key={`${q}-${space}`} q={q} space={space} />
        </>
      )}
    </div>
  );
};

export default PeoplePage;
