import { useMemo, useState } from "react";
import { imageUrl, type Garment, type Place, type User } from "../../api";
import { HangerIcon, PlusIcon } from "../../design/icons";
import { cn } from "../../lib/cn";
import { AddGarmentSheet } from "../add/AddGarmentSheet";
import { GarmentDetailSheet } from "./GarmentDetailSheet";

type Filter = "clean" | "all";
const FILTERS: Array<{ id: Filter; label: string }> = [{ id: "clean", label: "Limpias" }, { id: "all", label: "Todo" }];
const isClean = (s: string) => s === "clean";

type Group = { key: string; title: string; subtitle: string; items: Garment[] };

export function InventoryScreen({ garments, places, users, loading, error, onRefresh }: { garments: Garment[]; places: Place[]; users: User[]; loading: boolean; error: string | null; onRefresh: () => void }) {
  const [filter, setFilter] = useState<Filter>("clean");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Garment | null>(null);

  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = garments.filter((g) => {
      if (filter === "clean" && !isClean(g.state)) return false;
      if (!q) return true;
      return `${g.name} ${g.note} ${g.owner_name ?? ""} ${g.place_path ?? ""} ${g.category}`.toLowerCase().includes(q);
    });

    const byPlace = new Map<string, Garment[]>();
    const noPlace: Garment[] = [];
    for (const g of rows) {
      if (!g.place_id) { noPlace.push(g); continue; }
      const list = byPlace.get(g.place_id) ?? [];
      list.push(g);
      byPlace.set(g.place_id, list);
    }

    const result: Group[] = [];
    for (const place of places) {
      const items = byPlace.get(place.id);
      if (items?.length) result.push({ key: place.id, title: place.name, subtitle: place.path, items });
    }
    for (const [placeId, items] of byPlace) {
      if (placeById.has(placeId)) continue;
      result.push({ key: placeId, title: "Otro lugar", subtitle: "", items });
    }
    if (noPlace.length) result.push({ key: "__none__", title: "Sin lugar", subtitle: "Prendas sin ubicar", items: noPlace });
    return result;
  }, [garments, filter, query, places, placeById]);

  const totalVisible = groups.reduce((sum, g) => sum + g.items.length, 0);
  const selectedFresh = selected ? garments.find((g) => g.id === selected.id) ?? null : null;

  return (
    <div>
      <div className="px-4 pb-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nombre, nota o lugar" className="w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none placeholder:text-label-3" autoCapitalize="none" autoCorrect="off" spellCheck={false} type="search" />
      </div>

      <div className="mx-4 mb-5 flex rounded-[9px] bg-surface-2 p-[2px]">
        {FILTERS.map(({ id, label }) => (
          <button key={id} type="button" onClick={() => setFilter(id)} aria-pressed={filter === id}
            className={cn("flex-1 rounded-[7px] py-[6px] text-[13px] font-medium transition-colors duration-150", filter === id ? "bg-surface-3 text-label shadow-sm" : "text-label-2")}>
            {label}
          </button>
        ))}
      </div>

      {error ? <p className="px-4 pb-4 text-[13px] text-red-400">{error}</p> : null}
      {loading ? <p className="px-4 py-8 text-center text-label-2">Cargando…</p> : null}

      {!loading && totalVisible === 0 ? (
        <div className="px-8 pt-10 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-surface-2"><HangerIcon className="h-8 w-8 text-label-3" /></div>
          <p className="text-[17px] font-semibold text-label">{query.trim() ? "No hay resultados" : "Todavía no hay prendas"}</p>
          <p className="mt-2 text-[15px] leading-[20px] text-label-2">{query.trim() ? "Probá con otro nombre, nota o lugar." : "Cargá lo que tenés a mano. Con 10 prendas ya te sirve para ubicar cosas."}</p>
          {!query.trim() ? <button type="button" onClick={() => setAdding(true)} className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 text-[17px] font-semibold text-white active:opacity-70"><PlusIcon className="h-5 w-5" />Agregar prenda</button> : null}
        </div>
      ) : (
        <div className="space-y-6 pb-2">
          {groups.map((group) => (
            <section key={group.key}>
              <div className="flex items-baseline justify-between px-4 pb-2">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.01em] text-label">{group.title}</h2>
                  {group.subtitle && group.subtitle !== group.title ? <p className="text-[12px] text-label-2">{group.subtitle}</p> : null}
                </div>
                <span className="text-[13px] text-label-2">{group.items.length}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 px-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {group.items.map((garment) => <GarmentCard key={garment.id} garment={garment} onOpen={() => setSelected(garment)} />)}
              </div>
            </section>
          ))}
        </div>
      )}

      <button type="button" onClick={() => setAdding(true)} aria-label="Agregar prenda" className="fixed right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg active:opacity-80" style={{ bottom: "calc(env(safe-area-inset-bottom) + 76px)" }}>
        <PlusIcon className="h-7 w-7" />
      </button>

      <AddGarmentSheet open={adding} onClose={() => setAdding(false)} onSaved={onRefresh} places={places} users={users} />
      <GarmentDetailSheet garment={selectedFresh} places={places} onClose={() => setSelected(null)} onChanged={onRefresh} />
    </div>
  );
}

function GarmentCard({ garment, onOpen }: { garment: Garment; onOpen: () => void }) {
  const photo = imageUrl(garment.image_path);
  return (
    <button type="button" onClick={onOpen} className="overflow-hidden rounded-2xl border border-white/10 bg-surface/60 text-left active:opacity-80">
      <div className="flex aspect-[3/4] items-center justify-center bg-surface-2">
        {photo ? <img src={photo} alt={garment.name} loading="lazy" className="h-full w-full object-cover" /> : <HangerIcon className="h-8 w-8 text-label-3" />}
      </div>
      <div className="px-3 py-2">
        <p className="truncate text-[15px] font-medium text-label">{garment.name}</p>
        <p className="truncate text-[12px] text-label-2">{garment.owner_name ?? "Sin asignar"} · {stateLabel(garment.state)}</p>
      </div>
    </button>
  );
}

function stateLabel(state: string): string {
  switch (state) {
    case "clean": return "Limpia";
    case "probablyDirty": return "Prob. sucia";
    case "dirty": return "Sucia";
    case "washing": return "Lavando";
    case "dryCleaner": return "Tintorería";
    case "lent": return "Prestada";
    default: return state;
  }
}
