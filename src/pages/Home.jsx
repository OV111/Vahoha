import { lazy, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import useAuthStore from "@/stores/useAuthStore";
import RiseText from "@/components/home/RiseText";
import PixelBackground from "@/components/home/PixelBackground";
import vahohaMark from "@/assets/brand/vahoha-mark-96.webp";

const HowItWorks = lazy(() => import("@/components/home/how-it-works/HowItWorks"));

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
        <PixelBackground topOffset={150} sideDensity={2} centerDensity={1} interactive />
        <div
          className="rt-fade mb-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
          style={{ "--delay": "0ms" }}
        >
          <span className="inline-flex items-center gap-2.5 text-sm leading-6 font-normal text-neutral-300 sm:text-base sm:leading-7 md:text-[18px] md:leading-[29.25px]">
            <img src={vahohaMark} alt="" width={32} height={32} className="h-7 w-7 rounded-full md:h-8 md:w-8" />
            <span className="max-md:sr-only">Vahoha</span>
          </span>
          <span className="text-neutral-600 max-md:hidden" aria-hidden="true">|</span>
          <span className="text-sm leading-6 font-normal text-neutral-300 sm:text-base sm:leading-7 md:text-[18px] md:leading-[29.25px]">
            Built by devs, for devs
          </span>
        </div>

        <RiseText
          lines={["The Next Generation of", "Developer Learning"]}
          highlight="Learning"
          className="max-w-xl text-[clamp(26px,8.5vw,34px)] leading-[1.1] font-[450] tracking-[-0.48px] text-balance [--rt-underline-offset:-0.2em] min-[420px]:text-4xl sm:text-5xl md:text-[50px] md:leading-[0.96] md:[--rt-underline-offset:-0.08em] [&_.rt-line]:inline max-sm:[&_.rt-line]:whitespace-nowrap md:[&_.rt-line]:block text-white"
          style={{ fontFamily: '"Geist Variable", system-ui, sans-serif' }}
        />

        {/* No fade on purpose: this is the page's largest text, so it is the LCP
            element. Visible at first paint, LCP lands with FCP instead of
            waiting for the intro animation and the live-app handoff. */}
        <p className="mt-4 max-w-xl text-sm leading-6 sm:text-base sm:leading-7 md:text-[18px] md:leading-[29.25px] font-normal text-neutral-300">
          Prove what you know, unlock real progress,{" "}
          <br className="hidden sm:block" />
          guided by a mentor that knows your journey.
        </p>

        <div
          className="rt-fade mt-6 mx-auto flex flex-row flex-wrap justify-center gap-2 sm:gap-3 md:mt-8"
          style={{ "--delay": "800ms" }}
        >
          <Link
            to="/roadmaps"
            className="flex min-h-9 items-center justify-center rounded-full sm:min-h-11 bg-white px-3 py-1.5 text-[13px] whitespace-nowrap sm:px-5 sm:py-2.5 sm:text-[14px] leading-[20px] font-medium text-black transition hover:bg-neutral-200"
          >
            {/* The label fits who is looking: a signed-in user is already on a path. */}
            {auth ? "Continue learning →" : "Start your path →"}
          </Link>
          <Link
            to={auth ? "/progress" : "/#how-it-works"}
            className="flex min-h-9 items-center justify-center rounded-full sm:min-h-11 border border-white/15 bg-neutral-800 px-3 py-1.5 text-[13px] whitespace-nowrap sm:px-5 sm:py-2.5 sm:text-[14px] leading-[20px] font-medium text-white hover:border-white/25 transition hover:bg-neutral-700"
          >
            {auth ? "View your progress" : "See how it works"}
          </Link>
        </div>
      </section>

      <hr className="mx-6 border-white/10 sm:mx-10 lg:mx-16" />

      <div className="relative isolate">
        <PixelBackground sideDensity={2} centerDensity={1} contentWidth={1152} interactive />
        <HowItWorks />
      </div>
    </>
  );
};

export default Home;
