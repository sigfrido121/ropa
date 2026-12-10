# Ropa

App de iPhone/iPad para saber **qué ropa tenés y dónde está**: casa, segunda residencia, mochila, valija, ropa sucia. No es una app de styling.

Hay dos implementaciones del mismo producto:

| | [`web/`](web) — PWA | `Ropa/` — SwiftUI |
|---|---|---|
| Es la app de todos los días | ✅ | — |
| Caduca | No | Sí, 7 días (cuenta gratis de Apple) |
| Costo | $0 | $0 |
| Plan | [`docs/PLAN-WEB.md`](docs/PLAN-WEB.md) | [`docs/PLAN.md`](docs/PLAN.md) |

La versión Swift queda como laboratorio: sirve para validar el modelo de datos, no para duplicar el producto. El resto de este README es sobre la versión nativa.

# Ropa (SwiftUI)

## Estado actual

Código de la **Fase 0 y parte de la Fase 1** escrito. **Nada fue compilado todavía**: esta máquina no tiene Xcode instalado, solo Command Line Tools, así que no hay SDK de iOS ni simulador.

El primer paso no es escribir más código. Es instalar Xcode y compilar.

## Requisitos

- macOS con Xcode 26 o superior (App Store, ~40 GB libres)
- [XcodeGen](https://github.com/yonaskolb/XcodeGen): `brew install xcodegen`

## Puesta en marcha

```bash
# 1. Generar el proyecto (project.yml es la fuente de verdad, el .xcodeproj no se versiona)
xcodegen generate

# 2. Abrir
open Ropa.xcodeproj
```

En Xcode:

1. Seleccioná tu equipo en *Signing & Capabilities* (el `DEVELOPMENT_TEAM` está vacío a propósito).
2. Verificá que exista la capability **iCloud → CloudKit** con el contenedor `iCloud.com.alex.ropa`.
3. Corré en un simulador de iPhone.

Sin firma válida la app corre igual: `Persistence.makeContainer()` cae a un store local si CloudKit no se puede configurar.

## Verificación de la Fase 0 (no saltear)

- [ ] Compila sin errores.
- [ ] Al abrir aparecen los tres lugares: Casa, Segunda residencia, Mochila.
- [ ] Agregar una prenda con foto, categoría y lugar.
- [ ] Cerrar y reabrir la app: la prenda sigue ahí.
- [ ] Cambiarle el lugar y ver que en el historial queda el evento.
- [ ] En un dispositivo real con iCloud: la prenda aparece en el iPad.

Si el punto 4 o 6 falla, no sigas: es el schema, no la UI.

## Estructura

```
Ropa/
  App/         RopaApp, RootView (armario + lugares)
  Models/      Garment, Place, GarmentEvent
  Services/    ImageStore (3 tamaños en disco), GarmentCutter (Vision)
  Features/    Add, Inventory, Detail
  Support/     Persistence (CloudKit con fallback local), Seed
Config/        Info.plist y entitlements generados por XcodeGen
docs/PLAN.md   Plan del MVP, alcance y fases
```

## Lo que todavía no existe

- Movimiento en batch y undo (Fase 2)
- Búsqueda por nombre/color (Fase 3)
- Selector de "acá" (lugar actual)
- Navegación de 3 columnas para iPad (Fase 4)
- Widget y Shortcuts (Fase 4)
- Cualquier capa de inferencia o IA (Fase 2+)

## Convenciones

- UI y textos: español.
- Identificadores y comentarios de código: inglés.
- Enums persistidos como `String` crudo (`stateRaw`, `kindRaw`): SwiftData + CloudKit no soporta `.unique` ni atributos sin default.
- Imágenes siempre en disco con `fileID` en la base; nunca blobs.
