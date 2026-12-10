import { useEffect, useState, type FormEvent } from "react";
import { api, type Place, type User } from "../../api";
import { resizeImageFile } from "../../lib/resizeImage";

type Props = { open: boolean; onClose: () => void; onSaved: () => void; places: Place[]; users: User[] };

const CATEGORIES = [
  ["top", "Parte de arriba"], ["bottom", "Parte de abajo"], ["dress", "Vestido"],
  ["outerwear", "Abrigo"], ["shoes", "Calzado"], ["accessory", "Accesorio"],
] as const;

export function AddGarmentSheet({ open, onClose, onSaved, places, users }: Props) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("top");
  const [state, setState] = useState("clean");
  const [placeId, setPlaceId] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [note, setNote] = useState("");
  const [desc, setDesc] = useState(""); // free description for future AI autofill
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [photoInfo, setPhotoInfo] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMsg, setAiMsg] = useState<string | null>(null);

  useEffect(() => { if (open && !placeId && places[0]) setPlaceId(places[0].id); }, [open, placeId, places]);
  useEffect(() => {
    if (!file) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(file); setPreviewUrl(url); return () => URL.revokeObjectURL(url);
  }, [file]);

  async function handleFileChange(f: File | null) {
    if (!f) { setFile(null); setPhotoInfo(null); return; }
    try {
      const resized = await resizeImageFile(f, { maxSize: 1600, quality: 0.82 });
      setFile(resized);
      const kb = Math.round(resized.size / 1024);
      const origKb = Math.round(f.size / 1024);
      setPhotoInfo(scaleLabel(origKb, kb));
    } catch {
      setFile(f);
      setPhotoInfo(null);
    }
  }

  function scaleLabel(origKb: number, kb: number) {
    if (origKb === kb) return `${kb} KB`;
    return `${origKb} KB → ${kb} KB`;
  }

  function reset() { setName(""); setCategory("top"); setState("clean"); setOwnerId(""); setNote(""); setFile(null); setError(null); setPhotoInfo(null); setDesc(""); setAiMsg(null); }

  async function handleAutofill() {
    setAiLoading(true); setAiMsg(null);
    try {
      const res = await fetch("/api/ai/parse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: desc }) });
      const data = await res.json();
      if (!res.ok) { setAiMsg(data?.message || "IA no disponible."); return; }
      const p = data.parsed || {};
      if (p.name) setName(String(p.name));
      if (p.category) setCategory(String(p.category));
      if (p.state) setState(String(p.state));
      if (p.note) setNote(String(p.note));
      if (p.owner) {
        const u = users.find((x) => x.name.toLowerCase() === String(p.owner).toLowerCase());
        if (u) setOwnerId(u.id);
      }
      if (p.place) {
        const pl = places.find((x) => x.name.toLowerCase() === String(p.place).toLowerCase() || x.path.toLowerCase().includes(String(p.place).toLowerCase()));
        if (pl) setPlaceId(pl.id);
      }
      setAiMsg("Sugerencias aplicadas.");
    } catch {
      setAiMsg("No se pudo contactar la IA.");
    } finally { setAiLoading(false); }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) { setError("Poné un nombre para reconocerla."); return; }
    setSaving(true); setError(null);
    try {
      await api.createGarment({ name, category, state, place_id: placeId, owner_id: ownerId, note, description: desc, photo: file });
      reset(); onSaved(); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : "No se pudo guardar."); }
    finally { setSaving(false); }
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button type="button" aria-label="Cerrar" className="absolute inset-0 bg-black/45" onClick={() => !saving && onClose()} />
      <div className="relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-[20px] bg-surface pb-[calc(env(safe-area-inset-bottom)+16px)] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b-[0.5px] border-hairline bg-surface/95 px-4 py-3 backdrop-blur-xl">
          <button type="button" className="text-[17px] text-accent" onClick={onClose} disabled={saving}>Cancelar</button>
          <span className="text-[17px] font-semibold">Nueva prenda</span>
          <button type="submit" form="add-garment-form" className="text-[17px] font-semibold text-accent disabled:opacity-40" disabled={saving}>{saving ? "Guardando…" : "Guardar"}</button>
        </div>

        <form id="add-garment-form" onSubmit={handleSubmit} className="space-y-5 px-4 pt-4">
          <div className="block">
            <span className="mb-2 block text-[13px] font-medium text-label-2">Foto</span>
            <div className="flex items-center gap-4">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl bg-surface-2">
                {previewUrl ? <img src={previewUrl} alt="" className="h-full w-full object-cover" /> : <span className="text-[13px] text-label-3">Sin foto</span>}
              </div>
              <div className="flex flex-col gap-2">
                <label className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-surface-2 px-4 text-[15px] font-medium text-accent active:opacity-60">
                  Tomar foto
                  <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)} />
                </label>
                <label className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-surface-2 px-4 text-[15px] font-medium text-accent active:opacity-60">
                  Elegir del dispositivo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)} />
                </label>
              </div>
            </div>
            {photoInfo ? <p className="mt-2 text-[12px] text-label-3">Foto optimizada: {photoInfo}</p> : null}
          </div>

          <Field label="Nombre"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Camisa blanca" className={inputCls} autoCapitalize="sentences" /></Field>
          <Field label="Descripción (opcional)">
            <textarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Ej: camisa blanca de Paola, Bershka, guardada en el segundo cajón" className={inputCls + " min-h-[84px] resize-y"} autoCapitalize="sentences" />
            <div className="mt-2 flex items-center gap-3">
              <button type="button" disabled={aiLoading || !desc.trim()} onClick={() => void handleAutofill()} className="min-h-[36px] rounded-lg bg-surface-2 px-3 text-[13px] font-medium text-accent disabled:opacity-40 active:opacity-70">
                {aiLoading ? "Analizando…" : "Autocompletar con IA"}
              </button>
              {aiMsg ? <span className="text-[12px] text-label-3">{aiMsg}</span> : null}
            </div>
            <p className="mt-2 text-[12px] leading-[16px] text-label-3">La IA usa esta descripción para sugerir nombre, persona, lugar y categoría. Podés corregir lo que quieras.</p>
          </Field>
          <Field label="Nota"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej. Bershka, segundo cajón" className={inputCls} autoCapitalize="sentences" /></Field>
          <Field label="Persona">
            <select value={ownerId} onChange={(e) => setOwnerId(e.target.value)} className={inputCls}>
              <option value="">Sin asignar</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Categoría">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
              {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Lugar">
            <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className={inputCls}>
              <option value="">Sin lugar</option>
              {places.map((p) => <option key={p.id} value={p.id}>{p.path}</option>)}
            </select>
          </Field>
          <Field label="Estado">
            <select value={state} onChange={(e) => setState(e.target.value)} className={inputCls}>
              <option value="clean">Limpia</option>
              <option value="dirty">Sucia</option>
              <option value="washing">Lavando</option>
            </select>
          </Field>
          {error ? <p className="text-[13px] text-red-400">{error}</p> : null}
          <p className="text-[13px] leading-[18px] text-label-2">La foto se guarda en el servidor (backup automático). También queda visible para Telegram/CLI.</p>
        </form>
      </div>
    </div>
  );
}

const inputCls = "w-full rounded-xl bg-surface-2 px-4 py-3 text-[17px] text-label outline-none placeholder:text-label-3";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-2 block text-[13px] font-medium text-label-2">{label}</span>{children}</label>;
}
