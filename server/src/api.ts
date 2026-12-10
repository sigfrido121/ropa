import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { extname, join } from "node:path";
import {
  addGarment,
  deleteGarment,
  deletePlace,
  ensurePlace,
  findPlaceByName,
  findUser,
  getGarment,
  listGarments,
  listPlaces,
  listUsers,
  markWorn,
  moveGarment,
  movePlace,
  openStore,
  placePath,
  recordEvent,
  saveImageResized,
  stats,
  updateGarment,
  updatePlace,
} from "./store";

const store = openStore();
const db = store.db;
const app = new Hono();

app.use("/api/*", cors());

app.get("/api/health", (c) => c.json({ ok: true }));

app.get("/api/users", (c) => c.json(listUsers(db)));
app.get("/api/places", (c) => c.json(listPlaces(db).map((p) => ({ ...p, path: placePath(db, p.id) }))));

app.post("/api/places", async (c) => {
  const body = await c.req.json();
  const place = ensurePlace(db, body.name, body.kind ?? "moveable", body.parent_id ?? null);
  if (body.name && place.name !== body.name) updatePlace(db, place.id, { name: body.name, kind: body.kind, parent_id: body.parent_id ?? null });
  else updatePlace(db, place.id, { kind: body.kind ?? place.kind, parent_id: body.parent_id ?? null });
  recordEvent(db, { kind: "place_created", note: place.name, meta: { placeId: place.id } });
  return c.json({ ...place, path: placePath(db, place.id) });
});

app.patch("/api/places/:id", async (c) => {
  const body = await c.req.json();
  const place = updatePlace(db, c.req.param("id"), body);
  return c.json({ ...place, path: placePath(db, place.id) });
});

app.post("/api/places/:id/move", async (c) => {
  const body = await c.req.json();
  const place = movePlace(db, c.req.param("id"), body.parent_id ?? null);
  return c.json({ ...place, path: placePath(db, place.id) });
});

app.delete("/api/places/:id", (c) => {
  deletePlace(db, c.req.param("id"));
  return c.json({ ok: true });
});

app.get("/api/garments", (c) => {
  const q = (c.req.query("q") ?? "").trim().toLowerCase();
  let rows = listGarments(db).map((g) => ({ ...g, place_path: placePath(db, g.place_id) }));
  if (q) rows = rows.filter((g) => `${g.name} ${g.note} ${g.description ?? ""} ${g.owner_name ?? ""} ${g.place_name ?? ""} ${g.place_path} ${g.category} ${g.state}`.toLowerCase().includes(q));
  return c.json(rows);
});

app.get("/api/garments/:id", (c) => {
  const g = getGarment(db, c.req.param("id"));
  if (!g) return c.json({ error: "not_found" }, 404);
  return c.json({ ...g, place_path: placePath(db, g.place_id) });
});

app.post("/api/garments", async (c) => {
  const form = await c.req.formData();
  const name = String(form.get("name") ?? "").trim();
  if (!name) return c.json({ error: "name_required" }, 400);
  const note = String(form.get("note") ?? "");
  const description = String(form.get("description") ?? "");
  const ownerName = String(form.get("owner") ?? form.get("owner_name") ?? "");
  const ownerIdField = String(form.get("owner_id") ?? "");
  const owner = ownerIdField ? (findUser(db, ownerIdField) ?? null) : ownerName ? findUser(db, ownerName) : null;
  const placeIdField = String(form.get("place_id") ?? "");
  const placeName = String(form.get("place") ?? form.get("place_name") ?? "");
  let place = placeIdField ? (listPlaces(db).find(p => p.id === placeIdField) ?? null) : null;
  if (!place && placeName) {
    const parts = placeName.split(">").map(s => s.trim()).filter(Boolean);
    const leaf = parts[parts.length - 1] ?? placeName;
    place = findPlaceByName(db, leaf) ?? ensurePlace(db, leaf, "moveable", findPlaceByName(db, "Casa")?.id ?? null);
  }
  let imagePath: string | null = null;
  const photo = form.get("photo");
  if (photo instanceof File && photo.size > 0) {
    const bytes = new Uint8Array(await photo.arrayBuffer());
    imagePath = await saveImageResized(store.imagesDir, photo.name || "photo.jpg", bytes);
  }
  const garment = addGarment(db, {
    name,
    category: (String(form.get("category") ?? "top") as any),
    state: (String(form.get("state") ?? "clean") as any),
    note,
    description,
    ownerId: owner?.id ?? (ownerIdField || null),
    placeId: place?.id ?? (placeIdField || null),
    imagePath,
  });
  return c.json(getGarment(db, garment.id));
});

app.patch("/api/garments/:id", async (c) => {
  const body = await c.req.json();
  const g = updateGarment(db, c.req.param("id"), body);
  return c.json({ ...g, place_path: placePath(db, g.place_id) });
});

app.post("/api/garments/:id/move", async (c) => {
  const body = await c.req.json();
  const g = moveGarment(db, c.req.param("id"), body.place_id ?? null);
  return c.json({ ...g, place_path: placePath(db, g.place_id) });
});

app.post("/api/garments/:id/worn", (c) => {
  const g = markWorn(db, c.req.param("id"));
  return c.json({ ...g, place_path: placePath(db, g.place_id) });
});

app.delete("/api/garments/:id", (c) => {
  deleteGarment(db, c.req.param("id"));
  return c.json({ ok: true });
});

app.get("/api/stats", (c) => c.json(stats(db)));

// Export JSON for backup / external analysis
app.get("/api/export", (c) => {
  return c.json({
    exported_at: new Date().toISOString(),
    users: listUsers(db),
    places: listPlaces(db).map((p) => ({ ...p, path: placePath(db, p.id) })),
    garments: listGarments(db).map((g) => ({ ...g, place_path: placePath(db, g.place_id) })),
    stats: stats(db),
  });
});

// AI autofill: uses Google Gemini (set GEMINI_API_KEY). Model configurable via GEMINI_MODEL.
app.post("/api/ai/parse", async (c) => {
  const body = await c.req.json().catch(() => ({} as any));
  const text = String(body?.text ?? "").trim();
  if (!text) return c.json({ error: "text_required" }, 400);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return c.json({ error: "missing_gemini_api_key", message: "Configurar GEMINI_API_KEY en el servidor." }, 501);

  // Default to a low-cost/fast model suitable for structured extraction.
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash-lite";
  const prompt = `Extraé información de esta descripción de prenda y respondé SOLO JSON válido (sin markdown).
Campos: name (string corto), owner (Alex|Paola|""), category (top|bottom|dress|outerwear|shoes|accessory), place (string), state (clean|dirty|washing|probablyDirty|dryCleaner|lent), note (string).
Si falta algo, dejalo vacío o elegí lo más probable.
Descripción: ${JSON.stringify(text)}`;

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    return c.json({ error: "gemini_error", detail: err.slice(0, 500) }, 502);
  }
  const data = await res.json() as any;
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  let parsed: any = {};
  try { parsed = JSON.parse(raw); } catch { parsed = { raw }; }
  return c.json({ ok: true, model, parsed });
});

app.post("/api/events", async (c) => {
  const body = await c.req.json();
  recordEvent(db, { kind: body.kind, note: body.note ?? null, meta: body.meta });
  return c.json({ ok: true });
});

// Serve stored images
app.get("/images/:name", async (c) => {
  const name = c.req.param("name").replace(/[^a-zA-Z0-9._-]/g, "");
  const file = Bun.file(join(store.imagesDir, name));
  if (!(await file.exists())) return c.notFound();
  const ext = extname(name).toLowerCase();
  const type = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return new Response(file, { headers: { "content-type": type, "cache-control": "public, max-age=31536000, immutable" } });
});

const port = Number(process.env.PORT || 3000);
console.log(`ropa-api listening on :${port}`);
console.log(`db: ${store.dbPath}`);
export default { port, fetch: app.fetch };
