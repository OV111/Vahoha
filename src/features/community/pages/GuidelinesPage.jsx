import { Link } from "react-router-dom";
import { COMMUNITY_GUIDELINES, findSection } from "@/constants/community";
import PageIntro from "@/features/community/components/PageIntro";
import { CARD, GHOST_BUTTON } from "@/features/community/lib/styles";

const GuidelinesPage = () => (
  <div className="space-y-5">
    <PageIntro section={findSection("guidelines")} />

    <section className={CARD}>
      <ol className="space-y-6">
        {COMMUNITY_GUIDELINES.map((rule, index) => (
          <li key={rule.title} className="flex gap-4">
            <span className="w-6 shrink-0 text-sm font-semibold text-purple-400">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <p className="text-sm font-medium text-[#F7F7F8]">{rule.title}</p>
              <p className="mt-1 text-sm leading-6 text-[#A1A0AB]">{rule.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>

    <section className={`${CARD} flex flex-wrap items-center justify-between gap-4`}>
      <div>
        <p className="text-sm font-medium text-[#F7F7F8]">See something wrong?</p>
        <p className="mt-1 text-sm leading-6 text-[#A1A0AB]">Send us the link and what happened. We read every message.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link to="/contact" className={GHOST_BUTTON}>
          Contact us
        </Link>
        <Link to="/terms" className={GHOST_BUTTON}>
          Full terms
        </Link>
      </div>
    </section>
  </div>
);

export default GuidelinesPage;
