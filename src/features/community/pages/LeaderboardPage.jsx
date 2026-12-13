import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import useCachedResource from "@/hooks/useCachedResource";
import useAuthStore from "@/stores/useAuthStore";
import UserAvatar from "@/components/primitives/UserAvatar";
import { LEADERBOARD_TABS, findSection } from "@/constants/community";
import EmptyState from "@/features/community/components/EmptyState";
import ListingToggle from "@/features/community/components/ListingToggle";
import LoadingCards from "@/features/community/components/LoadingCards";
import PageIntro from "@/features/community/components/PageIntro";
import SignInPrompt from "@/features/community/components/SignInPrompt";
import { fetchLeaderboard, fetchMyCommunity } from "@/features/community/lib/communityApi";
import { chipClass } from "@/features/community/lib/styles";

const RankName = ({ row }) => {
  const name = (
    <span className="flex items-center gap-3">
      {row.username && <UserAvatar src={row.picture} name={row.name} size="size-8" />}
      <span className="min-w-0">
        <span className="block truncate font-medium text-[#F7F7F8]">{row.isMe ? `${row.name} (you)` : row.name}</span>
        <span className="block truncate text-xs text-neutral-500">{row.detail}</span>
      </span>
    </span>
  );

  if (row.username) return <Link to={`/users/${row.username}`}>{name}</Link>;
  if (row.id?.startsWith("/")) return <Link to={row.id}>{name}</Link>;
  return name;
};

const RankTable = ({ rows, unit }) => (
  <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0b0b0d]">
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-white/10 text-left text-xs text-neutral-500">
          <th scope="col" className="w-12 px-3 py-3 sm:w-16 sm:px-5 font-medium">Rank</th>
          <th scope="col" className="px-3 py-3 font-medium sm:px-5">Name</th>
          <th scope="col" className="px-3 py-3 text-right font-medium sm:px-5">{unit}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} className={`border-b border-white/5 last:border-0 ${row.isMe ? "bg-purple-500/10" : ""}`}>
            <td className="px-3 py-3.5 font-semibold sm:px-5 text-[#D4D4DC]">{row.rank}</td>
            <td className="px-3 py-3.5 sm:px-5">
              <RankName row={row} />
            </td>
            <td className="px-3 py-3.5 text-right font-semibold sm:px-5 text-[#F7F7F8]">{row.value.toLocaleString()}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Board = ({ tab }) => {
  const fetcher = useCallback(() => fetchLeaderboard(tab.id), [tab.id]);
  const { data: rows, loading, error } = useCachedResource(`community:leaderboard:${tab.id}`, fetcher, { staleMs: 60_000 });

  if (loading) return <LoadingCards count={3} label="Loading the leaderboard" />;
  if (error && !rows) return <EmptyState title="Couldn't load the leaderboard" text="Check your connection and try again." />;
  if (rows.length === 0) return <EmptyState title="No one ranked yet" text="Rankings fill in as listed members pass exams and solve challenges." />;

  return <RankTable rows={rows} unit={tab.unit} />;
};

const LeaderboardPage = () => {
  const auth = useAuthStore((state) => state.auth);
  const [tab, setTab] = useState(LEADERBOARD_TABS[0]);
  const { data: me } = useCachedResource("community:me", fetchMyCommunity, { enabled: Boolean(auth) });

  return (
    <div className="space-y-5">
      <PageIntro section={findSection("leaderboard")} />

      {!auth && <SignInPrompt text="Sign in to see who is leading this week." />}

      {auth && (
        <>
          {me && !me.listed && <ListingToggle listed={false} />}

          <div className="flex flex-wrap gap-2">
            {LEADERBOARD_TABS.map((item) => (
              <button key={item.id} type="button" onClick={() => setTab(item)} className={chipClass(tab.id === item.id)}>
                {item.label}
              </button>
            ))}
          </div>

          <Board tab={tab} />
        </>
      )}
    </div>
  );
};

export default LeaderboardPage;
