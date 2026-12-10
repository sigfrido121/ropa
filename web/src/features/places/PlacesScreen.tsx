import { useMemo, useState, type FormEvent } from "react";
import { api, imageUrl, type Garment, type Place } from "../../api";
import { GroupedList, Row } from "../../design/GroupedList";
import { PinIcon, PlusIcon } from "../../design/icons";

export function PlacesScreen({ places, garments, onRefresh }: { places: Place[]; garments: Garment[]; onRefresh: () => void }) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"fixed" | "moveable">("fixed");
  const [parentId, setParentId] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [destinationId, setDestinationId] = useState("");
  const [containerParentId, setContainerParentId] = useState("");

  const placeById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const childrenByParent = useMemo(() => {
    const map = new Map<string | null, Place[]>();
    for (const p of places) {
      const key = p.parent_id ?? null;
      const list = map.get(key) ?? [];
      list.push(p);
      map.set(key, list);
    }
    return map;
  }, [places]);
  const garmentsByPlace = useMemo(() => {
    const map = new Map<string, Garment[]>();
    for (const g of garments) {
      if (!g.place_id) continue;
      const list = map.get(g.place_id) ?? [];
      list.push(g);
      map.set(g.place_id, list);
    }
    return map;
  }, [garments]);

  const selectedPlace = selectedPlaceId ? placeById.get(selectedPlaceId) ?? null : null;
  const selectedChildren = selectedPlace ? (childrenByParent.get(selectedPlace.id) ?? []) : [];
  const selectedGarments = selectedPlace ? (garmentsByPlace.get(selectedPlace.id) ?? []) : [];

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.createPlace({ name, kind, parent_id: parentId || null });
      setName(""); setKind("fixed"); setParentId(""); setAdding(false); onRefresh();
    } finally { setSaving(false); }
  }

  async function handleMoveContainer(place: Place) {
    setSaving(true);
    try { await api.movePlace(place.id, containerParentId || null); setSelectedPlaceId(null); onRefresh(); }
    finally { setSaving(false); }
  }

  async function handleMoveContents(place: Place) {
    if (!destinationId) return;
    const ids = collectDescendantPlaceIds(place.id, places);
    const toMove = garments.filter((g) => g.place_id && ids.has(g.place_id));
    setSaving(true);
    try {
      await Promise.all(toMove.map((g) => api.moveGarment(g.id, destinationId)));
      setDestinationId(""); onRefresh();
    } finally { setSaving(false); }
  }

  async function handleDelete(place: Place) {
    if (!confirm(`¿Borrar "${place.name}"? Las prendas quedan sin lugar.`)) return;
    await api.deletePlace(place.id); setSelectedPlaceId(null); onRefresh();
  }

  return (
    <>
      <GroupedList footer="Tocá un lugar para ver qué tiene adentro. Mochila y maleta son contenedores y se pueden mover entre Casa y Segunda residencia.">
        {places.map((place, index, arr) => {
          const count = garmentsByPlace.get(place.id)?.length ?? 0;
          return (
            <Row key={place.id} title={place.name} subtitle={`${place.kind === "moveable" ? "Contenedor" : "Lugar fijo"} · ${count} prenda${count === 1 ? "" : "s"} · ${place.path}`}
              icon={<PinIcon className="h-[22px] w-[22px]" />}
              onClick={() => { setSelectedPlaceId((c) => c === place.id ? null : place.id); setDestinationId(""); setContainerParentId(place.parent_id ?? ""); }}
              last={index === arr.length - 1} />
          );
        })}
        {places.length === 0 ? <Row title="Sin lugares todavía" subtitle="Agregá uno para empezar" last /> : null}
      </GroupedList>

      {selectedPlace ? (
        <div className="mx-4 mb-6 space-y-4 rounded-[10px] bg-surface p-4">
          <div>
            <p className="text-[17px] font-semibold text-label">{selectedPlace.name}</p>
            <p className="text-[13px] text-label-2">{selectedPlace.path}</p>
            <p className="mt-1 text-[12px] text-label-3">{selectedGarments.length} prenda{selectedGarments.length === 1 ? "" : "s"} aquí · {selectedChildren.length} sub-lugar{selectedChildren.length === 1 ? "" : "es"}</p>
          </div>

          {selectedChildren.length > 0 ? (
            <div>
              <p className="mb-2 text-[13px] font-medium text-label-2">Dentro de este lugar</p>
              <div className="flex flex-wrap gap-2">
                {selectedChildren.map((c) => <span key={c.id} className="rounded-full bg-surface-2 px-3 py-1 text-[13px] text-label">{c.name}</span>)}
              </div>
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-[13px] font-medium text-label-2">Prendas acá ({selectedGarments.length})</p>
            {selectedGarments.length === 0 ? <p className="text-[15px] text-label-3">No hay prendas en este lugar.</p> : (
              <div className="space-y-2">
                {selectedGarments.map((g) => {
                  const photo = imageUrl(g.image_path);
                  return (
                    <div key={g.id} className="flex items-center gap-3">
                      <div className="h-10 w-10 overflow-hidden rounded-lg bg-surface-2">
                        {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] text-label">{g.name}</p>
                        <p className="truncate text-[12px] text-label-2">{g.owner_name ?? "Sin asignar"} · {g.note || "sin nota"}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {selectedPlace.kind === "moveable" ? (
            <label className="block">
              <span className="mb-2 block text-[13px] font-medium text-label-2">Mover este contenedor a</span>
              <div className="flex gap-2">
                <select value={containerParentId} onChange={(e) => setContainerParentId(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none">
                  <option value="">Sin lugar</option>
                  {places.filter((p) => p.id !== selectedPlace.id).map((p) => <option key={p.id} value={p.id}>{p.path}</option>)}
                </select>
                <button type="button" onClick={() => void handleMoveContainer(selectedPlace)} disabled={saving} className="min-h-[44px] rounded-xl bg-accent px-4 text-[15px] font-semibold text-white disabled:opacity-40">Mover</button>
              </div>
            </label>
          ) : null}

          <label className="block">
            <span className="mb-2 block text-[13px] font-medium text-label-2">Mover contenido a</span>
            <div className="flex gap-2">
              <select value={destinationId} onChange={(e) => setDestinationId(e.target.value)} className="min-w-0 flex-1 rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none">
                <option value="">Elegí un destino</option>
                {places.filter((p) => p.id !== selectedPlace.id).map((p) => <option key={p.id} value={p.id}>{p.path}</option>)}
              </select>
              <button type="button" onClick={() => void handleMoveContents(selectedPlace)} disabled={!destinationId || saving} className="min-h-[44px] rounded-xl bg-surface-2 px-4 text-[15px] font-semibold text-label disabled:opacity-40">Mover</button>
            </div>
          </label>

          <button type="button" onClick={() => void handleDelete(selectedPlace)} className="min-h-[44px] w-full rounded-xl px-4 text-[17px] font-medium text-red-400 active:opacity-60">Borrar lugar</button>
        </div>
      ) : null}

      <GroupedList><Row title="Nuevo lugar" icon={<PlusIcon className="h-[22px] w-[22px]" />} onClick={() => setAdding((v) => !v)} last /></GroupedList>

      {adding ? (
        <form onSubmit={handleAdd} className="mx-4 space-y-3 rounded-[10px] bg-surface p-4">
          <label className="block"><span className="mb-2 block text-[13px] font-medium text-label-2">Nombre</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Valija" className="w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none placeholder:text-label-3" autoCapitalize="sentences" /></label>
          <label className="block"><span className="mb-2 block text-[13px] font-medium text-label-2">Tipo</span>
            <select value={kind} onChange={(e) => setKind(e.target.value as "fixed" | "moveable")} className="w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none">
              <option value="fixed">Lugar fijo</option><option value="moveable">Contenedor</option>
            </select>
          </label>
          <label className="block"><span className="mb-2 block text-[13px] font-medium text-label-2">Dentro de (opcional)</span>
            <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none">
              <option value="">Ningún lugar</option>
              {places.map((p) => <option key={p.id} value={p.id}>{p.path}</option>)}
            </select>
          </label>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => setAdding(false)} className="min-h-[44px] flex-1 rounded-xl bg-surface-2 text-[17px] font-medium text-label">Cancelar</button>
            <button type="submit" disabled={saving || !name.trim()} className="min-h-[44px] flex-1 rounded-xl bg-accent text-[17px] font-semibold text-white disabled:opacity-40">{saving ? "Guardando…" : "Agregar"}</button>
          </div>
        </form>
      ) : null}
    </>
  );
}

function collectDescendantPlaceIds(placeId: string, places: Place[]): Set<string> {
  const result = new Set<string>([placeId]);
  const queue = [placeId];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const p of places) if (p.parent_id === cur && !result.has(p.id)) { result.add(p.id); queue.push(p.id); }
  }
  return result;
}
