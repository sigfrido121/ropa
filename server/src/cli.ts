#!/usr/bin/env bun
import { basename } from "node:path";
import {
  addGarment,
  ensurePlace,
  findPlaceByName,
  findUser,
  listGarments,
  listPlaces,
  listUsers,
  movePlace,
  openStore,
  placePath,
  saveImage,
  stats,
} from "./store";
import { parseNote } from "./parse";

type Args = { _: string[]; flags: Record<string, string | boolean> };

function parseArgs(argv: string[]): Args {
  const flags: Record<string, string | boolean> = {};
  const _: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) { _.push(a); continue; }
    const [k, v] = a.slice(2).split("=");
    if (v !== undefined) flags[k] = v;
    else {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) { flags[k] = next; i++; }
      else flags[k] = true;
    }
  }
  return { _, flags };
}
function flag(flags: Record<string, string | boolean>, key: string): string | null {
  const v = flags[key]; return typeof v === "string" ? v : null;
}
function usage(): never {
  console.log(`ropa CLI
  bun server/src/cli.ts users
  bun server/src/cli.ts places
  bun server/src/cli.ts list
  bun server/src/cli.ts stats
  bun server/src/cli.ts add --note "camisa blanca paola bershka guardada en el segundo cajon" --photo ./foto.jpg
  bun server/src/cli.ts move-place --place "Mochila" --to "Segunda residencia"`);
  process.exit(1);
}

async function main() {
  const { _, flags } = parseArgs(process.argv.slice(2));
  const cmd = _[0];
  if (!cmd || flags.help) usage();
  const store = openStore();
  const db = store.db;

  if (cmd === "users") { for (const u of listUsers(db)) console.log(`${u.id}\t${u.name}`); return; }
  if (cmd === "places") { for (const p of listPlaces(db)) console.log(`${p.id}\t${p.name}\t${p.kind}\t${placePath(db, p.id)}`); return; }
  if (cmd === "stats") { console.log(JSON.stringify(stats(db), null, 2)); return; }
  if (cmd === "list") {
    const rows = listGarments(db);
    if (!rows.length) return console.log("No hay prendas.");
    for (const g of rows) console.log(`${g.id}\t${g.owner_name ?? "Sin asignar"}\t${g.name}\t${placePath(db, g.place_id)}\t${g.note}${g.image_path ? `\t📷 ${basename(g.image_path)}` : ""}`);
    return;
  }
  if (cmd === "move-place") {
    const placeName = flag(flags, "place"); const toName = flag(flags, "to");
    if (!placeName || !toName) throw new Error("--place y --to son requeridos");
    const place = findPlaceByName(db, placeName); const to = findPlaceByName(db, toName);
    if (!place) throw new Error(`No existe el lugar: ${placeName}`);
    if (!to) throw new Error(`No existe el destino: ${toName}`);
    movePlace(db, place.id, to.id);
    console.log(`OK\t${place.name}\t-> ${placePath(db, place.id)}`);
    return;
  }
  if (cmd === "add") {
    const note = flag(flags, "note") ?? "";
    const photo = flag(flags, "photo");
    const ownerFlag = flag(flags, "owner");
    const placeFlag = flag(flags, "place");
    const nameFlag = flag(flags, "name");
    const categoryFlag = flag(flags, "category");
    const parsed = parseNote(note || nameFlag || "", listUsers(db).map((u) => u.name), listPlaces(db).map((p) => p.name));
    const owner = ownerFlag ? findUser(db, ownerFlag) : parsed.ownerName ? findUser(db, parsed.ownerName) : null;
    if (ownerFlag && !owner) throw new Error(`No existe la persona: ${ownerFlag}`);

    let place = null as ReturnType<typeof findPlaceByName>;
    const placeName = placeFlag ?? parsed.placeName;
    if (placeName) {
      const parts = placeName.split(">").map((s) => s.trim()).filter(Boolean);
      const leaf = parts[parts.length - 1] ?? placeName;
      place = findPlaceByName(db, leaf);
      if (!place) {
        const parent = parts.length > 1 ? findPlaceByName(db, parts[0]) : findPlaceByName(db, "Casa");
        place = ensurePlace(db, leaf, "moveable", parent?.id ?? null);
      }
    }
    let imagePath: string | null = null;
    if (photo) {
      const file = Bun.file(photo);
      if (!(await file.exists())) throw new Error(`No existe la foto: ${photo}`);
      imagePath = saveImage(store.imagesDir, photo, new Uint8Array(await file.arrayBuffer()));
    }
    const garment = addGarment(db, { name: nameFlag ?? parsed.itemName ?? "Prenda", category: (categoryFlag as any) ?? parsed.category, state: "clean", note, ownerId: owner?.id ?? null, placeId: place?.id ?? null, imagePath });
    console.log(`OK\t${garment.id}`);
    console.log(`persona\t${owner?.name ?? "Sin asignar"}`);
    console.log(`lugar\t${placePath(db, garment.place_id)}`);
    console.log(`prenda\t${garment.name}`);
    console.log(`nota\t${garment.note}`);
    if (imagePath) console.log(`foto\t${imagePath}`);
    return;
  }
  usage();
}
main().catch((err) => { console.error(`Error: ${err instanceof Error ? err.message : String(err)}`); process.exit(1); });
