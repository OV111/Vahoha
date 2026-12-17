import { useEffect, useState } from "react";
import BlogCard from "@/features/blogs/components/BlogCard";
import { BlogCardSkeletonGrid } from "@/features/blogs/components/BlogCardSkeleton";
import EmptyState from "@/features/community/components/EmptyState";
import { GHOST_BUTTON } from "@/features/community/lib/styles";
import { fetchBlogs } from "@/features/blogs/blogsApi";

const PAGE_SIZE = 12;
const PREVIEW_SIZE = 3;

const PostGrid = ({ space = "", sort = "Newest", preview = false, emptyText = "Nothing has been published yet." }) => {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState("loading");

  const loadMore = () => {
    setStatus("loading");
    setPage((current) => current + 1);
  };

  useEffect(() => {
    const controller = new AbortController();

    fetchBlogs(page, PAGE_SIZE, { space, sort }, { signal: controller.signal })
      .then(({ blogs, pagination }) => {
        setPosts((current) => (page === 1 ? blogs : [...current, ...blogs]));
        setHasMore(pagination.hasNextPage);
        setStatus("ready");
      })
      .catch((error) => {
        if (error.name !== "AbortError") setStatus("error");
      });

    return () => controller.abort();
  }, [space, sort, page]);

  if (status === "error" && posts.length === 0) {
    return <EmptyState title="Couldn't load posts" text="Check your connection and try again." />;
  }

  if (status === "ready" && posts.length === 0) {
    return <EmptyState title="No posts yet" text={emptyText} />;
  }

  const visiblePosts = preview ? posts.slice(0, PREVIEW_SIZE) : posts;

  return (
    <div className="space-y-5">
      {posts.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {visiblePosts.map((post) => (
            <BlogCard key={post._id} card={post} />
          ))}
        </div>
      )}

      {status === "loading" && <BlogCardSkeletonGrid count={preview || posts.length ? 3 : 6} />}

      {status === "ready" && !preview && hasMore && (
        <div className="flex justify-center">
          <button type="button" onClick={loadMore} className={GHOST_BUTTON}>
            Load more
          </button>
        </div>
      )}
    </div>
  );
};

export default PostGrid;
