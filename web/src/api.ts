export type Place = { id: string; name: string; kind: "fixed" | "moveable"; parent_id: string | null; path: string };
export type User = { id: string; name: string };
export type Garment = {
  id: string; name: string; category: string; state: string; note: string; description: string;
  owner_id: string | null; owner_name: string | null; place_id: string | null; place_name: string | null;
  place_path: string; image_path: string | null; wears_since_wash: number; created_at: number; updated_at: number;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { ...(init?.headers || {}) } });
  if (!res.ok) throw new Error(await res.text().catch(() => `HTTP ${res.status}`));
  return (await res.json()) as T;
}

export const api = {
  users: () => request<User[]>("/api/users"),
  places: () => request<Place[]>("/api/places"),
  garments: (q = "") => request<Garment[]>(`/api/garments${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  createPlace: (body: { name: string; kind: "fixed" | "moveable"; parent_id: string | null }) =>
    request<Place>("/api/places", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  movePlace: (id: string, parent_id: string | null) =>
    request<Place>(`/api/places/${id}/move`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ parent_id }) }),
  deletePlace: (id: string) => request<{ ok: true }>(`/api/places/${id}`, { method: "DELETE" }),
  createGarment: async (input: { name: string; note: string; description?: string; owner_id: string; place_id: string; category: string; state: string; photo?: File | null }) => {
    const fd = new FormData();
    fd.set("name", input.name);
    fd.set("note", input.note);
    fd.set("description", input.description ?? "");
    fd.set("owner_id", input.owner_id);
    fd.set("place_id", input.place_id);
    fd.set("category", input.category);
    fd.set("state", input.state);
    if (input.photo) fd.set("photo", input.photo);
    const res = await fetch("/api/garments", { method: "POST", body: fd });
    if (!res.ok) throw new Error(await res.text().catch(() => `HTTP ${res.status}`));
    return (await res.json()) as Garment;
  },
  moveGarment: (id: string, place_id: string | null) =>
    request<Garment>(`/api/garments/${id}/move`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ place_id }) }),
  wornGarment: (id: string) => request<Garment>(`/api/garments/${id}/worn`, { method: "POST" }),
  patchGarment: (id: string, body: Partial<Pick<Garment, "state" | "name" | "note">>) =>
    request<Garment>(`/api/garments/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
  deleteGarment: (id: string) => request<{ ok: true }>(`/api/garments/${id}`, { method: "DELETE" }),
  stats: () => request<any>("/api/stats"),
};

export function imageUrl(imagePath: string | null): string | null {
  if (!imagePath) return null;
  const name = imagePath.split("/").pop();
  return name ? `/images/${name}` : null;
}
