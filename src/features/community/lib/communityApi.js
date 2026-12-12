import { API_BASE_URL, apiFetch, authHeaders } from "@/constants/api";

const getJson = async (path, { auth = false } = {}) => {
  const res = await apiFetch(`${API_BASE_URL}${path}`, auth ? { headers: authHeaders() } : {});
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.success === false) throw new Error(body.message || "Request failed");
  return body.data;
};

export const fetchSpaces = () => getJson("/api/community/spaces");

export const fetchSpace = (id) => getJson(`/api/community/spaces/${encodeURIComponent(id)}`);

export const fetchMyCommunity = () => getJson("/api/community/me", { auth: true });

export const fetchMyPosts = () => getJson("/blogs/my-blogs", { auth: true });

export const fetchPeople = ({ q = "", space = "", page = 1 }) => {
  const params = new URLSearchParams({ page: String(page) });
  if (q) params.set("q", q);
  if (space) params.set("space", space);
  return getJson(`/api/community/people?${params}`, { auth: true });
};

export const fetchLeaderboard = async (by) => {
  if (by === "teams") {
    const data = await getJson("/api/teams/leaderboard", { auth: true });
    return data.rows.map((team) => ({
      rank: team.rank,
      id: team.evidencePath,
      name: team.name,
      detail: `${team.memberCount} members · ${team.mergedPrs} merged PRs`,
      value: team.score,
      isMe: team.isMine,
    }));
  }

  const rows = await getJson(`/api/community/leaderboard?by=${by}`, { auth: true });
  return rows.map((member) => ({
    rank: member.rank,
    id: member.id,
    name: member.name,
    username: member.username,
    picture: member.picture,
    detail: member.track ? `${member.track.title} · Layer ${member.layer}` : "No track yet",
    value: member.value,
    isMe: member.isMe,
  }));
};

export const setListing = async (listed) => {
  const res = await apiFetch(`${API_BASE_URL}/api/community/me/listing`, {
    method: "PUT",
    headers: { ...authHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ listed }),
  });
  if (!res.ok) throw new Error("Couldn't save your choice");
};
