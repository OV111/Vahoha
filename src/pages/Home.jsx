import { lazy, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import useAuthStore from "@/stores/useAuthStore";
import RiseText from "@/components/home/RiseText";
import PixelBackground from "@/components/home/PixelBackground";
import vahohaMark from "@/assets/brand/vahoha-mark-96.webp";

const HowItWorks = lazy(() => import("@/components/home/how-it-works/HowItWorks"));

// No `svg` here: the diagram's line layer is one svg over the whole section, and
// would leave the middle no room for pixels. The icons are covered by their links.
const HOW_SAFE_ZONES = "h2, h3, p, a, a span, button, li";

const Home = () => {
  const auth = useAuthStore((state) => state.auth);
  const { hash, key } = useLocation();


  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
  }, [hash, key]);

  return (
    <>
      {/* lvh, not svh: iPhone Safari's bottom bar floats over the page, so with svh
          "How it works" peeks out behind it. Phones see only the hero until they scroll. */}
      <section className="relative isolate flex min-h-[calc(100lvh-var(--navbar-h,56px))] md:min-h-[85dvh] flex-col items-center justify-center px-4 text-center sm:px-6">
        <PixelBackground loose topOffset={150} sideDensity={2} centerDensity={1} interactive />
        <div
          className="rt-fade mb-6 flex items-center justify-center gap-2.5 font-['Geist_Mono_Variable',ui-monospace,monospace] text-[11px] font-medium uppercase tracking-[0.8px] text-neutral-400"
          style={{ "--delay": "0ms" }}
        >
          <img src={vahohaMark} alt="" width={20} height={20} className="h-5 w-5 rounded-full" />
          <span className="max-md:sr-only">Vahoha</span>
          <span className="text-neutral-600 max-md:hidden" aria-hidden="true">|</span>
          <span>Built by devs, for devs</span>
        </div>

        <RiseText
          lines={["The Next Generation of", "Developer Learning"]}
          highlight="Learning"
          className="max-w-3xl text-[clamp(24px,8vw,36px)] leading-[1.17] font-normal tracking-[0.22px] [font-feature-settings:'calt','kern','liga','ss03'] text-balance [--rt-underline-offset:-0.08em] sm:text-5xl lg:text-[56px] [&_.rt-line]:inline max-sm:[&_.rt-line]:whitespace-nowrap md:[&_.rt-line]:block text-white"
          wordClassName="bg-gradient-to-b from-white to-neutral-400 bg-clip-text text-transparent"
        />

        <p
          className="rt-fade mt-6 max-w-[480px] text-base leading-relaxed text-balance text-neutral-400"
          style={{ "--delay": "400ms" }}
        >
          Prove what you know, unlock real progress,{" "}
          <br className="hidden sm:block" />
          guided by a mentor that knows your journey.
        </p>

        <div
          className="rt-fade mt-8 flex flex-wrap sm:mt-10 justify-center gap-2 sm:gap-3"
          style={{ "--delay": "550ms" }}
        >
          <Link
            to="/roadmaps"
            className="flex min-h-9 items-center justify-center rounded-lg border px-3 text-[13px] leading-5 font-medium whitespace-nowrap transition-colors sm:px-4 border-white bg-white text-black hover:border-neutral-200 hover:bg-neutral-200"
          >
            {/* The label fits who is looking: a signed-in user is already on a path. */}
            {auth ? "Continue learning →" : "Start your path →"}
          </Link>
          <Link
            to={auth ? "/progress" : "/#how-it-works"}
            className="flex min-h-9 items-center justify-center rounded-lg border px-3 text-[13px] leading-5 font-medium whitespace-nowrap transition-colors sm:px-4 border-neutral-600 bg-black text-neutral-300 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)] hover:border-neutral-500 hover:text-white"
          >
            {auth ? "View your progress" : "See how it works"}
          </Link>
        </div>
      </section>

      <hr className="mx-6 border-white/10 sm:mx-10 lg:mx-16" />

      <div className="relative isolate">
        <PixelBackground
          loose
          sideDensity={0}
          centerDensity={0}
          scrollDensity={1}
          contentWidth={1152}
          safePad={24}
          safeZoneSelector={HOW_SAFE_ZONES}
          interactive
        />
        <HowItWorks />
      </div>
    </>
  );
};

export default Home;
