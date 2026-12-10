# Ropa

App para saber **qué ropa tenés y dónde está** (Casa, Segunda residencia, mochila, valija, cajones). Hecha para usarse en el día a día desde el iPhone/iPad como PWA.

## Estructura

```
ropa/
  web/        PWA (React + Vite + Tailwind)
  server/     API + CLI + bot de Telegram (Bun + SQLite)
  scripts/    utilidades (backup)
  docs/       planes
  data/       runtime local (NO se commitea): DB, fotos, backups
```

## Qué hace

- Inventario por lugar (agrupado), con búsqueda y filtro Limpias/Todo.
- Alta de prenda con **foto desde cámara o desde el dispositivo** (se reescala antes de guardar).
- Campo de **descripción opcional** para futuro autocompletado con IA.
- Personas: Alex y Paola.
- Contenedores movibles: Mochila / Maleta pequeña (se pueden mover entre Casa y Segunda residencia).
- Detalle: mover, “La usé”, marcar limpia, cambiar estado, borrar.
- Backup real en servidor: SQLite + imágenes en `data/`.
- CLI y bot de Telegram que guardan en la misma base que la web.

## Correr en local

```bash
# API
cd server
bun install
bun src/api.ts   # http://localhost:3000

# Web (en otra terminal)
cd web
bun install
bun run dev      # http://localhost:5173
```

La web usa `/api`, así que en dev conviene servir web y api detrás del mismo origen (o configurar proxy). En producción nginx rutea `/api` y `/images` al server.

## Deploy (VPS + Cloudflare tunnel)

```bash
cd web
bun run build && HOST=local ./deploy/deploy.sh
```

## CLI

```bash
bun server/src/cli.ts add --note "camisa blanca paola bershka guardada en el segundo cajon" --photo ./foto.jpg
bun server/src/cli.ts list
bun server/src/cli.ts move-place --place "Mochila" --to "Segunda residencia"
```

## Bot Telegram

```bash
export TELEGRAM_BOT_TOKEN="..."
export TELEGRAM_ALLOWED_CHAT_IDS="123456789"   # opcional
bun server/src/telegram.ts
```

## IA (autocompletar desde descripción)

Endpoint: `POST /api/ai/parse` (usa Google Gemini).

Variables:
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (default: `gemini-2.0-flash-lite`)

Modelo recomendado por defecto: **`gemini-2.0-flash-lite`** (bajo costo / rápido, suficiente para extraer campos estructurados desde una descripción corta). Es el “más bajo” razonable para este propósito (JSON simple desde texto). Si tu cuenta tiene disponible una variante lite más nueva/barata (p. ej. `gemini-2.5-flash-lite`), cambiá solo `GEMINI_MODEL` en el `.env`. Revisá pricing/disponibilidad en tu Google AI Studio antes de fijarlo.

## Backup

```bash
./scripts/backup.sh /home/ubuntu/projects/ropa
```

## Datos

- `data/` está ignorado por git.
- Las fotos se guardan en `data/images/` y se sirven por `/images/`.
- La base es `data/ropa.sqlite`.
