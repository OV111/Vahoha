import { useCallback, useEffect, useState } from "react";
import { topicLoader } from "@/features/learn/content/topics";

/**
 * `status` is "none" (no topic page for this lesson) | "loading" | "ready" | "error".
 * A 404 from the API counts as "none": the lesson exists in the roadmap but its
 * topic isn't in the database yet, so the learner gets the summary, not an error.
 */
export default function useTopic(trackId, layer, slug) {
  const key = `${trackId}/${layer?.id}/${slug}`;
  const load = topicLoader(layer, slug);
  const [state, setState] = useState({ key: null, status: "loading", topic: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!load) return;
    let ignore = false;
    load()
      .then((topic) => !ignore && setState({ key, status: "ready", topic }))
      .catch((err) => !ignore && setState({ key, status: err?.status === 404 ? "none" : "error", topic: null }));
    return () => {
      ignore = true;
    };
  }, [key, load, attempt]);

  const retry = useCallback(() => {
    setState({ key: null, status: "loading", topic: null });
    setAttempt((n) => n + 1);
  }, []);

  if (!load) return { status: "none", topic: null, retry };
  return state.key === key ? { ...state, retry } : { status: "loading", topic: null, retry };
}
