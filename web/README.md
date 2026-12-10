# Ropa — versión web (PWA)

La app de todos los días: se agrega a la pantalla de inicio del iPhone y del iPad, abre sin barra de Safari y **no caduca**. Plan completo en [`../docs/PLAN-WEB.md`](../docs/PLAN-WEB.md).

## Estado: Fase 0 — armazón

- Shell instalable con tab bar, barras translúcidas y safe areas.
- **Todavía no hay datos.** La base local (Dexie) entra en la Fase 1.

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
bun scripts/shots.ts                            # capturas emulando iPhone y iPad
```

`scripts/shots.ts` usa el Chrome ya instalado (`channel: "chrome"`), así que no descarga navegadores. Sirve para ver el layout, no reemplaza la prueba en el iPhone real.

## Verificación de la Fase 0

- [x] Compila sin errores de TypeScript.
- [x] Sin overflow horizontal en 390 y en 834 (medido con Playwright).
- [x] Service worker activo; recarga **sin red** y la app sigue abriendo.
- [x] Título grande que colapsa, barra translúcida al scrollear, contenido pasando por debajo de la tab bar.
- [ ] Agregada a la pantalla de inicio: abre sin barra de Safari y respeta el notch. **Requiere el iPhone.**

## Convenciones

- Textos de UI en español; identificadores y comentarios en inglés.
- Colores y radios salen de los tokens de `src/index.css` (`--color-surface`, `--color-label-2`, …). Ningún hex suelto en los componentes.
- Medidas en pt de iOS: 17 el cuerpo, 34 el título grande, 44 la barra de navegación, 49 la tab bar.
