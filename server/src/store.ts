import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

export type PlaceKind = "fixed" | "moveable";
export type GarmentCategory = "top" | "bottom" | "dress" | "outerwear" | "shoes" | "accessory";
export type GarmentState = "clean" | "probablyDirty" | "dirty" | "washing" | "dryCleaner" | "lent";
export type EventKind = "created" | "moved" | "worn" | "washed" | "deleted";

export type User = { id: string; name: string; created_at: number };
export type Place = { id: string; name: string; kind: PlaceKind; parent_id: string | null; created_at: number; updated_at: number };
export type Garment = {
  id: string; name: string; category: GarmentCategory; state: GarmentState; note: string; description: string;
  owner_id: string | null; place_id: string | null; image_path: string | null;
  wears_since_wash: number; wears_before_wash: number; created_at: number; updated_at: number;
};
export type GarmentRow = Garment & { owner_name: string | null; place_name: string | null };

const ROOT = join(import.meta.dir, "../..");
const DATA_DIR = process.env.ROPA_DATA_DIR || join(ROOT, "data");
const DB_PATH = join(DATA_DIR, "ropa.sqlite");
const IMAGES_DIR = join(DATA_DIR, "images");
const BACKUPS_DIR = join(DATA_DIR, "backups");

export function openStore() {
  mkdirSync(DATA_DIR, { recursive: true });
  mkdirSync(IMAGES_DIR, { recursive: true });
  mkdirSync(BACKUPS_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS places (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK(kind IN ('fixed','moveable')),
      parent_id TEXT REFERENCES places(id) ON DELETE SET NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS garments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      state TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      place_id TEXT REFERENCES places(id) ON DELETE SET NULL,
      image_path TEXT,
      wears_since_wash INTEGER NOT NULL DEFAULT 0,
      wears_before_wash INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      id TEXT PRIMARY KEY,
      garment_id TEXT,
      kind TEXT NOT NULL,
      at INTEGER NOT NULL,
      from_place_name TEXT,
      to_place_name TEXT,
      note TEXT,
      meta_json TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_events_at ON events(at DESC);
    CREATE INDEX IF NOT EXISTS idx_garments_place ON garments(place_id);
    CREATE INDEX IF NOT EXISTS idx_garments_owner ON garments(owner_id);
  `);
  // lightweight migrations
  ensureColumn(db, "garments", "wears_since_wash", "INTEGER NOT NULL DEFAULT 0");
  ensureColumn(db, "garments", "wears_before_wash", "INTEGER NOT NULL DEFAULT 1");
  ensureColumn(db, "garments", "description", "TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, "events", "meta_json", "TEXT");
  seed(db);
  return { db, dbPath: DB_PATH, imagesDir: IMAGES_DIR, backupsDir: BACKUPS_DIR, dataDir: DATA_DIR, root: ROOT };
}

function ensureColumn(db: Database, table: string, column: string, ddl: string) {
  const cols = db.query(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
}

function now() { return Date.now(); }
function id(prefix: string) { return `${prefix}_${crypto.randomUUID().slice(0, 8)}`; }

function seed(db: Database) {
  const t = now();
  const upsertUser = db.query("INSERT OR IGNORE INTO users (id, name, created_at) VALUES (?, ?, ?)");
  upsertUser.run("alex", "Alex", t);
  upsertUser.run("paola", "Paola", t);

  const getPlace = db.query("SELECT id FROM places WHERE id = ?");
  const insertPlace = db.query("INSERT INTO places (id, name, kind, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)");
  const defaults: Array<[string, string, PlaceKind, string | null]> = [
    ["home", "Casa", "fixed", null],
    ["second-home", "Segunda residencia", "fixed", null],
    ["backpack", "Mochila", "moveable", "home"],
    ["suitcase-small", "Maleta pequeña", "moveable", "home"],
  ];
  for (const [pid, name, kind, parent] of defaults) {
    if (!getPlace.get(pid)) insertPlace.run(pid, name, kind, parent, t, t);
  }
}

export function listUsers(db: Database): User[] {
  return db.query("SELECT id, name, created_at FROM users ORDER BY name").all() as User[];
}
export function listPlaces(db: Database): Place[] {
  return db.query("SELECT id, name, kind, parent_id, created_at, updated_at FROM places ORDER BY name").all() as Place[];
}
export function getPlaceById(db: Database, placeId: string): Place | null {
  return (db.query("SELECT id, name, kind, parent_id, created_at, updated_at FROM places WHERE id = ?").get(placeId) as Place | null) ?? null;
}
export function findUser(db: Database, name: string): User | null {
  const n = name.trim().toLowerCase();
  return (db.query("SELECT id, name, created_at FROM users WHERE lower(name) = ? OR lower(id) = ? LIMIT 1").get(n, n) as User | null) ?? null;
}
export function findPlaceByName(db: Database, name: string): Place | null {
  const n = normalize(name);
  return listPlaces(db).find((p) => normalize(p.name) === n) ?? null;
}
export function ensurePlace(db: Database, name: string, kind: PlaceKind = "moveable", parentId: string | null = null): Place {
  const existing = findPlaceByName(db, name);
  if (existing) return existing;
  const t = now();
  const place: Place = { id: id("place"), name: name.trim(), kind, parent_id: parentId, created_at: t, updated_at: t };
  db.query("INSERT INTO places (id, name, kind, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)").run(place.id, place.name, place.kind, place.parent_id, t, t);
  return place;
}
export function updatePlace(db: Database, placeId: string, patch: { name?: string; kind?: PlaceKind; parent_id?: string | null }) {
  const place = getPlaceById(db, placeId);
  if (!place) throw new Error(`No existe el lugar: ${placeId}`);
  if (patch.parent_id !== undefined) {
    if (patch.parent_id === placeId) throw new Error("Un lugar no puede estar dentro de sí mismo.");
    if (patch.parent_id && isDescendant(db, patch.parent_id, placeId)) throw new Error("No podés mover un lugar dentro de su propio contenido.");
  }
  const next = { name: patch.name?.trim() || place.name, kind: patch.kind ?? place.kind, parent_id: patch.parent_id !== undefined ? patch.parent_id : place.parent_id };
  db.query("UPDATE places SET name=?, kind=?, parent_id=?, updated_at=? WHERE id=?").run(next.name, next.kind, next.parent_id, now(), placeId);
  return getPlaceById(db, placeId)!;
}
export function movePlace(db: Database, placeId: string, newParentId: string | null): Place {
  return updatePlace(db, placeId, { parent_id: newParentId });
}
export function deletePlace(db: Database, placeId: string) {
  const place = getPlaceById(db, placeId);
  if (!place) return;
  const descendants = getDescendantPlaceIds(db, placeId);
  const t = now();
  const tx = db.transaction(() => {
    for (const p of listPlaces(db)) {
      if (p.parent_id && descendants.has(p.parent_id) && !descendants.has(p.id)) {
        db.query("UPDATE places SET parent_id=?, updated_at=? WHERE id=?").run(place.parent_id, t, p.id);
      }
    }
    for (const g of listGarments(db)) {
      if (g.place_id && descendants.has(g.place_id)) {
        db.query("UPDATE garments SET place_id=NULL, updated_at=? WHERE id=?").run(t, g.id);
      }
    }
    for (const idToDelete of descendants) db.query("DELETE FROM places WHERE id=?").run(idToDelete);
  });
  tx();
}

function isDescendant(db: Database, candidateId: string, ancestorId: string): boolean {
  let current: string | null = candidateId;
  const seen = new Set<string>();
  while (current) {
    if (current === ancestorId) return true;
    if (seen.has(current)) return false;
    seen.add(current);
    current = getPlaceById(db, current)?.parent_id ?? null;
  }
  return false;
}
export function getDescendantPlaceIds(db: Database, placeId: string): Set<string> {
  const result = new Set<string>([placeId]);
  const all = listPlaces(db);
  const queue = [placeId];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const p of all) {
      if (p.parent_id === cur && !result.has(p.id)) { result.add(p.id); queue.push(p.id); }
    }
  }
  return result;
}

export function listGarments(db: Database): GarmentRow[] {
  return db.query(
    `SELECT g.*, u.name as owner_name, p.name as place_name
     FROM garments g LEFT JOIN users u ON u.id=g.owner_id LEFT JOIN places p ON p.id=g.place_id
     ORDER BY g.created_at DESC`
  ).all() as GarmentRow[];
}
export function getGarment(db: Database, id: string): GarmentRow | null {
  return (db.query(
    `SELECT g.*, u.name as owner_name, p.name as place_name
     FROM garments g LEFT JOIN users u ON u.id=g.owner_id LEFT JOIN places p ON p.id=g.place_id
     WHERE g.id=?`
  ).get(id) as GarmentRow | null) ?? null;
}

export function addGarment(db: Database, input: {
  name: string; category: GarmentCategory; state: GarmentState; note?: string; description?: string;
  ownerId?: string | null; placeId?: string | null; imagePath?: string | null;
}): Garment {
  const t = now();
  const garment: Garment = {
    id: id("g"), name: input.name.trim(), category: input.category, state: input.state,
    note: (input.note ?? "").trim(), description: (input.description ?? "").trim(),
    owner_id: input.ownerId ?? null, place_id: input.placeId ?? null,
    image_path: input.imagePath ?? null, wears_since_wash: 0, wears_before_wash: 1, created_at: t, updated_at: t,
  };
  db.query(
    `INSERT INTO garments (id,name,category,state,note,description,owner_id,place_id,image_path,wears_since_wash,wears_before_wash,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(garment.id, garment.name, garment.category, garment.state, garment.note, garment.description, garment.owner_id, garment.place_id, garment.image_path, 0, 1, t, t);
  recordEvent(db, { garment_id: garment.id, kind: "created", note: garment.note || null, to_place_name: garment.place_id ? placePath(db, garment.place_id) : null });
  return garment;
}

export function updateGarment(db: Database, garmentId: string, patch: Partial<{ name: string; category: GarmentCategory; state: GarmentState; note: string; description: string; owner_id: string | null; place_id: string | null; image_path: string | null }>) {
  const g = getGarment(db, garmentId);
  if (!g) throw new Error(`No existe la prenda: ${garmentId}`);
  const t = now();
  const next = {
    name: patch.name?.trim() ?? g.name,
    category: patch.category ?? g.category,
    state: patch.state ?? g.state,
    note: patch.note?.trim() ?? g.note,
    description: patch.description?.trim() ?? g.description,
    owner_id: patch.owner_id !== undefined ? patch.owner_id : g.owner_id,
    place_id: patch.place_id !== undefined ? patch.place_id : g.place_id,
    image_path: patch.image_path !== undefined ? patch.image_path : g.image_path,
    wears_since_wash: g.wears_since_wash,
  };
  if (patch.state === "clean") next.wears_since_wash = 0;
  if (patch.place_id !== undefined && patch.place_id !== g.place_id) {
    recordEvent(db, { garment_id: garmentId, kind: "moved", from_place_name: g.place_id ? placePath(db, g.place_id) : null, to_place_name: patch.place_id ? placePath(db, patch.place_id) : null });
  }
  if (patch.state === "clean" && g.state !== "clean") {
    recordEvent(db, { garment_id: garmentId, kind: "washed" });
  }
  db.query(`UPDATE garments SET name=?,category=?,state=?,note=?,description=?,owner_id=?,place_id=?,image_path=?,wears_since_wash=?,updated_at=? WHERE id=?`)
    .run(next.name, next.category, next.state, next.note, next.description, next.owner_id, next.place_id, next.image_path, next.wears_since_wash, t, garmentId);
  return getGarment(db, garmentId)!;
}

export function moveGarment(db: Database, garmentId: string, toPlaceId: string | null): GarmentRow {
  return updateGarment(db, garmentId, { place_id: toPlaceId });
}

export function markWorn(db: Database, garmentId: string): GarmentRow {
  const g = getGarment(db, garmentId);
  if (!g) throw new Error(`No existe la prenda: ${garmentId}`);
  const t = now();
  const wears = g.wears_since_wash + 1;
  const state: GarmentState = wears >= g.wears_before_wash && g.state === "clean" ? "probablyDirty" : g.state;
  db.query("UPDATE garments SET wears_since_wash=?, state=?, updated_at=? WHERE id=?").run(wears, state, t, garmentId);
  recordEvent(db, { garment_id: garmentId, kind: "worn" });
  return getGarment(db, garmentId)!;
}

export function deleteGarment(db: Database, garmentId: string) {
  const g = getGarment(db, garmentId);
  if (!g) return;
  recordEvent(db, { garment_id: garmentId, kind: "deleted", note: g.name });
  db.query("DELETE FROM garments WHERE id=?").run(garmentId);
}

export function recordEvent(db: Database, input: { garment_id?: string | null; kind: EventKind | "search" | "place_created"; note?: string | null; from_place_name?: string | null; to_place_name?: string | null; meta?: unknown }) {
  db.query("INSERT INTO events (id,garment_id,kind,at,from_place_name,to_place_name,note,meta_json) VALUES (?,?,?,?,?,?,?,?)")
    .run(id("e"), input.garment_id ?? null, input.kind, now(), input.from_place_name ?? null, input.to_place_name ?? null, input.note ?? null, input.meta ? JSON.stringify(input.meta) : null);
}

export function placePath(db: Database, placeId: string | null): string {
  if (!placeId) return "Sin lugar";
  const parts: string[] = [];
  let current: string | null = placeId;
  const seen = new Set<string>();
  while (current) {
    if (seen.has(current)) break;
    seen.add(current);
    const place = getPlaceById(db, current);
    if (!place) break;
    parts.unshift(place.name);
    current = place.parent_id;
  }
  return parts.join(" / ") || "Sin lugar";
}

export function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

export function saveImage(imagesDir: string, sourcePath: string, bytes: Uint8Array): string {
  const ext = (sourcePath.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const full = join(imagesDir, name);
  mkdirSync(imagesDir, { recursive: true });
  require("node:fs").writeFileSync(full, bytes);
  return full;
}

export async function saveImageResized(imagesDir: string, sourcePath: string, bytes: Uint8Array): Promise<string> {
  // Server-side safety net: resize/compress with ffmpeg if available.
  mkdirSync(imagesDir, { recursive: true });
  const base = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const tmpIn = join(imagesDir, `${base}.in`);
  const tmpOut = join(imagesDir, `${base}.jpg`);
  try {
    await Bun.write(tmpIn, bytes);
    const proc = Bun.spawn([
      "ffmpeg", "-y", "-i", tmpIn,
      "-vf", "scale='min(1600,iw)':'min(1600,ih)':force_original_aspect_ratio=decrease",
      "-q:v", "4",
      tmpOut,
    ], { stdout: "ignore", stderr: "ignore" });
    const code = await proc.exited;
    if (code === 0 && (await Bun.file(tmpOut).exists())) {
      try { require("node:fs").unlinkSync(tmpIn); } catch {}
      return tmpOut;
    }
    // fallback: save original
    try { require("node:fs").unlinkSync(tmpOut); } catch {}
    try { require("node:fs").unlinkSync(tmpIn); } catch {}
    return saveImage(imagesDir, sourcePath, bytes);
  } catch {
    try { require("node:fs").unlinkSync(tmpIn); } catch {}
    try { require("node:fs").unlinkSync(tmpOut); } catch {}
    return saveImage(imagesDir, sourcePath, bytes);
  }
}

export function stats(db: Database) {
  const totalGarments = (db.query("SELECT COUNT(*) as c FROM garments").get() as any).c as number;
  const byOwner = db.query(`SELECT COALESCE(u.name,'Sin asignar') as name, COUNT(*) as count FROM garments g LEFT JOIN users u ON u.id=g.owner_id GROUP BY name ORDER BY count DESC`).all();
  const byPlace = db.query(`SELECT COALESCE(p.name,'Sin lugar') as name, COUNT(*) as count FROM garments g LEFT JOIN places p ON p.id=g.place_id GROUP BY name ORDER BY count DESC`).all();
  const byState = db.query(`SELECT state as name, COUNT(*) as count FROM garments GROUP BY state ORDER BY count DESC`).all();
  const byCategory = db.query(`SELECT category as name, COUNT(*) as count FROM garments GROUP BY category ORDER BY count DESC`).all();
  const recentMoves = db.query(`SELECT at, from_place_name, to_place_name, note FROM events WHERE kind='moved' ORDER BY at DESC LIMIT 20`).all();
  const mostWorn = db.query(`SELECT g.name, u.name as owner_name, g.wears_since_wash FROM garments g LEFT JOIN users u ON u.id=g.owner_id ORDER BY g.wears_since_wash DESC, g.updated_at DESC LIMIT 10`).all();
  const stale = db.query(`SELECT g.name, u.name as owner_name, p.name as place_name, g.updated_at FROM garments g LEFT JOIN users u ON u.id=g.owner_id LEFT JOIN places p ON p.id=g.place_id ORDER BY g.updated_at ASC LIMIT 10`).all();
  const events7d = (db.query("SELECT COUNT(*) as c FROM events WHERE at > ?").get(Date.now() - 7*24*3600*1000) as any).c as number;
  return { totalGarments, byOwner, byPlace, byState, byCategory, recentMoves, mostWorn, stale, events7d };
}

export const paths = { ROOT, DATA_DIR, DB_PATH, IMAGES_DIR, BACKUPS_DIR };
