import type { GarmentCategory } from "./store";
import { normalize } from "./store";

export type ParsedNote = {
  ownerName: string | null;
  placeName: string | null;
  category: GarmentCategory;
  itemName: string;
  note: string;
};

const CATEGORY_RULES: Array<[GarmentCategory, RegExp]> = [
  ["shoes", /\b(zapatilla|zapatillas|zapato|zapatos|bota|botas|sandalia|sandalias|ojota|ojotas)\b/],
  ["bottom", /\b(pantalon|pantalones|jean|jeans|short|shorts|pollera|polleras|falda|faldas|jogger|jogging)\b/],
  ["outerwear", /\b(campera|camperas|buzo|buzos|abrigo|abrigos|saco|sacos|tapado|tapados|hoodie)\b/],
  ["dress", /\b(vestido|vestidos|mono|monos)\b/],
  ["accessory", /\b(cinturon|cinturones|cartera|carteras|gorra|gorras|bufanda|bufandas|mochila|bolso|bolsos|maleta|valija)\b/],
  ["top", /\b(remera|remeras|camisa|camisas|musculosa|musculosas|top|tops|blusa|blusas|sweater|sueter)\b/],
];

const STOPWORDS = new Set([
  "en","el","la","los","las","de","del","mi","una","un","que","esta","estan",
  "guardada","guardado","queda","poner","pone",
]);

export function detectCategory(text: string): GarmentCategory {
  const n = normalize(text);
  for (const [category, re] of CATEGORY_RULES) {
    if (re.test(n)) return category;
  }
  return "top";
}

function titleize(s: string): string {
  return s.split(" ").filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function detectPlace(text: string, knownPlaces: string[]): string | null {
  const n = normalize(text);
  const sortedPlaces = [...knownPlaces].sort((a, b) => b.length - a.length);
  for (const place of sortedPlaces) {
    if (n.includes(normalize(place))) return place;
  }
  const m = n.match(/\b((?:primer|segundo|tercer|cuarto|quinto)\s+cajon(?:\s+[a-z0-9]+)?)\b/);
  if (m) return titleize(m[1]);
  const m2 = n.match(/\b(cajon\s+(?:de\s+)?[a-z0-9]+)\b/);
  if (m2) return titleize(m2[1]);
  const m3 = n.match(/\b(placard|ropero|armario)\b/);
  if (m3) return titleize(m3[1]);
  return null;
}

export function parseNote(raw: string, knownOwners: string[], knownPlaces: string[]): ParsedNote {
  const note = raw.trim().replace(/\s+/g, " ");
  const n = normalize(note);

  let ownerName: string | null = null;
  for (const owner of knownOwners) {
    if (n.includes(normalize(owner))) {
      ownerName = owner;
      break;
    }
  }

  const placeName = detectPlace(note, knownPlaces);
  const category = detectCategory(note);

  let name = n;
  if (ownerName) name = name.replace(normalize(ownerName), " ");
  if (placeName) name = name.replace(normalize(placeName), " ");
  name = name.split(" ").filter((w) => w && !STOPWORDS.has(w)).join(" ").trim();

  const itemName = (name || note).slice(0, 60).trim();
  const titled = itemName.charAt(0).toUpperCase() + itemName.slice(1);
  return { ownerName, placeName, category, itemName: titled, note };
}
