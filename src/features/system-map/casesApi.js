import { API_BASE_URL, authHeaders, apiFetch } from "@/constants/api";

const BASE = `${API_BASE_URL}/api/system-maps`;

async function call(path, { method = "GET", body } = {}, fallback) {
  let res;
  try {
    res = await apiFetch(`${BASE}${path}`, {
      method,
      headers: { ...authHeaders(), ...(body ? { "Content-Type": "application/json" } : {}) },
      credentials: "include",
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection.");
  }
  const json = await res.json().catch(() => null);
  if (res.ok && json?.success) return json.data;
  const err = new Error(json?.message ?? fallback);
  err.status = res.status;
  throw err;
}

export const casesKey = (mapId) => `system-map-cases:${mapId}`;

export const fetchCases = (mapId) => call(`/${mapId}/cases`, {}, "Couldn't load cases for your map.");

export const startCase = (mapId, caseId) =>
  call(`/${mapId}/cases`, { method: "POST", body: caseId ? { caseId } : {} }, "Couldn't start a case. Try again.");

export const chooseOption = (runId, optionId) =>
  call(`/case-runs/${runId}/choices`, { method: "POST", body: { optionId } }, "Couldn't save your choice. Try again.");
