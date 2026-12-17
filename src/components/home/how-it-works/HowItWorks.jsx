import { lazy, memo, Suspense, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Bot,
  Briefcase,
  ClipboardCheck,
  Code2,
  Library,
  Lock,
  Map as MapIcon,
  Mic,
  Trophy,
  Users,
} from "lucide-react";
import { TO } from "@/constants/howItWorks";
import { SoonTag } from "@/components/home/SoonTag";

// The scroll-driven diagram is desktop-only.
const HowItWorksDiagram = lazy(() => import("./HowItWorksDiagram"));

// Below lg the diagram does not fit, so phones get the same steps as a list. Not
// mounting the diagram there (instead of hiding it with CSS) keeps its frame loop
// and its tall pinned section off the phone entirely.
const LG = "(min-width: 1024px)";
const subscribeLg = (onChange) => {
  const mq = window.matchMedia(LG);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
const useIsDesktop = () =>
  useSyncExternalStore(
    subscribeLg,
    () => window.matchMedia(LG).matches,
    () => false, // prerender: no viewport, so ship the list and an empty reserved box
  );

const MOBILE_GROUPS = [
  {
    id: "learn",
    steps: [
      { to: TO.root, title: "Pick a path", body: "Choose your track.", icon: MapIcon },
      { to: TO.study, title: "Study the layer", body: "One layer at a time, in order.", icon: BookOpen },
      { to: TO.voice, title: "Explain it back", body: "Say it out loud. Your mentor checks you get it.", icon: Mic, soon: true },
      { to: TO.library, title: "Code Library", body: "Books for each layer. Your mentor reads them too.", icon: Library, soon: true },
      { to: TO.practice, title: "Practice it", body: "Solve real coding challenges.", icon: Code2 },
    ],
  },
  {
    id: "prove",
    steps: [
      { to: TO.test, title: "Pass the test", body: "Score 80% to unlock the next layer.", icon: Lock },
      { to: TO.exam, title: "Voice exam", body: "Explain a layer out loud and get a verified result.", icon: ClipboardCheck },
      { to: TO.mentor, title: "Mentor", body: "Finds your weak spots and helps you retry.", icon: Bot },
    ],
  },
  {
    id: "seen",
    steps: [
      { to: TO.teams, title: "Join a Build Team", body: "Ship real PRs with other learners.", icon: Users },
      { to: TO.capstone, title: "Capstone", body: "Build and defend a real project.", icon: Trophy },
      { to: TO.recruiters, title: "Get seen by recruiters", body: "Every PR and project becomes public proof.", icon: Briefcase },
    ],
  },
];

const HowItWorks = () => {
  const isDesktop = useIsDesktop();
  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-6xl scroll-mt-[calc(var(--navbar-h,56px)+24px)] px-4 py-12 sm:px-6 md:py-24"
    >
      <h2 className="text-3xl font-[450] tracking-tight text-white max-lg:text-left lg:text-center">
        How it works
      </h2>
      <p className="mx-auto mt-2 max-w-xl text-base text-neutral-400 max-lg:text-left lg:mt-3 lg:text-center">
        Every step is earned. Every win becomes proof.
      </p>

      {/* Same height as the diagram's pinned section, so nothing below jumps when it loads. */}
      <div className="mx-auto mt-6 hidden w-full max-w-6xl lg:block lg:h-[260vh] lg:motion-reduce:h-auto">
        {isDesktop && (
          <Suspense fallback={null}>
            <HowItWorksDiagram />
          </Suspense>
        )}
      </div>

      <div className="mx-auto mt-10 max-w-md space-y-4 px-1 lg:hidden">
        {MOBILE_GROUPS.map(({ id, steps }) => (
          <section
            key={id}
            className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 shadow-[0_20px_60px_-40px_rgba(0,0,0,0.9)]"
          >
            <ol>
              {steps.map(({ to, title, body, icon: Icon, soon }) => (
                <li
                  key={title}
                  className="relative after:absolute after:top-11 after:-bottom-3 after:left-[23.5px] after:w-px after:bg-gradient-to-b after:from-purple-400/40 after:to-white/10 last:after:hidden"
                >
                  <Link
                    to={to}
                    className="group relative flex min-h-14 items-start gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-white/[0.035] focus-visible:bg-white/[0.035] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500/60"
                  >
                    <span className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-neutral-950 text-neutral-400 transition-colors group-hover:border-purple-400/60 group-hover:bg-purple-500/10 group-hover:text-purple-200 group-focus-visible:border-purple-400/60 group-focus-visible:text-purple-200">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-6 font-medium text-neutral-100">
                        {title}
                        {soon && <SoonTag />}
                      </h4>
                      <p className="mt-0.5 text-sm leading-[1.45] text-neutral-400">{body}</p>
                    </div>
                    <span
                      aria-hidden="true"
                      className="mt-1 text-sm text-neutral-600 transition-colors group-hover:text-purple-300 group-focus-visible:text-purple-300"
                    >
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <div className="mt-10 flex justify-center lg:mt-6">
        <Link
          to="/roadmaps"
          className="flex min-h-11 items-center rounded-full bg-white px-6 py-3 text-base leading-[20px] font-medium text-black sm:text-[14px] transition hover:bg-neutral-200"
        >
          Browse the roadmaps →
        </Link>
      </div>
    </section>
  );
};

// No props: nothing the page around it does can change what this section shows.
export default memo(HowItWorks);
