import { create } from "zustand";
import {
  clearAccessToken,
  refreshSession,
  setAccessToken,
  setSessionEndHandler,
  setSessionHintReader,
  setWriteHandler,
  startSessionWatch,
  withSessionLock,
} from "@/lib/session";
import { queryCache } from "@/lib/queryCache";
import { createWriteHandler } from "@/lib/queryInvalidation";
import posthog, { isPostHogConfigured } from "@/lib/posthog";
import { logOut } from "@/features/auth/authApi";

const HINT_KEY = "hasSession";
const PENDING_LOGOUT_KEY = "pendingLogout";
const CHANNEL_NAME = "vahoha-auth";
const RETRY_MS = 5000;

const readFlag = (key) => {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return null;
  }
};

const writeFlag = (key, on) => {
  try {
    if (on) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

const readHint = () => readFlag(HINT_KEY) ?? false;
const writeHint = (on) => writeFlag(HINT_KEY, on);

let pendingLogout = false;
const isLogoutPending = () => readFlag(PENDING_LOGOUT_KEY) ?? pendingLogout;

const setLogoutPending = (on) => {
  pendingLogout = on;
  writeFlag(PENDING_LOGOUT_KEY, on);
};

let channel = null;
const broadcast = (type) => channel?.postMessage(type);

const useAuthStore = create((set, get) => {
  let retryTimer = null;

  const signIn = () => {
    writeHint(true);
    set((state) => ({ auth: true, sessionHint: true, session: state.session + 1 }));
  };

  const signOut = () => {
    if (isPostHogConfigured) posthog.reset();
    clearAccessToken();
    writeHint(false);
    set({ auth: false, sessionHint: false });
  };

  const forgetSession = () => {
    writeHint(false);
    set({ auth: false, sessionHint: false });
  };

  const finishLogout = async () => {
    clearTimeout(retryTimer);
    forgetSession();
    const done = await withSessionLock(async () => {
      if (!isLogoutPending()) return true;
      try {
        return (await logOut()).ok;
      } catch {
        return false;
      }
    });
    if (get().auth) return;
    clearAccessToken();
    if (done) setLogoutPending(false);
    else retryTimer = setTimeout(retry, RETRY_MS);
  };

  const refresh = async () => {
    clearTimeout(retryTimer);
    if (isLogoutPending()) return finishLogout();
    const result = await refreshSession();
    if (isLogoutPending()) return finishLogout();
    if (result === "ok") signIn();
    else if (result === "offline") retryTimer = setTimeout(retry, RETRY_MS);
    else forgetSession();
  };

  const retry = () => {
    if (!get().auth) refresh();
  };

  const listen = () => {
    if (channel || typeof BroadcastChannel === "undefined") return;
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.onmessage = ({ data }) => {
      if (data === "logout" && get().auth) signOut();
      if (data === "login" && !get().auth) get().init();
    };
  };

  return {
    auth: false,
    isLoading: true,
    sessionHint: readHint(),
    session: 0,
    expiredAt: null,

    init: async () => {
      listen();
      startSessionWatch();
      set({ isLoading: true });
      await refresh();
      set({ isLoading: false });
    },

    retryNow: () => {
      if (get().sessionHint) retry();
    },

    login: (token) => {
      clearTimeout(retryTimer);
      setLogoutPending(false);
      setAccessToken(token);
      signIn();
      broadcast("login");
      // Sign-in sets the cookie from the API's host, which Safari keeps for only 7 days.
      // Refreshing replaces it with the site's own long-lived one.
      refreshSession();
    },

    logout: async () => {
      setLogoutPending(true);
      signOut();
      broadcast("logout");
      await finishLogout();
    },

    expire: () => {
      if (!get().auth) return;
      signOut();
      broadcast("logout");
      set({ expiredAt: Date.now() });
    },
  };
});

setSessionHintReader(readHint);
setSessionEndHandler(() => useAuthStore.getState().expire());

useAuthStore.subscribe((state, prev) => {
  if (state.auth !== prev.auth || state.session !== prev.session) queryCache.clear();
});

setWriteHandler(createWriteHandler(queryCache));

export default useAuthStore;
