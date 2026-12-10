import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import useAuthStore from "@/stores/useAuthStore";
import { DEVELOPER_SIGNUP_PATH } from "@/constants/site";
import { PAGE } from "@/constants/layout";
import {
  COMMUNITY_COPY as COPY,
  COMMUNITY_NAV_LINKS,
  COMMUNITY_SECTIONS,
} from "@/constants/community";

const SectionNav = () => (
  <nav
    aria-label="Community sections"
    className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-2 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0"
  >
    <p className="hidden px-3 pb-2 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase lg:block">
      Explore
    </p>
    {COMMUNITY_SECTIONS.map(({ id, label, icon: Icon }) => (
      <a
        key={id}
        href={`#${id}`}
        className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#A1A0AB] transition-colors hover:bg-white/5 hover:text-white"
      >
        <Icon size={15} className="shrink-0" aria-hidden="true" />
        {label}
      </a>
    ))}
    {COMMUNITY_NAV_LINKS.map(({ label, to, icon: Icon }) => (
      <Link
        key={to}
        to={to}
        className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#A1A0AB] transition-colors hover:bg-white/5 hover:text-white lg:mt-2 lg:border-t lg:border-white/10 lg:pt-2.5"
      >
        <Icon size={15} className="shrink-0" aria-hidden="true" />
        {label}
      </Link>
    ))}
  </nav>
);

const SectionCard = ({ section }) => {
  const Icon = section.icon;

  return (
    <section
      id={section.id}
      className="scroll-mt-28 rounded-2xl border border-white/10 bg-[#0b0b0d] p-6 sm:p-8"
    >
      <div className="flex items-start gap-3.5">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-purple-500">
          <Icon size={17} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-[#F7F7F8]">{section.title}</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#A1A0AB]">{section.body}</p>
        </div>
      </div>

      {section.rules && (
        <ul className="mt-5 space-y-2 pl-12 text-sm text-[#D4D4DC]">
          {section.rules.map((rule) => (
            <li key={rule} className="flex gap-2.5">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-purple-500" aria-hidden="true" />
              {rule}
            </li>
          ))}
        </ul>
      )}

      {section.links && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {section.links.map(({ label, to, hint }) => (
            <Link
              key={label}
              to={to}
              className="group flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3.5 transition-colors hover:border-white/20 hover:bg-white/[0.06]"
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#F7F7F8]">{label}</span>
                <span className="mt-0.5 block text-xs leading-5 text-[#A1A0AB]">{hint}</span>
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
    </section>
  );
};

const CommunityPage = () => {
  const auth = useAuthStore((state) => state.auth);

  return (
    <div className={`dark ${PAGE.dashboard} py-16 pt-28`}>
      <header className="mb-10">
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
        <aside className="lg:sticky lg:top-[calc(var(--navbar-h,64px)+24px)]">
          <SectionNav />
        </aside>

        <div className="min-w-0 space-y-5">
          {COMMUNITY_SECTIONS.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default CommunityPage;
