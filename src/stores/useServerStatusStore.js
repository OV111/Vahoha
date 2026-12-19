import { create } from "zustand";
import { setServerTroubleHandler } from "@/lib/session";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const PROBE_TIMEOUT_MS = 5000;
const RETRY_BASE_MS = 3000;
const RETRY_MAX_MS = 30_000;

const probe = async () => {
  if (!navigator.onLine) return "offline";
  try {
    const res = await fetch(`${API_BASE_URL}/healthz`, { cache: "no-store", signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) });
    if (!res.ok) return "down";
    const body = await res.json();
    return body.maintenance ? "maintenance" : "up";
  } catch {
    return navigator.onLine ? "down" : "offline";
  }
};

const useServerStatusStore = create((set, get) => {
  let inFlight = null;
  let timer = null;
  let attempts = 0;

  const run = async () => {
    clearTimeout(timer);
    set({ checking: true });
    const status = await probe();
    if (status === "up") {
      attempts = 0;
      set({ status, checking: false, failures: 0 });
      return;
    }
    set({ status, checking: false, failures: attempts + 1 });
    timer = setTimeout(get().check, Math.min(RETRY_BASE_MS * 2 ** attempts, RETRY_MAX_MS));
    attempts += 1;
  };

  return {
    status: "up",
    // Failed checks in a row; the banner waits for a few, so a blip never flashes on screen.
    failures: 0,
    checking: false,
    pageBlocked: false,
    setPageBlocked: (pageBlocked) => set({ pageBlocked }),
    check: () => {
      inFlight ??= run().finally(() => {
        inFlight = null;
      });
      return inFlight;
    },
  };
});

setServerTroubleHandler(() => {
  if (useServerStatusStore.getState().status === "up") useServerStatusStore.getState().check();
});

if (typeof window !== "undefined") {
  window.addEventListener("offline", () => useServerStatusStore.getState().check());
  window.addEventListener("online", () => useServerStatusStore.getState().check());
}

export default useServerStatusStore;
