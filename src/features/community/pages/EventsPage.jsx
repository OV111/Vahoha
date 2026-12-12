import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { COMMUNITY_EVENTS, WEEKLY_CHALLENGE, findSection } from "@/constants/community";
import PageIntro from "@/features/community/components/PageIntro";
import { BUTTON, CARD, TILE } from "@/features/community/lib/styles";

const EventsPage = () => (
  <div className="space-y-5">
    <PageIntro section={findSection("events")} />

    <section className={`${CARD} flex flex-wrap items-center justify-between gap-4 border-purple-500/30`}>
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-purple-500 uppercase">{WEEKLY_CHALLENGE.label}</p>
        <h3 className="mt-2 text-lg font-semibold tracking-tight text-[#F7F7F8]">{WEEKLY_CHALLENGE.title}</h3>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-[#A1A0AB]">{WEEKLY_CHALLENGE.body}</p>
      </div>
      <Link to={WEEKLY_CHALLENGE.to} className={BUTTON}>
        {WEEKLY_CHALLENGE.cta}
      </Link>
    </section>

    <section className={CARD}>
      <h3 className="text-lg font-semibold tracking-tight text-[#F7F7F8]">Always open</h3>
      <p className="mt-1 text-sm leading-6 text-[#A1A0AB]">Scheduled study sessions are coming. Until then, these run any time.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {COMMUNITY_EVENTS.map((event) => (
          <Link key={event.title} to={event.to} className={TILE}>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-[#F7F7F8]">{event.title}</span>
              <span className="mt-0.5 block text-xs leading-5 text-[#A1A0AB]">{event.body}</span>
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
  </div>
);

export default EventsPage;
