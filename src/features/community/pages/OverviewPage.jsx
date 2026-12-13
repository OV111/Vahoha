import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import useCachedResource from "@/hooks/useCachedResource";
import useAuthStore from "@/stores/useAuthStore";
import { COMMUNITY_OVERVIEW, COMMUNITY_SECTIONS, WEEKLY_CHALLENGE } from "@/constants/community";
import PageIntro from "@/features/community/components/PageIntro";
import PostGrid from "@/features/community/components/PostGrid";
import { fetchMyCommunity } from "@/features/community/lib/communityApi";
import { BUTTON, CARD, TILE } from "@/features/community/lib/styles";

const Stat = ({ label, value, className = "" }) => (
  <div className={`rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 ${className}`}>
    <p className="text-xs text-[#A1A0AB]">{label}</p>
    <p className="mt-1 truncate text-lg font-semibold text-[#F7F7F8]">{value}</p>
  </div>
);

const MyStats = () => {
  const { data } = useCachedResource("community:me", fetchMyCommunity);
  if (!data) return null;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Stat className="col-span-2 lg:col-span-1" label="Your layer" value={data.track ? `${data.track.title} · ${data.layer}` : "Pick a track"} />
      <Stat label="Streak" value={`${data.streak} ${data.streak === 1 ? "day" : "days"}`} />
      <Stat label="Your posts" value={data.postsCount} />
      <Stat label="Following" value={data.followingCount} />
    </div>
  );
};

const ThisWeek = () => (
  <section className={`${CARD} flex flex-wrap items-center justify-between gap-4`}>
    <div>
      <p className="text-[11px] font-semibold tracking-wider text-purple-500 uppercase">{WEEKLY_CHALLENGE.label}</p>
      <h3 className="mt-2 text-lg font-semibold tracking-tight text-[#F7F7F8]">{WEEKLY_CHALLENGE.title}</h3>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-[#A1A0AB]">{WEEKLY_CHALLENGE.body}</p>
    </div>
    <Link to={WEEKLY_CHALLENGE.to} className={BUTTON}>
      {WEEKLY_CHALLENGE.cta}
    </Link>
  </section>
);

const Explore = () => (
  <section className={CARD}>
    <h3 className="text-lg font-semibold tracking-tight text-[#F7F7F8]">Explore</h3>
    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {COMMUNITY_SECTIONS.map((section) => (
        <Link key={section.id} to={`/community/${section.id}`} className={TILE}>
          <span className="min-w-0">
            <span className="block text-sm font-medium text-[#F7F7F8]">{section.label}</span>
            <span className="mt-0.5 block text-xs leading-5 text-[#A1A0AB]">{section.title}</span>
          </span>
          <ArrowRight
            size={15}
            className="shrink-0 text-neutral-500 transition-transform group-hover:translate-x-0.5 group-hover:text-purple-400"
            aria-hidden="true"
          />
        </Link>
      ))}
    </div>
  </section>
);

const OverviewPage = () => {
  const auth = useAuthStore((state) => state.auth);

  return (
    <div className="space-y-5">
      <PageIntro section={COMMUNITY_OVERVIEW} />
      {auth && <MyStats />}
      <ThisWeek />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold tracking-tight text-[#F7F7F8]">Latest posts</h3>
          <Link to="/community/feed" className="text-sm text-purple-400 hover:text-purple-300">
            Open the feed
          </Link>
        </div>
        <PostGrid preview />
      </section>

      <Explore />
    </div>
  );
};

export default OverviewPage;
