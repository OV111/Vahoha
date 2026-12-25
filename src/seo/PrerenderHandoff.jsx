import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

// How far along the prerendered copy's CSS intro is, in ms. Read from the
// animations themselves: first paint is reported slightly after they start, and
// that gap shows as a small backward jump. First paint is only the fallback.
const introElapsed = (prerender) => {
  const times = (prerender.getAnimations?.({ subtree: true }) ?? []).map((a) => Number(a.currentTime) || 0);
  if (times.length) return Math.max(...times);
  const [fcp] = performance.getEntriesByName("first-contentful-paint");
  return Math.max(0, performance.now() - (fcp?.startTime ?? 0));
};

// Rendered inside the same <Suspense> boundary as the page, so this effect
// runs only once the live page (including its lazy chunk) has committed.
// Then the static prerendered copy is removed and #root becomes visible.
//
// The live copy's intro animations (RiseText, .rt-fade) would start again from
// zero, making the hero text play twice. --intro-offset is subtracted from their
// delays, and a negative animation-delay starts an animation part-way through,
// so the live copy picks up exactly where the static one was.
const PrerenderHandoff = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const prerender = document.getElementById("prerender");
    if (!prerender) return;
    document.documentElement.style.setProperty(
      "--intro-offset",
      `${Math.round(introElapsed(prerender))}ms`,
    );
    prerender.remove();
  }, []);

  // The offset only fits the page that was prerendered. Left in place, a later
  // visit to Home would start its intro part-way through.
  useLayoutEffect(
    () => () => document.documentElement.style.removeProperty("--intro-offset"),
    [pathname],
  );

  return null;
};

export default PrerenderHandoff;
