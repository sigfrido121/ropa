import { useState } from "react";
import { api, imageUrl, type Garment, type Place } from "../../api";

type Props = { garment: Garment | null; places: Place[]; onClose: () => void; onChanged: () => void };

const STATES = [
  ["clean", "Limpia"], ["probablyDirty", "Probablemente sucia"], ["dirty", "Sucia"],
  ["washing", "Lavando"], ["dryCleaner", "Tintorería"], ["lent", "Prestada"],
] as const;

export function GarmentDetailSheet({ garment, places, onClose, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  if (!garment) return null;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try { await action(); onChanged(); } finally { setBusy(false); }
  }

  async function handleDelete() {
    if (!garment || !confirm(`¿Borrar "${garment.name}"?`)) return;
    await run(async () => { await api.deleteGarment(garment.id); onClose(); });
  }

  const photo = imageUrl(garment.image_path);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-[20px] bg-surface pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b-[0.5px] border-hairline bg-surface/95 px-4 py-3 backdrop-blur-xl">
          <button type="button" className="text-[17px] text-accent" onClick={onClose}>Cerrar</button>
          <span className="text-[17px] font-semibold">Prenda</span>
          <div className="w-[52px]" />
        </div>

        <div className="space-y-5 px-4 pt-4">
          <div className="overflow-hidden rounded-2xl bg-surface-2">
            {photo ? <img src={photo} alt={garment.name} className="aspect-[4/5] w-full object-cover" /> : <div className="flex aspect-[4/5] items-center justify-center text-label-3">Sin foto</div>}
          </div>

          <div>
            <h2 className="text-[28px] font-bold tracking-[-0.02em] text-label">{garment.name}</h2>
            <p className="mt-1 text-[15px] text-label-2">{garment.owner_name ?? "Sin asignar"} · {garment.place_path || "Sin lugar"}</p>
            {garment.description ? <p className="mt-2 text-[15px] text-label">{garment.description}</p> : null}
            {garment.note && garment.note !== garment.description ? <p className="mt-1 text-[13px] text-label-2">{garment.note}</p> : null}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" disabled={busy} onClick={() => run(() => api.wornGarment(garment.id).then(() => undefined))} className="min-h-[48px] rounded-xl bg-accent px-4 text-[17px] font-semibold text-white disabled:opacity-40 active:opacity-70">La usé</button>
            <button type="button" disabled={busy} onClick={() => run(() => api.patchGarment(garment.id, { state: "clean" }).then(() => undefined))} className="min-h-[48px] rounded-xl bg-surface-2 px-4 text-[17px] font-semibold text-label disabled:opacity-40 active:opacity-70">Está limpia</button>
          </div>

          <label className="block">
            <span className="mb-2 block text-[13px] font-medium text-label-2">Lugar</span>
            <select value={garment.place_id ?? ""} disabled={busy} onChange={(e) => run(() => api.moveGarment(garment.id, e.target.value || null).then(() => undefined))} className="w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none">
              <option value="">Sin lugar</option>
              {places.map((p) => <option key={p.id} value={p.id}>{p.path}</option>)}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-[13px] font-medium text-label-2">Estado</span>
            <select value={garment.state} disabled={busy} onChange={(e) => run(() => api.patchGarment(garment.id, { state: e.target.value }).then(() => undefined))} className="w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none">
              {STATES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>

          <div className="rounded-xl bg-surface-2 px-4 py-3 text-[15px] text-label-2">Usos desde el último lavado: <span className="font-medium text-label">{garment.wears_since_wash}</span></div>

          <button type="button" disabled={busy} onClick={() => void handleDelete()} className="min-h-[44px] w-full rounded-xl px-4 text-[17px] font-medium text-red-400 active:opacity-60 disabled:opacity-40">Borrar prenda</button>
        </div>
      </div>
    </div>
  );
}
