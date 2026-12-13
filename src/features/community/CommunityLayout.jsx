import { Link, NavLink, Outlet } from "react-router-dom";
import useAuthStore from "@/stores/useAuthStore";
import { DEVELOPER_SIGNUP_PATH } from "@/constants/site";
import { PAGE } from "@/constants/layout";
import {
  COMMUNITY_COPY as COPY,
  COMMUNITY_NAV_LINKS,
  COMMUNITY_OVERVIEW,
  COMMUNITY_SECTIONS,
} from "@/constants/community";

const NAV_ITEM =
  "flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm lg:min-h-0 transition-colors hover:bg-white/5 hover:text-white";

const navItemClass = ({ isActive }) =>
  `${NAV_ITEM} ${isActive ? "bg-white/5 text-white" : "text-[#A1A0AB]"}`;

const SECTION_LINKS = [
  { ...COMMUNITY_OVERVIEW, to: "/community", end: true },
  ...COMMUNITY_SECTIONS.map(({ id, label, icon }) => ({ id, label, icon, to: `/community/${id}` })),
];

const SectionNav = () => (
  <nav
    aria-label="Community sections"
    className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 pb-2 sm:-mx-10 sm:px-10 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0"
  >
    <p className="hidden px-3 pb-2 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase lg:block">
      Explore
    </p>
    {SECTION_LINKS.map(({ id, label, icon: Icon, to, end }) => (
      <NavLink key={id} to={to} end={end} className={navItemClass}>
        <Icon size={15} className="shrink-0" aria-hidden="true" />
        {label}
      </NavLink>
    ))}
    {COMMUNITY_NAV_LINKS.map(({ label, to, icon: Icon }) => (
      <Link
        key={to}
        to={to}
        className={`${NAV_ITEM} text-[#A1A0AB] lg:mt-2 lg:border-t lg:border-white/10 lg:pt-2.5`}
      >
        <Icon size={15} className="shrink-0" aria-hidden="true" />
        {label}
      </Link>
    ))}
  </nav>
);

const CommunityLayout = () => {
  const auth = useAuthStore((state) => state.auth);

  return (
    <div className={`dark ${PAGE.dashboard} pt-10 pb-12 sm:py-16 sm:pt-28`}>
      <header className="mb-8 sm:mb-10">
        <p className="mb-3 text-[11px] font-semibold tracking-wider text-purple-500 uppercase">Learn in public</p>
        <h1 className="text-3xl font-semibold tracking-tight text-[#F7F7F8] sm:text-4xl">{COPY.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#A1A0AB] sm:text-base">{COPY.intro}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to={auth ? "/my-profile" : DEVELOPER_SIGNUP_PATH}
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-neutral-200"
          >
            {auth ? COPY.memberCta : COPY.guestCta}
          </Link>
          <Link
            to="/blogs"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:border-white/25 hover:bg-neutral-800"
          >
            Read the blog
          </Link>
        </div>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--navbar-h,64px)+24px)]">
          <SectionNav />
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default CommunityLayout;
