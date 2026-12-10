# Closet AI — Plan de la versión web (PWA)

Segunda versión del producto: la misma app, en web, instalada en la pantalla de inicio del iPhone y el iPad. Gratis, sin caducidad, sin cuentas de Apple.

La versión nativa Swift queda en el repo como laboratorio (perfil de 7 días). Este documento rige la versión que se usa a diario.

---

## 1. Estrategia: un dominio, dos cascarones

| | PWA (ahora) | Swift (laboratorio) | Capacitor (puente, opcional) |
|---|---|---|---|
| Costo | $0 | $0 | $0 (firma 7 días) |
| Caduca | No | Sí, 7 días | Sí, 7 días |
| iPhone + iPad | Sí | Sí | Sí |
| Compartir | Link | Requiere $99 | Requiere $99 |
| Acceso a cámara nativa, share sheet, haptics | Parcial | Total | Total |
| Código | 100% del proyecto | ~100% distinto | **Reusa la web** |

La jugada útil: la PWA es el producto real. Si algún día se quiere "más nativo", **Capacitor envuelve esta misma web** en un shell iOS y gana cámara, share sheet y haptics sin reescribir. La versión Swift sirve para validar el modelo de datos, no para duplicar el producto.

Los datos y la semántica (`Place` jerárquico, `Garment`, log de eventos) son idénticos en ambos. Solo cambia la implementación.

---

## 2. Stack elegido

| Capa | Elección | Por qué |
|---|---|---|
| Runtime | **Bun 1.3** | Node/npm están rotos en esta máquina (dylib de `simdjson`). Bun funciona y cubre install + scripts. |
| Build | **Vite 7** | Rápido, estático, sin SSR. |
| UI | **React 19 + TypeScript** | Predecible para código generado y mantenido. |
| Estilos | **Tailwind CSS v4** | Velocidad de iteración sin CSS muerto. |
| Datos | **Dexie 4** (IndexedDB) | Transacciones, índices y migraciones versionadas. Sin backend. |
| Reactividad | **dexie-react-hooks** (`useLiveQuery`) | La UI se actualiza sola; no hace falta librería de estado para datos. |
| Estado de UI | **Zustand** | Solo navegación y estados efímeros. |
| Animación | **motion** | Sheets arrastrables y transiciones con física de spring. |
| PWA | **vite-plugin-pwa** (Workbox) | Service worker, manifest, precache del shell. |
| Export/backup | **fflate** | ZIP de JSON + imágenes en el cliente. |
| Deploy | **Cloudflare Pages** | Gratis, HTTPS, CDN, dominio propio. Requisito para service worker. |
| Test | **Vitest** + **Playwright (WebKit)** | WebKit es el motor real de Safari; no idéntico, pero lo más cercano sin dispositivo. |

### Descartados a propósito

| Opción | Motivo |
|---|---|
| Next.js / SSR | No hay SEO ni servidor. Solo peso. |
| Ionic | Su look iOS es de hace 4 versiones; agrega dependencia de framework de UI. |
| SQLite WASM + OPFS | Correcto pero innecesario a esta escala. Dexie gana en simplicidad. |
| Supabase / backend ahora | El sync llega con el VPS, no antes. |
| React Native / Expo | No es web; el build nativo vuelve al problema del $99. |

---

## 3. Modelo de datos (Dexie)

```ts
db.version(1).stores({
  places:   'id, parentId, kind, name',
  garments: 'id, placeId, state, category, name, updatedAt, createdAt',
  events:   'id, garmentId, kind, at',
  images:   'id, garmentId, size',   // thumb | preview | master
  meta:     'key'
})
```

Reglas heredadas de la versión nativa, por los mismos motivos:

- **Metadatos livianos, blobs aparte.** La grilla consulta `garments`; las imágenes viven en `images` y se cargan solo cuando se ven.
- **`Place.parentId` jerárquico.** Mover un contenedor mueve a sus descendientes. El cálculo de "está dentro de X" recorre la cadena de `parentId`.
- **`events` es append-only**, con nombres de lugar snapshotados (no `placeId`), para que borrar un lugar no borre la historia.
- **`updatedAt` en todo** desde el día uno: es lo que permite sync por last-write-wins cuando entre el VPS.
- **Migraciones con `db.version(2)`**, nunca editando la v1.

### Imágenes

- Al importar: se genera `thumb` (300px, JPEG 0.8) y `preview` (1024px), ambas dibujadas en canvas.
- Se guarda **JPEG, no WebP**: la codificación WebP en canvas no es confiable en Safari.
- La foto original se descarta o se guarda como `master` según espacio; no hace falta para nada del producto.

---

## 4. Sentirse nativa: la checklist real

Esto es lo que separa "una web" de "una app". No es estética, es comportamiento.

**Instalación y shell**
- `manifest` con `display: standalone`, íconos 180/192/512 y `apple-touch-icon` 180×180.
- `viewport-fit=cover` + `env(safe-area-inset-*)` en las cuatro barras.
- `black-translucent` en la barra de estado para que el contenido pase por detrás.
- `overscroll-behavior: none` — sin rebote del documento ni pull-to-refresh accidental.
- `height: 100dvh`, nunca `100vh`.

**Háptica visual (no hay haptics reales en iOS web)**
- `-webkit-tap-highlight-color: transparent`.
- `touch-action: manipulation` — sin zoom por doble tap.
- `user-select: none` en chrome, `auto` en inputs.
- Inputs con `font-size: 16px` mínimo, o Safari hace zoom al enfocar.

**Sensación iOS**
- Fuente `-apple-system` (SF, gratis y exacta).
- Barra superior con `backdrop-filter: saturate(180%) blur(20px)` + borde inferior de 0.5px.
- Large title que colapsa al scroll.
- Tab bar inferior con targets de 44pt.
- Sheet modal con drag-to-dismiss (motion).
- Push/pop con `document.startViewTransition` y fallback a transición CSS.
- Edge-swipe para volver (a implementar; es lo que más "nativo" se siente).

**Performance**
- Grilla con `content-visibility: auto` y `loading="lazy"` sobre los thumbs.
- Nunca cargar `master` en la grilla.
- `navigator.storage.persist()` al instalar.

---

## 5. Estructura

```
web/
  src/
    app/          shell, router de pila, tab bar
    design/       primitivas iOS (NavBar, Sheet, List, Segmented, Button)
    db/           dexie schema, migraciones, repositorios
    features/
      inventory/  grilla + filtros
      places/     lugares y contenedores
      add/        alta con cámara + thumbnails
      move/       mover en batch + undo
      backup/     export/import zip
    lib/          imaging (canvas), nav store, hooks
  public/         manifest, íconos, splash
  vite.config.ts
```

---

## 6. Fases

| # | Entrega | Punto de control |
|---|---|---|
| 0 | Shell instalable: nav + tabs + barras con blur + safe areas | Se agrega al inicio, abre **sin barra de Safari** y se ve como app |
| 1 | Dexie + alta con foto + thumbnails | 10 prendas cargadas; cerrar y reabrir las conserva |
| 2 | Inventario agrupado por lugar + filtro "limpio" | Encontrar una prenda por color en <5s |
| 3 | Mover contenedores en batch + undo | Mover la mochila reubica sus prendas |
| 4 | Export/import ZIP | Borrar todo y restaurar desde el backup |
| 5 | Deploy en Cloudflare Pages + instalación real | Una semana de uso en el iPhone sin abrir una maleta |
| 6 | (Después) PocketBase en el VPS | iPhone y iPad con la misma data |

Regla: no pasar de fase sin el punto de control anterior.

---

## 7. Riesgos

| Riesgo | Mitigación |
|---|---|
| **Evicción por falta de espacio** (el cap de 7 días NO aplica a apps instaladas, pero la presión de disco sí) | `storage.persist()` + export ZIP accesible desde Ajustes |
| Sin haptics, sin widgets, sin Shortcuts | Aceptado. Es el precio de gratis. |
| Teclado de iOS rompe footers fijos | Layout con `dvh` + scroll interno, nunca `fixed` al teclado |
| 60+ blobs en memoria | Solo thumbs en grilla, `preview` bajo demanda |
| Safari descarta el service worker si se abre en pestaña | Educar: usar siempre desde el ícono |
| Playwright WebKit ≠ Safari real | Primera validación siempre en el iPhone físico |

---

## 8. VPS después (no ahora)

Cuando el sync sea necesario: **PocketBase** (un binario, SQLite, auth, file storage y realtime) detrás de Caddy en el VPS.

- Sync por `updatedAt` (last-write-wins). Para una app personal es suficiente y no requiere CRDTs.
- Las imágenes se suben como archivos de PocketBase; la DB local sigue siendo la fuente de lectura.
- Sin backend en el MVP: el export/import cubre el backup y el traslado manual.

---

## 9. Definición de terminado

- [ ] Instalada en el iPhone y en el iPad, abre sin barra de navegador.
- [ ] 20 prendas reales cargadas con foto.
- [ ] 3 lugares: casa, segunda residencia, mochila.
- [ ] Mover la mochila reubica sus prendas en 2 taps.
- [ ] Export/import funciona.
- [ ] Una semana de uso sin abrir una maleta ni revisar un placard.

---

## 10. Entorno verificado

- Bun 1.3.11 funciona.
- **Node/npm están rotos**: `libsimdjson.29.dylib` faltante por un upgrade roto de Homebrew. Si hiciera falta Node, `brew reinstall simdjson node`.
- La versión Swift vive en `Ropa/`; la web en `web/`. Mismo repo.
