import { UNREACHABLE_MESSAGE } from "@/constants/serverStatus.js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;
const REFRESH_EARLY_MS = 60 * 1000;
const RETRY_MS = 30 * 1000;
const REFRESH_TIMEOUT_MS = 10 * 1000;
const MIN_DELAY_MS = 5 * 1000;
const SLOW_MS = 10 * 1000;
const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const GATEWAY_ERRORS = new Set([502, 503, 504]);
const LOCK_NAME = "vahoha-refresh";

let accessToken = null;
let expiresAt = null;
let refreshTimer = null;
let inFlight = null;
let hadSession = () => false;
let onSessionEnd = () => {};
let onWrite = () => {};
let watching = false;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
  accessToken = token;
  const lifetime = tokenLifetimeMs(token);
  expiresAt = lifetime === null ? null : Date.now() + lifetime;
  scheduleRefresh();
};

export const clearAccessToken = () => {
  accessToken = null;
  expiresAt = null;
  clearTimeout(refreshTimer);
};

export const authHeaders = () => ({
  Authorization: `Bearer ${accessToken ?? ""}`,
});

export const setSessionHintReader = (fn) => {
  hadSession = fn;
};

export const setSessionEndHandler = (fn) => {
  onSessionEnd = fn;
};

export const tokenLifetimeMs = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp, iat } = JSON.parse(atob(payload));
    return typeof exp === "number" && typeof iat === "number" ? (exp - iat) * 1000 : null;
  } catch {
    return null;
  }
};

let onServerTrouble = () => {};
export const setServerTroubleHandler = (fn) => {
  onServerTrouble = fn;
};

export const netFetch = async (input, init = {}) => {
  const isRead = READ_METHODS.has((init.method ?? "GET").toUpperCase());
  const slow = isRead ? setTimeout(onServerTrouble, SLOW_MS) : null;
  try {
    const res = await fetch(input, init);
    if (GATEWAY_ERRORS.has(res.status)) onServerTrouble();
    return res;
  } catch (cause) {
    if (cause?.name === "AbortError") throw cause;
    onServerTrouble();
    if (!(cause instanceof TypeError)) throw cause;
    throw Object.assign(new Error(UNREACHABLE_MESSAGE, { cause }), { network: true });
  } finally {
    clearTimeout(slow);
  }
};

const isStale = () => Boolean(accessToken && expiresAt) && expiresAt - Date.now() < REFRESH_EARLY_MS;

// Safari caps cookies set by the API's own host at 7 days, so on the live site the refresh
// goes through the rewrite in vercel.json. Elsewhere that rewrite can't share the cookie.
export const siteRefreshUrl = (apiUrl, pageHost) => {
  try {
    return pageHost && new URL(apiUrl).hostname.endsWith(`.${pageHost}`) ? "/api/auth/refresh" : null;
  } catch {
    return null;
  }
};

const postRefresh = (url) =>
  netFetch(url, {
    method: "POST",
    credentials: "include",
    signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
  });

const sendRefresh = async () => {
  const direct = `${API_BASE_URL}/refresh`;
  const viaSite = siteRefreshUrl(API_BASE_URL, globalThis.location?.hostname);
  if (!viaSite) return postRefresh(direct);
  const res = await postRefresh(viaSite);
  // Sessions from before the shared cookie exist only on the API's host.
  return res.status === 204 && (accessToken || hadSession()) ? postRefresh(direct) : res;
};

const requestRefresh = async () => {
  let res;
  try {
    res = await sendRefresh();
  } catch {
    return "offline";
  }
  if (res.status === 204) {
    clearAccessToken();
    return "guest";
  }
  if (res.status === 401 || res.status === 403) {
    clearAccessToken();
    return "expired";
  }
  if (!res.ok) return "offline";
  try {
    const { accessToken: token } = await res.json();
    setAccessToken(token);
    return "ok";
  } catch {
    return "offline";
  }
};

export const withSessionLock = async (run) =>
  typeof navigator !== "undefined" && navigator.locks
    ? navigator.locks.request(LOCK_NAME, () => run())
    : run();

export const refreshSession = () => {
  if (!inFlight) {
    inFlight = withSessionLock(requestRefresh).finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
};

const handleResult = (result) => {
  if (result === "expired" || result === "guest") onSessionEnd();
  return result;
};

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  if (!accessToken || !expiresAt) return;
  const delay = Math.max(expiresAt - Date.now() - REFRESH_EARLY_MS, MIN_DELAY_MS);
  refreshTimer = setTimeout(runScheduledRefresh, delay);
}

async function runScheduledRefresh() {
  if (!accessToken) return;
  const result = handleResult(await refreshSession());
  if (result === "offline" && accessToken) {
    refreshTimer = setTimeout(runScheduledRefresh, RETRY_MS);
  }
}

export const ensureFreshToken = async () => {
  if (!isStale()) return;
  handleResult(await refreshSession());
};

export const startSessionWatch = () => {
  if (watching || typeof window === "undefined") return;
  watching = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") ensureFreshToken();
  });
  window.addEventListener("online", () => ensureFreshToken());
};

export const setWriteHandler = (fn) => {
  onWrite = fn;
};

let onPlanRequired = () => {};
export const setPlanRequiredHandler = (fn) => {
  onPlanRequired = fn;
};

let onViewOnly = () => {};
export const setViewOnlyHandler = (fn) => {
  onViewOnly = fn;
};

const reportPlanRequired = async (res) => {
  if (res.status !== 403) return;
  const body = await res.clone().json().catch(() => ({}));
  if (body.code === "PLAN_REQUIRED") onPlanRequired({ message: body.message, requiredPlan: body.requiredPlan });
  if (body.reason === "recruiter_view_only") onViewOnly({ message: body.message });
};

export const apiFetch = async (input, init = {}) => {
  const res = await authedFetch(input, init);
  if (res.ok && !READ_METHODS.has((init.method ?? "GET").toUpperCase())) onWrite(input?.url ?? input);
  await reportPlanRequired(res);
  return res;
};

const authedFetch = async (input, init) => {
  const headers = new Headers(init.headers);
  if (!headers.get("Authorization")?.startsWith("Bearer")) return netFetch(input, init);

  await ensureFreshToken();
  const send = () => {
    headers.set("Authorization", `Bearer ${accessToken ?? ""}`);
    return netFetch(input, { ...init, headers });
  };

  const sentToken = accessToken;
  const res = await send();
  if (res.status !== 401 || !sentToken) return res;

  if (accessToken && accessToken !== sentToken) return send();

  const result = handleResult(await refreshSession());
  return result === "ok" ? send() : res;
};

