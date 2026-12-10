# Closet AI — Plan de MVP

App nativa de iPhone/iPad para saber **qué ropa tenés y dónde está** (casa, segunda residencia, mochila, valija, ropa sucia). El valor no es combinar prendas: es no tener que abrir una maleta ni revisar un placard para vestirte.

Estado: alcance congelado. Implementación pendiente de cambio a modo build.

---

## 1. Qué es y qué no es

| Es | No es (en el MVP) |
|---|---|
| Inventario de prendas con ubicación física y estado | App de styling / inspiración |
| Consulta "¿qué tengo limpio y acá, ahora?" | Calendario de looks |
| Mover prendas y contenedores en batch | Avatar o probador virtual |
| Buscar "¿dónde está X?" | Sugerencias por clima |

El éxito no es una métrica abstracta: es **una semana de uso real sin abrir una maleta ni revisar un placard**.

---

## 2. Alcance congelado (MVP)

1. **Alta de prenda**: foto, categoría, ubicación, estado.
2. **Inventario** agrupado por ubicación, con filtro "acá y limpio" como pantalla principal.
3. **Mover** prendas y contenedores (batch, ≤2 taps). Mover un contenedor mueve su contenido.
4. **Buscar** y marcar "la usé".

Fuera del MVP: outfits, calendario, avatar, clima, viajes con fechas/destino, LLM, widget/Shortcuts.

### Por qué `Place` es jerárquico

Una mochila no es una "colección de prendas": es un **lugar movible**. Si metés la mochila en la valija, se mueven las 12 prendas que tenía adentro, en un tap. Ese es el modelo mental real de empacar y es lo que hace que el producto cumpla su promesa.

### Por qué dos ejes (lugar + estado)

"Sucia" es un estado, no un lugar: una remera sucia puede estar en el placard o en la segunda residencia. Guardar solo el lugar pierde la usabilidad; guardar solo el estado pierde el dónde.

---

## 3. Modelo de datos (tres entidades)

Restricciones de CloudKit: **sin `.unique`**, todo atributo no opcional con valor por defecto, enums persistidos como `String` crudo.

```swift
@Model final class Place {
    var id: UUID = UUID()
    var name: String = ""
    var kindRaw: String = "fixed"        // fixed | moveable
    var parent: Place?                   // jerarquía
    @Relationship(deleteRule: .nullify, inverse: \Place.children)
    var children: [Place] = []
    @Relationship(deleteRule: .nullify, inverse: \Garment.place)
    var garments: [Garment] = []
}

@Model final class Garment {
    var id: UUID = UUID()
    var name: String = ""
    var categoryRaw: String = "top"      // top|bottom|dress|outerwear|shoes|accessory
    var colorHex: String = "#808080"
    var photoFileName: String = ""       // archivo en disco, nunca blob
    var stateRaw: String = "clean"       // clean|probablyDirty|dirty|washing|dryCleaner|lent
    var wearsSinceWash: Int = 0
    var wearsBeforeWash: Int = 1          // presupuesto por categoría
    var lastWornAt: Date?
    var createdAt: Date = Date()
    var place: Place?
}

@Model final class GarmentEvent {
    var id: UUID = UUID()
    var kindRaw: String = "moved"         // moved|worn|washed
    var at: Date = Date()
    var garment: Garment?
    var fromPlaceName: String?            // snapshot: el Place puede borrarse
    var toPlaceName: String?
}
```

Notas:
- `GarmentEvent` guarda **nombres** de lugar, no referencias, para que el historial sobreviva al borrado.
- `.worn` no cambia `place` (from/to quedan nil).
- Lógica derivada, sin estado duplicado:
  - `isAvailable(here:) = state == .clean && place.isDescendant(of: current)`
  - `estimatedDirty = wearsSinceWash >= wearsBeforeWash` → sugiere, nunca afirma.

---

## 4. Arquitectura

| Área | Decisión |
|---|---|
| UI | SwiftUI, single target iPhone+iPad, `NavigationSplitView` en iPad |
| Mínimo | iOS 26.0, compilado con Xcode 27 |
| Persistencia | SwiftData + CloudKit (DB privada) |
| Imágenes | `ImageStore` actor: archivos en `Application Support/Images`, 3 tamaños (master 2048 / preview 1024 / thumb 300), nombre en la DB |
| IA | Ninguna en el MVP. Recorte de prenda con Vision on-device (`GenerateForegroundInstanceMaskRequest`) |
| Red | Ninguna |

### Pipeline de alta

1. Foto (cámara propia o `PhotosPicker`/Archivos).
2. Máscara con Vision → recorte. Si falla, se guarda sin recorte (es cosmético).
3. Categoría sugerida por heurística, elegida por el usuario.
4. Ubicación y estado (con defaults inteligentes: "última ubicación usada", "limpia").
5. Guardar master/preview/thumb + registro.

> El recorte es cosmético: la foto es un identificador, no un asset de styling. No bloquear el alta por calidad de máscara.

---

## 5. Orden de construcción

| # | Entrega | Punto de control |
|---|---|---|
| 0 | Proyecto, modelos, CloudKit, `ImageStore`, seed | Prenda hardcodeada sobrevive relaunch y aparece en el iPad |
| 1 | Lista agrupada por `Place` + alta con recorte | 20 prendas reales cargadas sin ayuda |
| 2 | Multi-selección → "Mover a…", undo, contenedores arrastran contenido | Mover la mochila reubica 12 prendas en 2 taps |
| 3 | Búsqueda + "la usé" (`wearsSinceWash`, cruce con `wearsBeforeWash`) | Encontrar una prenda por color en <5s, estado cambia solo |
| 4 | Widget ("¿qué tengo limpio acá?"), Shortcuts, layout iPad | Consultar sin abrir la app |

Regla: no avanzar de fase sin verificar el punto de control de la anterior. La fase 0 parece burocrática y evita rehacer el schema.

---

## 6. Bisagras (no romper)

1. **CloudKit desde el commit 1** — iPhone + iPad ya es multidispositivo.
2. **Imágenes en disco**, nombre en la DB, tres tamaños.
3. **Toda IA remota detrás de un protocolo** (`GarmentEnhancer`), key en un solo punto. No se usa en el MVP, pero el protocolo existe para no reescribir al productizar.
4. **UUID + `createdAt`/`updatedAt`** en todas las entidades.

---

## 7. Riesgos

| Riesgo | Mitigación |
|---|---|
| **Fricción de actualización** (el riesgo #1) | Mover en ≤2 taps, defaults inteligentes, "contenedor arrastra contenido", undo |
| Inventario que miente | Nunca mostrar estado inferido como certeza; siempre "probablemente" |
| Schema caro de migrar | Fase 0 con CloudKit activo desde el inicio |
| Cold start (nadie carga 60 prendas) | El producto sirve con 10 prendas: el valor es saber dónde están, no tenerlas todas |
| Recorte de foto sucio | Es cosmético; no bloquea el alta |

---

## 8. Fases posteriores (no construir ahora)

- **Fase 2 — Asistente**: tarjetas de pregunta con evidencia ("la usaste 2 veces desde el lavado, ¿la lavás?"), texto libre interpretado con Foundation Models (`@Generable`) y **confirmación antes de aplicar**. Reglas deciden, el modelo redacta e interpreta. Requiere historial real: mínimo dos semanas de uso.
- **Fase 3 — Viajes**: destino + fechas + clima (WeatherKit) → "te falta un abrigo" / "la campera azul sigue en Casa".
- **Fase 4 — Estilo**: conjuntos, calendario, avatar.

---

## 9. Definición de MVP terminado

- [ ] 20 prendas reales cargadas.
- [ ] 3 lugares configurados: casa, segunda residencia, mochila.
- [ ] Mover un contenedor reubica su contenido en 2 taps.
- [ ] Una semana de uso real **sin abrir una maleta ni revisar un placard**.

---

## 10. Setup inicial

1. Xcode 27 → New Project → iOS App → SwiftUI + SwiftData → nombre `Ropa`, bundle `com.alex.ropa`.
2. Deployment target iOS 26.0, dispositivos iPhone + iPad.
3. Capability iCloud → CloudKit, contenedor `iCloud.com.alex.ropa`.
4. `ModelContainer` en el `App` con los tres modelos; verificar sync entre dispositivos antes de escribir UI.
