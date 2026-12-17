import { API_BASE_URL, netFetch } from "@/constants/api";

export const sendContactMessage = async (form) => {
  const res = await netFetch(`${API_BASE_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(form),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.message ?? "Something went wrong.");
    err.status = res.status;
    err.field = body.field ?? null;
    throw err;
  }
};
