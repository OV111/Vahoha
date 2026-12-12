import { API_BASE_URL, authHeaders, apiFetch, netFetch } from "@/constants/api";

// `signal` lets the caller cancel a request that's no longer wanted (the user
// changed a filter mid-flight), so a slow old response can't overwrite a newer one.
export const fetchBlogs = async (page = 1, limit = 10, params = {}, { signal } = {}) => {
  const url = new URL(`${API_BASE_URL}/blogs`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("limit", String(limit));
  const { filter, sort, difficulty, readTime, category, layer, space, q } = params;
  if (filter && filter !== "All" && filter !== "Latest")
    url.searchParams.set("filter", filter);
  if (sort && sort !== "Newest") url.searchParams.set("sort", sort);
  if (difficulty) url.searchParams.set("difficulty", difficulty);
  if (readTime) url.searchParams.set("readTime", readTime);
  if (category) url.searchParams.set("category", category);
  if (layer) url.searchParams.set("layer", layer);
  if (space) url.searchParams.set("space", space);
  if (q) url.searchParams.set("q", q);
  const res = await apiFetch(url.toString(), { signal });
  if (!res.ok) throw new Error("Failed to fetch blogs");
  const data = await res.json();
  if (!data.success) throw new Error("Failed to fetch blogs");
  return { blogs: data.data, pagination: data.pagination };
};

export const fetchSavedIds = async () => {
  try {
    const res = await apiFetch(`${API_BASE_URL}/blogs/saved-ids`, {
      headers: authHeaders(),
    });
    const data = await res.json();
    return data.success ? new Set(data.ids) : new Set();
  } catch {
    return new Set();
  }
};

export const fetchLikedIds = async () => {
  try {
    const res = await apiFetch(`${API_BASE_URL}/blogs/liked-ids`, {
      headers: authHeaders(),
    });
    const data = await res.json();
    return data.success ? new Set(data.ids) : new Set();
  } catch {
    return new Set();
  }
};

export const fetchUserBlogs = async (userId, limit) => {
  const url = limit
    ? `${API_BASE_URL}/blogs/user/${userId}?limit=${limit}`
    : `${API_BASE_URL}/blogs/user/${userId}`;
  const res = await apiFetch(url);
  if (!res.ok) throw new Error("Failed to fetch user blogs");
  const data = await res.json();
  return data.data ?? [];
};

export const fetchFavourites = async () => {
  const res = await apiFetch(`${API_BASE_URL}/blogs/favourites`, {
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!data.success) throw new Error("Failed to fetch favourites");
  return data.data;
};

export const updateBlog = async (id, formData) => {
  const res = await apiFetch(`${API_BASE_URL}/blogs/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: formData,
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Failed to update blog");
  return data.data;
};

export const deleteBlog = async (id) => {
  const res = await apiFetch(`${API_BASE_URL}/blogs/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || "Failed to delete blog");
  return data;
};

export const createBlog = async (formData) => {
  const res = await apiFetch(`${API_BASE_URL}/blogs`, {
    method: "POST",
    headers: authHeaders(),
    body: formData,
  });
  if (!res.ok) throw new Error("Failed to create blog");
  return res.json();
};

export const fetchBlogById = async (id) => {
  const res = await apiFetch(`${API_BASE_URL}/blogs/id/${id}`, { headers: authHeaders() });
  const data = await res.json();
  if (!data.success) throw new Error("Blog not found");
  return data.data;
};

// Public read of a blog or a legacy post; throws with the HTTP status so callers can show "not found".
export const fetchPublicPost = async (type, id, { signal } = {}) => {
  const path = type === "blog" ? `blogs/id/${id}` : `posts/${id}`;
  const res = await netFetch(`${API_BASE_URL}/${path}`, { signal });
  if (!res.ok) {
    const err = new Error("Failed to fetch post");
    err.status = res.status;
    throw err;
  }
  const json = await res.json();
  return json.data ?? json;
};

const postBlogAction = async (id, action) => {
  const res = await apiFetch(`${API_BASE_URL}/blogs/${id}/${action}`, {
    method: "POST",
    headers: authHeaders(),
  });
  const data = await res.json();
  if (!data.success) throw new Error(`Failed to ${action} blog`);
  return data;
};

export const toggleBlogLike = (id) => postBlogAction(id, "like");

export const toggleBlogFavourite = (id) => postBlogAction(id, "favourite");
