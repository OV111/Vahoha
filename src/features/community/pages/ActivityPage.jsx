import { useState } from "react";
import { Link } from "react-router-dom";
import useCachedResource from "@/hooks/useCachedResource";
import useAuthStore from "@/stores/useAuthStore";
import useNotificationStore from "@/stores/useNotificationStore";
import { ACTIVITY_TABS, findSection } from "@/constants/community";
import { TYPE_META } from "@/constants/notifications";
import EmptyState from "@/features/community/components/EmptyState";
import LoadingCards from "@/features/community/components/LoadingCards";
import PageIntro from "@/features/community/components/PageIntro";
import SignInPrompt from "@/features/community/components/SignInPrompt";
import { fetchMyPosts } from "@/features/community/lib/communityApi";
import { BUTTON, chipClass } from "@/features/community/lib/styles";
import { fetchFavourites } from "@/features/blogs/blogsApi";

const ROW = "flex items-center justify-between gap-4 border-b border-white/5 px-5 py-4 last:border-0";
const LIST = "rounded-2xl border border-white/10 bg-[#0b0b0d]";

const formatDate = (date) => new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });

const StatusBadge = ({ status }) => (
  <span
    className={`rounded-md px-2 py-0.5 text-xs font-medium ${
      status === "draft" ? "bg-white/10 text-[#D4D4DC]" : "bg-emerald-500/15 text-emerald-300"
    }`}
  >
    {status === "draft" ? "Draft" : "Published"}
  </span>
);

const MyPosts = () => {
  const { data: posts, loading, error } = useCachedResource("community:my-posts", fetchMyPosts);

  if (loading) return <LoadingCards count={3} label="Loading your posts" />;
  if (error && !posts) return <EmptyState title="Couldn't load your posts" text="Check your connection and try again." />;
  if (posts.length === 0) {
    return (
      <EmptyState title="No posts yet" text="Write about something you built or got stuck on.">
        <Link to="/my-profile/add-blog" className={`${BUTTON} mt-3`}>
          Write a post
        </Link>
      </EmptyState>
    );
  }

  return (
    <ul className={LIST}>
      {posts.map((post) => (
        <li key={post._id} className={ROW}>
          <div className="min-w-0">
            <Link to={`/posts/blog_${post._id}`} className="block truncate text-sm font-medium text-[#F7F7F8] hover:underline">
              {post.title}
            </Link>
            <p className="mt-1 text-xs text-neutral-500">
              {formatDate(post.updatedAt ?? post.createdAt)} · {post.likes?.length ?? 0} likes · {post.comments?.length ?? 0} comments
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <StatusBadge status={post.status} />
            <Link to={`/my-profile/edit-blog/${post._id}`} className="text-sm text-purple-400 hover:text-purple-300">
              Edit
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
};

const SavedPosts = () => {
  const { data: posts, loading, error } = useCachedResource("community:saved", fetchFavourites);

  if (loading) return <LoadingCards count={3} label="Loading saved posts" />;
  if (error && !posts) return <EmptyState title="Couldn't load saved posts" text="Check your connection and try again." />;
  if (posts.length === 0) return <EmptyState title="Nothing saved yet" text="Tap the bookmark on any post to keep it here." />;

  return (
    <ul className={LIST}>
      {posts.map((post) => (
        <li key={post._id} className={ROW}>
          <Link to={`/posts/blog_${post._id}`} className="min-w-0 truncate text-sm font-medium text-[#F7F7F8] hover:underline">
            {post.title}
          </Link>
          <span className="shrink-0 text-xs text-neutral-500">{post.readTime} min read</span>
        </li>
      ))}
    </ul>
  );
};

const notificationText = (notification) => {
  const meta = TYPE_META[notification.type];
  if (!meta) return notification.message ?? "New notification";

  const label = typeof meta.label === "function" ? meta.label(notification) : meta.label;
  return meta.system ? label : `${notification.senderName ?? "Someone"} ${label}`;
};

const RecentNotifications = () => {
  const notifications = useNotificationStore((state) => state.notifications).slice(0, 8);

  if (notifications.length === 0) return <EmptyState title="You're all caught up" text="Follows and replies show up here." />;

  return (
    <div className="space-y-4">
      <ul className={LIST}>
        {notifications.map((notification) => (
          <li key={notification._id} className={ROW}>
            <span className={`min-w-0 text-sm ${notification.read ? "text-[#A1A0AB]" : "text-[#F7F7F8]"}`}>
              {notificationText(notification)}
            </span>
            <span className="shrink-0 text-xs text-neutral-500">{formatDate(notification.createdAt)}</span>
          </li>
        ))}
      </ul>
      <Link to="/my-profile/notifications" className="inline-block text-sm text-purple-400 hover:text-purple-300">
        See all notifications
      </Link>
    </div>
  );
};

const TAB_CONTENT = {
  posts: MyPosts,
  saved: SavedPosts,
  notifications: RecentNotifications,
};

const ActivityPage = () => {
  const auth = useAuthStore((state) => state.auth);
  const [tab, setTab] = useState(ACTIVITY_TABS[0].id);
  const Content = TAB_CONTENT[tab];

  return (
    <div className="space-y-5">
      <PageIntro section={findSection("activity")} />

      {!auth && <SignInPrompt text="Sign in to see your posts, saved posts and notifications." />}

      {auth && (
        <>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_TABS.map((item) => (
              <button key={item.id} type="button" onClick={() => setTab(item.id)} className={chipClass(tab === item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <Content />
        </>
      )}
    </div>
  );
};

export default ActivityPage;
