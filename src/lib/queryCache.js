const EMPTY = Object.freeze({ data: undefined, error: null, fetchedAt: 0, loading: false });

const abortError = () => new DOMException("Aborted", "AbortError");

const waitFor = (promise, signal) => {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(abortError());
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(abortError());
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
};

export function createQueryCache({ now = () => Date.now() } = {}) {
  const entries = new Map();

  const ensure = (key) => {
    let entry = entries.get(key);
    if (!entry) {
      entry = { state: EMPTY, listeners: new Set(), inflight: null, fetcher: null, staleMs: 0, version: 0, generation: 0 };
      entries.set(key, entry);
    }
    return entry;
  };

  const patch = (entry, change) => {
    entry.state = { ...entry.state, ...change };
    entry.listeners.forEach((listener) => listener());
  };

  const cache = {
    get: (key) => entries.get(key)?.state ?? EMPTY,

    isFresh: (key, staleMs) => {
      const { data, fetchedAt } = cache.get(key);
      return data !== undefined && now() - fetchedAt < staleMs;
    },

    set(key, data) {
      patch(ensure(key), { data, error: null, fetchedAt: now() });
    },

    subscribe(key, listener) {
      const entry = ensure(key);
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
        if (!entry.listeners.size && entry.state.data === undefined && !entry.inflight && entries.get(key) === entry) entries.delete(key);
      };
    },

    load(key, fetcher, { staleMs = 30_000, signal, force = false } = {}) {
      const entry = ensure(key);
      entry.fetcher = fetcher;
      entry.staleMs = staleMs;

      if (!force && cache.isFresh(key, staleMs)) return waitFor(Promise.resolve(entry.state.data), signal);

      if (!entry.inflight) {
        const { version, generation } = entry;
        patch(entry, { loading: true, error: null });

        const request = (async () => {
          try {
            const data = await fetcher();
            if (entry.generation !== generation) return data;
            const predatesWrite = entry.version !== version;
            patch(entry, { data, error: null, loading: false, fetchedAt: predatesWrite ? 0 : now() });
            if (predatesWrite && entry.listeners.size) queueMicrotask(() => cache.load(key, fetcher, { staleMs, force: true }).catch(() => {}));
            return data;
          } catch (error) {
            if (entry.generation === generation) patch(entry, { error, loading: false });
            throw error;
          } finally {
            if (entry.inflight === request) entry.inflight = null;
          }
        })();
        request.catch(() => {});
        entry.inflight = request;
      }
      return waitFor(entry.inflight, signal);
    },

    invalidate(prefix) {
      for (const [key, entry] of [...entries]) {
        if (!key.startsWith(prefix)) continue;
        entry.version += 1;
        if (entry.listeners.size && entry.fetcher) {
          patch(entry, { fetchedAt: 0 });
          cache.load(key, entry.fetcher, { staleMs: entry.staleMs, force: true }).catch(() => {});
        } else if (!entry.listeners.size) {
          entries.delete(key);
        }
      }
    },

    clear() {
      for (const [key, entry] of [...entries]) {
        entry.generation += 1;
        entry.inflight = null;
        if (entry.listeners.size) patch(entry, { ...EMPTY });
        else entries.delete(key);
      }
    },

    size: () => entries.size,
  };

  return cache;
}

export const queryCache = createQueryCache();
