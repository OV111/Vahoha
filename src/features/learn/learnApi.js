import { API_BASE_URL, authHeaders, apiFetch } from "@/constants/api";

/** Challenge progress in the learner's active layer: { hasLayer, layerId, total, solved }. */
export const fetchLayerChallenges = async () => {
  const res = await apiFetch(`${API_BASE_URL}/api/challenges/readiness`, { headers: authHeaders() });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.data) throw new Error(json?.message ?? "Couldn't load your challenges.");
  return json.data;
};
