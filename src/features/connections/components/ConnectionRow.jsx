import { Link } from "react-router-dom";
import UserAvatar from "@/components/primitives/UserAvatar";
import { displayName, isMutual, timeAgo } from "@/features/connections/lib/connections";

const CHIP = "rounded-md border px-1.5 py-0.5 text-[11px] font-medium";

/** Follow / Following, where Following turns into Unfollow on hover or focus. */
function FollowButton({ user, name, pending, onToggle }) {
  const following = user.youFollow;
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => onToggle(user)}
      aria-pressed={following}
      aria-label={`${following ? "Unfollow" : "Follow"} ${name}`}
      className={`group min-w-[96px] shrink-0 cursor-pointer rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 disabled:cursor-wait disabled:opacity-60 ${
        following
          ? "border-white/10 text-white/80 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 focus-visible:border-red-500/40"
          : "border-transparent bg-white text-black hover:bg-white/85"
      }`}
    >
      {following ? (
        <>
          <span className="group-hover:hidden group-focus-visible:hidden">
            Following
          </span>
          <span className="hidden group-hover:inline group-focus-visible:inline">
            Unfollow
          </span>
        </>
      ) : (
        "Follow"
      )}
    </button>
  );
}

/**
 * One person in a followers / following list. The avatar and name open their
 * profile; the badge says how they relate to you; the date says since when.
 */
export default function ConnectionRow({ user, kind, pending, onToggle }) {
  const name = displayName(user);
  const profile = `/users/${user.username}`;
  const bio = user.stats?.bio?.trim();
  const since = timeAgo(user.followedAt);

  return (
    <li className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-white/[0.02] sm:px-5">
      {/* The name link below is the accessible one; this just widens the click target. */}
      <Link to={profile} className="shrink-0 rounded-full" tabIndex={-1} aria-hidden="true">
        <UserAvatar src={user.stats?.profileImage} name={name} size="size-12" className="text-lg" />
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Link
            to={profile}
            className="truncate text-[15px] font-semibold text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            {name}
          </Link>
          <span className="truncate text-sm text-white/40">
            @{user.username}
          </span>
          {isMutual(user) ? (
            <span
              className={`${CHIP} border-purple-500/25 bg-purple-500/10 text-purple-300`}
            >
              Mutual
            </span>
          ) : user.followsYou ? (
            <span
              className={`${CHIP} border-white/10 bg-white/5 text-white/60`}
            >
              Follows you
            </span>
          ) : null}
        </div>

        {bio && (
          <p className="mt-1 line-clamp-1 text-sm text-white/60">{bio}</p>
        )}

        {since && (
          <p className="mt-1 text-xs text-white/35">
            {kind === "followers" ? "Followed you" : "You followed"} {since}
          </p>
        )}
      </div>

      <FollowButton
        user={user}
        name={name}
        pending={pending}
        onToggle={onToggle}
      />
    </li>
  );
}
