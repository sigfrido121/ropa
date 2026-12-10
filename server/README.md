# Ropa — server / CLI / Telegram

Fuente de datos única para la web y Telegram.

## Estructura (ordenada)

```
ropa/
  web/        PWA (frontend)
  server/     API + CLI + bot Telegram (Bun)
  scripts/    backup.sh
  data/       runtime (NO se commitea)
    ropa.sqlite
    images/
    backups/
```

## API (para la web)

```bash
cd /home/ubuntu/projects/ropa/ropa
cd server && bun install
bun src/api.ts   # :3000
```

Endpoints: `/api/health`, `/api/users`, `/api/places`, `/api/garments`, `/api/stats`, `/images/:file`.

## CLI

```bash
cd /home/ubuntu/projects/ropa/ropa
bun server/src/cli.ts users
bun server/src/cli.ts places
bun server/src/cli.ts list
bun server/src/cli.ts stats
bun server/src/cli.ts add --note "camisa blanca paola bershka guardada en el segundo cajon" --photo ./foto.jpg
bun server/src/cli.ts move-place --place "Mochila" --to "Segunda residencia"
```

## Bot Telegram

```bash
export TELEGRAM_BOT_TOKEN="..."
export TELEGRAM_ALLOWED_CHAT_IDS="123456789"   # opcional
bun server/src/telegram.ts
```

Recibe foto+nota, texto o nota de voz (`whisper` local si está instalado). Guarda en la misma DB que la web.

## Backup

```bash
./scripts/backup.sh /home/ubuntu/projects/ropa
```

Guarda copias de `ropa.sqlite` y de `images/` en `data/backups/` (rota automático).

## Datos / seguridad

- `data/` está en `.gitignore` (no se commitea).
- La web ya no guarda las prendas solo en el iPhone: usa la API del servidor como fuente principal.
- Telegram/CLI y web comparten la misma DB, así que lo que cargás por Telegram aparece en la web.
