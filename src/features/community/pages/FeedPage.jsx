import { useState } from "react";
import { Link } from "react-router-dom";
import Dropdown from "@/components/primitives/Dropdown";
import { SORT_OPTIONS } from "@/constants/blogs";
import { findSection } from "@/constants/community";
import PageIntro from "@/features/community/components/PageIntro";
import PostGrid from "@/features/community/components/PostGrid";
import { BUTTON, chipClass } from "@/features/community/lib/styles";
import { COMMUNITY_SPACES } from "@shared/communitySpaces";

const SORTS = SORT_OPTIONS.map((value) => ({ label: value, value }));

const FeedPage = () => {
  const [space, setSpace] = useState("");
  const [sort, setSort] = useState("Newest");

  return (
    <div className="space-y-5">
      <PageIntro
        section={findSection("feed")}
        action={
          <Link to="/my-profile/add-blog" className={BUTTON}>
            Write a post
          </Link>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-6 min-w-0 flex-1 overflow-x-auto px-6 pb-1 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-2">
            <button type="button" onClick={() => setSpace("")} className={chipClass(!space)}>
              All
            </button>
            {COMMUNITY_SPACES.map(({ id, title }) => (
              <button key={id} type="button" onClick={() => setSpace(id)} className={chipClass(space === id)}>
                {title}
              </button>
            ))}
          </div>
        </div>
        <Dropdown label="Sort" value={sort} options={SORTS} onChange={setSort} align="right" />
      </div>

      <PostGrid key={`${space}-${sort}`} space={space} sort={sort} />
    </div>
  );
};

export default FeedPage;
