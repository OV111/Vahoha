const projectToken = import.meta.env.VITE_POSTHOG_KEY;
const apiHost = import.meta.env.VITE_POSTHOG_HOST;
const missingConfig = !projectToken
  ? "VITE_POSTHOG_KEY"
  : !apiHost
    ? "VITE_POSTHOG_HOST"
    : null;

export const isPostHogConfigured = !missingConfig;

let client = null;
const queue = [];

function call(method, args) {
  if (client) client[method](...args);
  else queue.push([method, args]);
}

async function load() {
  const { default: ph } = await import("posthog-js");
  ph.init(projectToken, {
    api_host: apiHost,
    defaults: "2026-05-30",
    disable_surveys: true,
    capture_exceptions: false,
  });
  client = ph;
  for (const [method, args] of queue.splice(0)) client[method](...args);
}

if (missingConfig) {
  if (import.meta.env.DEV) console.info(`PostHog is off: ${missingConfig} is not set.`);
} else if (typeof window !== "undefined") {
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    for (const evt of INTERACTION_EVENTS) window.removeEventListener(evt, start);
    clearTimeout(fallback);
    load().catch(() => {});
  };
  const INTERACTION_EVENTS = ["pointerdown", "keydown", "scroll", "touchstart"];
  for (const evt of INTERACTION_EVENTS) window.addEventListener(evt, start, { once: true, passive: true });
  const fallback = setTimeout(start, 5000);
}

const posthog = {
  capture: (...args) => call("capture", args),
  identify: (...args) => call("identify", args),
  reset: (...args) => call("reset", args),
};

export default posthog;

export const captureEvent = (name, props) => {
  if (isPostHogConfigured) posthog.capture(name, props);
};
