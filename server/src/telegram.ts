import { mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  addGarment, ensurePlace, findPlaceByName, findUser, listGarments, listPlaces, listUsers,
  movePlace, openStore, placePath, saveImage,
} from "./store";
import { parseNote } from "./parse";

type TgUpdate = { update_id: number; message?: TgMessage; };
type TgMessage = {
  message_id: number; chat: { id: number }; text?: string; caption?: string;
  voice?: { file_id: string; file_unique_id: string };
  photo?: Array<{ file_id: string; file_unique_id: string }>;
};

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) { console.error("Falta TELEGRAM_BOT_TOKEN."); process.exit(1); }
const api = `https://api.telegram.org/bot${token}`;
const store = openStore();
const db = store.db;
const tmpDir = join(store.dataDir, "tmp");
mkdirSync(tmpDir, { recursive: true });
const allow = (process.env.TELEGRAM_ALLOWED_CHAT_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const allowed = (chatId: number) => allow.length === 0 || allow.includes(String(chatId));

async function tg(method: string, body: unknown): Promise<any> {
  const res = await fetch(`${api}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!json.ok) throw new Error(`${method}: ${JSON.stringify(json)}`);
  return json.result;
}
async function send(chatId: number, text: string) { await tg("sendMessage", { chat_id: chatId, text }); }

async function downloadFile(fileId: string, destName: string): Promise<string> {
  const file = await tg("getFile", { file_id: fileId });
  const res = await fetch(`https://api.telegram.org/file/bot${token}/${file.file_path}`);
  if (!res.ok) throw new Error(`No pude descargar archivo de Telegram (${res.status})`);
  const full = join(tmpDir, destName);
  await Bun.write(full, new Uint8Array(await res.arrayBuffer()));
  return full;
}

async function transcribeWithWhisper(filePath: string): Promise<string> {
  const proc = Bun.spawn(["whisper", filePath, "--model", "small", "--language", "es", "--output_format", "txt", "--output_dir", tmpDir], { stdout: "pipe", stderr: "pipe" });
  const code = await proc.exited;
  if (code !== 0) throw new Error(`whisper falló: ${(await new Response(proc.stderr).text()).slice(0, 200)}`);
  return (await Bun.file(filePath.replace(/\.[^.]+$/, ".txt")).text()).trim();
}

async function handleAdd(chatId: number, note: string, photoFileId?: string) {
  const parsed = parseNote(note, listUsers(db).map((u) => u.name), listPlaces(db).map((p) => p.name));
  const owner = parsed.ownerName ? findUser(db, parsed.ownerName) : null;
  let place = parsed.placeName ? findPlaceByName(db, parsed.placeName) : null;
  if (parsed.placeName && !place) place = ensurePlace(db, parsed.placeName, "moveable", findPlaceByName(db, "Casa")?.id ?? null);
  let imagePath: string | null = null;
  if (photoFileId) {
    const tmp = await downloadFile(photoFileId, `tg-${Date.now()}.jpg`);
    imagePath = saveImage(store.imagesDir, tmp, new Uint8Array(await Bun.file(tmp).arrayBuffer()));
  }
  const garment = addGarment(db, { name: parsed.itemName || "Prenda", category: parsed.category, state: "clean", note, ownerId: owner?.id ?? null, placeId: place?.id ?? null, imagePath });
  await send(chatId, ["Guardado ✅", `Prenda: ${garment.name}`, `Persona: ${owner?.name ?? "Sin asignar"}`, `Lugar: ${placePath(db, garment.place_id)}`, `Nota: ${garment.note || "-"}`, imagePath ? "Foto: guardada" : "Foto: (sin foto)"].join("\n"));
}

async function handleMessage(msg: TgMessage) {
  const chatId = msg.chat.id;
  if (!allowed(chatId)) return send(chatId, "Este bot es privado.");
  const text = (msg.text ?? msg.caption ?? "").trim();

  if (text.startsWith("/start") || text.startsWith("/ayuda")) {
    return send(chatId, ["Ropa bot", "", "Mandá foto + nota:", '"camisa blanca paola bershka guardada en el segundo cajon"', "", "Comandos:", "/usuarios /lugares /lista", "/mover Mochila > Segunda residencia"].join("\n"));
  }
  if (text.startsWith("/usuarios")) return send(chatId, listUsers(db).map((u) => `- ${u.name}`).join("\n") || "Sin usuarios");
  if (text.startsWith("/lugares")) return send(chatId, listPlaces(db).map((p) => `- ${p.name} (${p.kind}) · ${placePath(db, p.id)}`).join("\n") || "Sin lugares");
  if (text.startsWith("/lista")) {
    const rows = listGarments(db).slice(0, 20);
    return send(chatId, rows.length ? rows.map((g) => `- ${g.name} · ${g.owner_name ?? "Sin asignar"} · ${placePath(db, g.place_id)}`).join("\n") : "No hay prendas.");
  }
  if (text.startsWith("/mover")) {
    const body = text.replace(/^\/mover(@\S+)?\s*/i, "").trim();
    const [rawPlace, rawTo] = body.split(">").map((s) => s.trim());
    const place = rawPlace ? findPlaceByName(db, rawPlace) : null;
    const to = rawTo ? findPlaceByName(db, rawTo) : null;
    if (!place || !to) return send(chatId, "Uso: /mover Mochila > Segunda residencia");
    movePlace(db, place.id, to.id);
    return send(chatId, `Listo ✅ ${place.name} ahora está en ${placePath(db, place.id)}.`);
  }
  if (msg.voice) {
    await send(chatId, "Recibí la nota de voz. Transcribiendo…");
    try {
      const ogg = await downloadFile(msg.voice.file_id, `voice-${msg.voice.file_unique_id}.ogg`);
      const note = await transcribeWithWhisper(ogg);
      if (!note) return send(chatId, "No pude sacar texto de la nota de voz.");
      return handleAdd(chatId, note, msg.photo?.at(-1)?.file_id);
    } catch (err) {
      return send(chatId, `No pude transcribir la nota de voz. Mandame texto + foto. (${err instanceof Error ? err.message : "error"})`);
    }
  }
  const photo = msg.photo?.at(-1);
  if (photo) {
    if (!text) return send(chatId, "Recibí la foto. Mandame también la nota.");
    return handleAdd(chatId, text, photo.file_id);
  }
  if (text && !text.startsWith("/")) return handleAdd(chatId, text);
}

async function main() {
  console.log("Ropa Telegram bot escuchando...");
  let offset = 0;
  while (true) {
    try {
      const updates = (await tg("getUpdates", { offset, timeout: 30, allowed_updates: ["message"] })) as TgUpdate[];
      for (const up of updates) { offset = up.update_id + 1; if (up.message) await handleMessage(up.message); }
    } catch (err) {
      console.error("poll error:", err);
      await Bun.sleep(2000);
    }
  }
}
main();
