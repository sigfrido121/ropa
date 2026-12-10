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

## Deploy

Vive en **https://ropa.elchuloflaco.org** y se sirve desde el VPS por el túnel de Cloudflare
que ya usa el resto del servidor — sin puertos abiertos ni certificados que renovar.

```bash
bun run build && ./deploy/deploy.sh
```

`deploy/deploy.sh` sincroniza `dist/` y `deploy/` a `vps:/home/ubuntu/projects/ropa` y
levanta el contenedor `ropa-web` (nginx en la red `ngnx-cloudflare_internal`).

Si estás trabajando **en el VPS** (el repo vive en `/home/ubuntu/ropa`), el build es local y
el deploy también:

```bash
bun run build && HOST=local ./deploy/deploy.sh
```

Para que el túnel lo publique hubo que agregar una sola regla en
`/mnt/server/cloudflared/config.yml`:

```yaml
  - hostname: ropa.elchuloflaco.org
    service: http://ropa-web:80
```

y reiniciar `docker restart cloudflared`. El DNS se creó con
`cloudflared tunnel --origincert /etc/cloudflared/cert.pem route dns <tunnel-id> ropa.elchuloflaco.org`.

## Verificación de la Fase 0

- [x] Compila sin errores de TypeScript.
- [x] Sin overflow horizontal en 390 y en 834 (medido con Playwright).
- [x] Service worker activo; recarga **sin red** y la app sigue abriendo (probado contra el dominio real).
- [x] Título grande que colapsa, barra translúcida al scrollear, contenido pasando por debajo de la tab bar.
- [ ] Agregada a la pantalla de inicio: abre sin barra de Safari y respeta el notch. **Requiere el iPhone.**

Para el último punto: abrir `https://ropa.elchuloflaco.org` en Safari, botón Compartir →
*Agregar a pantalla de inicio*. Tiene que abrir sin barra de Safari y sin el botón de recargar.

## Convenciones

- Textos de UI en español; identificadores y comentarios en inglés.
- Colores y radios salen de los tokens de `src/index.css` (`--color-surface`, `--color-label-2`, …). Ningún hex suelto en los componentes.
- Medidas en pt de iOS: 17 el cuerpo, 34 el título grande, 44 la barra de navegación, 49 la tab bar.
