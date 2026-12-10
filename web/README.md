# Ropa — versión web (PWA)

La app de todos los días: se agrega a la pantalla de inicio del iPhone y del iPad, abre sin barra de Safari y **no caduca**. Plan completo en [`../docs/PLAN-WEB.md`](../docs/PLAN-WEB.md).

## Estado: Fase 1/2 — base local + uso diario

- Shell instalable con tab bar, barras translúcidas y safe areas.
- Base local con Dexie (IndexedDB): `places`, `garments`, `events`, `images`, `meta`.
- Seed inicial: Casa, Segunda residencia, Mochila.
- Alta de prenda con foto (thumb + preview en JPEG), categoría, estado y lugar.
- Armario agrupado por lugar, con búsqueda y filtro Limpias/Todo.
- Detalle de prenda: mover de lugar, marcar “La usé”, marcar limpia, cambiar estado, borrar.
- Lugares listados desde la base y alta de nuevos lugares/contenedores.
- Sin backend, sin sync. Todo queda en el dispositivo.

## Correr

```bash
bun install
bun run dev        # http://localhost:5173
```

Node está roto en esta máquina (`libsimdjson`), por eso los scripts llaman a `bun --bun` explícitamente. Si algún día se arregla Node (`brew reinstall simdjson node`), los scripts siguen funcionando.

## Build y verificación

```bash
bun run build                                  # tsc --noEmit + vite build
python3 -m http.server 4173 --directory dist    # sirve el build
```

`scripts/shots.ts` usa Chrome instalado en el sistema (`channel: "chrome"`). En este entorno no está disponible, así que no reemplaza la prueba en dispositivo real.

## Deploy

Vive en **https://ropa.elchuloflaco.org** y se sirve desde el VPS por el túnel de Cloudflare.

```bash
bun run build && ./deploy/deploy.sh
```

## Verificación pendiente (dispositivo real)

- [ ] Cerrar y reabrir la app: las prendas siguen ahí.
- [ ] Agregar 10 prendas reales con foto.
- [ ] Mover una prenda entre lugares y confirmar que aparece en el grupo correcto.
- [ ] Marcar “La usé” y ver el cambio de estado/contador.
- [ ] Agregada a la pantalla de inicio: abre sin barra de Safari y respeta el notch.

## Convenciones

- Textos de UI en español; identificadores y comentarios en inglés.
- Colores y radios salen de los tokens de `src/index.css` (`--color-surface`, `--color-label-2`, …). Ningún hex suelto en los componentes.
- Medidas en pt de iOS: 17 el cuerpo, 34 el título grande, 44 la barra de navegación, 49 la tab bar.
