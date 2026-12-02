# Plan de rediseño de la UI (glassy monocromático)

Cada fase se ejecuta en una sesión nueva. Antes de empezar, lee este archivo completo y `CLAUDE.md`.

**Fuente de verdad visual:** `docs/ui-prototypes/glass.html`. Contiene los valores exactos (variables en `:root`), el markup, los textos, los mensajes de error, los iconos SVG y la geometría de la esfera. Este plan solo dice **qué** tomar de ahí y **qué no copiar**. `brutalist.html` es un registro de la comparación; no se implementa.

## 0. Reglas

- Es un cambio solo de UI. No se tocan `src/lib/shifts.ts`, `storage.ts`, `projection.ts`, `src/config/*` ni `src/types/*`, ni el formato de `localStorage`. Si parece necesario, pregunta.
- Sin dependencias nuevas.
- Solo modo oscuro y solo grises. El rojo (`danger`) se usa únicamente para eliminar y para errores.
- **No copies el JS del prototipo.** Reimplementa sobre los scripts actuales.
  - El prototipo usa `innerHTML`; en `src/` crea los nodos con el DOM.
  - Los IDs del prototipo con prefijo `calc-` y `settings-` **no** se usan: cada página conserva sus IDs actuales (§3).
- Cada fase deja la app funcional. **Verificación común** de todas las fases:
  - `pnpm check` y `pnpm build` sin errores.
  - Funcionan registrar entrada y salida, editar, eliminar, calcular y guardar ajustes, y `localStorage` guarda lo mismo que antes.
  - Revisión en DevTools a 360×800, 390×844 y 1280×800, comparando con el prototipo.
  - Foco visible navegando con teclado.
  - Sin animaciones con `prefers-reduced-motion: reduce`.
- Al terminar, actualiza la tabla de §5 y anota en §6 lo que afecte a otras fases.

## 1. Decisiones

| Tema | Decisión |
|---|---|
| Uso | Sobre todo el celular (Android y iPhone), como PWA, en interiores. |
| Prioridad | La hora de salida y el tiempo restante, con el mismo peso. |
| Estilo | Glassy. El brutalista se descartó porque, con todo grande y en negrita, cuesta distinguir los elementos. |
| Tema | Solo oscuro. Fondo `#000`: actualiza `theme-color` en `BaseLayout.astro` y `theme_color`/`background_color` en `astro.config.mjs`. |
| Tipografía | Spline Sans para el texto y Spline Sans Mono para las cifras y los datos. Alojadas en `public/fonts/`; se agrega `woff2` a `globPatterns`. |
| Layout | Se permiten cambios. Encabezado compacto ("Hoy" y la fecha en Inicio). Una columna de 560px; Inicio usa dos columnas desde 1024px (Turno, Progreso y Proyección a la izquierda; Historial a la derecha). |
| Calculadora | Se conserva: sirve para otra persona o un caso hipotético. Inicio muestra tus datos. |
| Navegación | Barra inferior flotante con iconos. Se elimina la burbuja y su script. Crossfade con View Transitions entre documentos, solo con CSS. |
| Textos y formatos | Se adoptan los del prototipo ("1 h 23 min", porcentaje con 1 decimal, filas "lun 30 nov", etc.). |
| Eliminar | Un `<dialog>` de confirmación propio en lugar de `confirm()`. |
| Errores | En línea, en rojo y con icono, en lugar de las burbujas nativas. Aplica al diálogo de edición y a Ajustes. |
| Animaciones | Solo funcionales: barras que se llenan al cargar, "settle" al registrar, punto "En curso" que pulsa 3 veces (WCAG 2.2.2), hoja inferior, presión de botones y crossfade. |
| Favicon | Reemplazar el logo de Astro y agregar un icono `maskable`. |

### Reglas del vidrio (no obvias, no romper)

- **`backdrop-filter` solo en 3 superficies:** la tarjeta del turno (sobre la esfera), la nav fija y los diálogos. Los demás paneles tienen el mismo aspecto sin blur, porque sobre negro no se nota y cuesta rendimiento en Android.
- **Fallback:** sin soporte de `backdrop-filter`, o con `prefers-reduced-transparency`, esas superficies usan el fondo sólido `#141414`.
- **Contraste AA**, medido en el peor fondo:
  - La nav necesita opacidad ≥0.78. Con menos, el texto secundario baja de 4.5:1 cuando pasa sobre el botón blanco.
  - `dialog::backdrop` necesita ≥`rgb(0 0 0 / .6)`. Si no, el rojo de la hoja baja de 4.5:1.
  - No uses texto rojo en la tarjeta del turno: ahí da 3.6:1.
  - Los bordes de los campos usan `white/40` (3.6:1, WCAG 1.4.11).
  - `#8f8f8f` es solo decorativo o para estados deshabilitados.
- **La esfera:**
  - Las marcas se generan estáticas en el frontmatter de Astro; el script solo mueve los arcos y la aguja.
  - Se recorta en el borde inferior de la tarjeta.
  - El contenedor `.page` de `BaseLayout` lleva `overflow-x: clip` (en el `body` no basta: ver §6, Fase 4).

## 2. Implementación

### Tokens (`src/styles/global.css`)
Traduce el `:root` de `glass.html` a `@theme` de Tailwind 4:
- **Colores:** `canvas`, `canvas-glow`, `canvas-mid`, `surface`, `ink`, `ink-muted`, `ink-faint`, `on-light`, `stroke`, `stroke-strong`, `hairline`, `danger`, `black` y `white`. Los translúcidos se hacen con `bg-white/N`.
- **Fuentes:** `--font-sans` y `--font-mono`.
- **Tamaños de texto** (con `--line-height`, `--letter-spacing` y `--font-weight`):
  - `display` (hora de salida)
  - `figure-xl` (resultado de la calculadora)
  - `figure` (Te faltan, horas)
  - `result` (proyección)
  - `title`, `sheet-title` y `heading`
  - `label` (14px), `data` (13px, mono) y `nav` (12px)
- **Radios:** `field` 14, `row` 16, `card` 24 y `sheet` 28.
- **Blur:** `glass` 20, `nav` 24 y `sheet` 28.
- **Sombras:** `shadow-panel` y `shadow-glow`. **Curva:** `ease-soft`.
- **Animaciones y keyframes:** `sheet-in`, `pop-in`, `fade-in`, `settle` y `breathe`.
- **`@utility`** para lo compuesto: `panel`, `panel-glass`, `glass-nav`, `glass-sheet`, `units` (estilo de `<small>` dentro de las cifras) y `select-chevron`.
- **Base:** `color-scheme: dark`, el degradado del `body`, `:focus-visible`, `html:has(dialog[open]) { overflow: hidden }`, el fallback de §1, `@view-transition` y la regla global de reduced motion (que también desactiva `@view-transition`).
- La paleta por defecto de Tailwind se elimina (`--color-*: initial`) **solo en la Fase 9**, cuando ya no quedan clases `zinc-*`/`red-*`.

### Componentes
**N** = nuevo · **M** = modificar

| Archivo | | Nota |
|---|---|---|
| `ui/Icon.astro` | N | Prop `name`: clock, calculator, sliders, close, alert, chevron-right. Paths en el prototipo. |
| `ui/Button.astro` | M | Variantes `primary \| secondary \| danger \| danger-solid`; `size` `md \| lg` (48 o 56px). |
| `ui/IconButton.astro` | N | 44px redondo, `label` obligatorio que va a `aria-label`. |
| `ui/Input.astro`, `ui/Select.astro` | M | 48px de alto, texto de 16px (evita el zoom en iOS), estados con `aria-[invalid=true]:`. |
| `ui/Field.astro` | M | Agrega `error?: boolean`, que renderiza `#{labelFor}-error` con `[data-msg]`. La pista pasa a `#{labelFor}-hint`. Quien lo usa pone `aria-describedby` en el input. |
| `ui/Panel.astro`, `ui/PanelHeader.astro`, `ui/Tag.astro`, `ui/ProgressBar.astro` | N | `Panel` acepta `as` y `glass?`. `Tag` acepta `active?` y `live?`. `ProgressBar` acepta `id`, `fillId`, `label`, `size` y `ticksId?`. |
| `ui/ProjectionFormatSelect.astro` | M | Mismos `value`, textos del prototipo. |
| `lib/durationDisplay.ts` | N | `renderDuration(el, minutes)`: construye `1<small>h</small> 23<small>min</small>` con el DOM. |
| `lib/fieldError.ts` | N | `getValidationMessage(input)`, `showError(errorEl, msg, inputs)` y `validateField(input)`. |
| `lib/shiftDial.ts` | N | `updateShiftDial({ start, clockOut, now } \| null)`. |
| `layout/Nav.astro` | M | Reescritura completa, sin script. |
| `layout/TodayDate.astro` | N | Fecha de Inicio calculada **en el cliente** (el build es estático). Se pasa con `<slot name="meta">` de `BaseLayout`. |
| `shifts/ShiftDial.astro` | N | Esfera detrás de la tarjeta. |
| `shifts/DeleteConfirmDialog.astro` | N | Se incluye junto a `ShiftEditDialog` en `ShiftHistory.astro`. |
| `layouts/BaseLayout.astro` | M | Encabezado compacto, prop `wide`, slot `meta`, safe areas y `preload` de Spline Sans. `<Nav />` va después de `<main>`. |
| Resto de `shifts/`, `stats/`, `calculator/`, `settings/` | M | Markup del prototipo con las primitivas. Los scripts solo cambian en lo que indica §3. |

## 3. IDs y cambios en los scripts

Los IDs actuales se conservan. Solo cambia esto:

- **`Nav.astro`:** se eliminan `#main-nav`, `#nav-bubble`, `data-nav-index`, `data-active` y todo el script.
- **`CurrentShiftCard.astro`:**
  - IDs nuevos: `#shift-card[data-state]`, `#shift-tag`, `#shift-progress`, `#shift-progress-fill`, `#shift-ticks`, `#shift-start-label`, `#shift-end-label`, `#shift-hint` y los de la esfera.
  - `render()` los actualiza, usa `renderDuration` en `#time-remaining-display` y llama a `updateShiftDial`.
  - Al registrar se reinicia la clase `is-stamped`.
  - El cálculo de la salida no cambia.
- **`ProgressStats.astro`:**
  - Los displays de horas muestran solo el número; la `h` va en el markup.
  - `Meta N h` y `toFixed(1) + " %"`.
  - Nuevo `#progress-track` con `aria-valuenow`.
- **`lib/shiftHistory.ts`:**
  - **Filas:** fecha "lun 30 nov" con arreglos fijos de días y meses, para no depender de cómo cada navegador abrevia. Rango con "–" y "(+1 d)"; "Entrada HH:MM" si está en curso. Duración con `renderDuration` o el tag "En curso". `data-active`. Contador `#history-count`.
  - **Diálogo:** `novalidate`. `setCustomValidity`/`reportValidity` se reemplazan por `showError` en `#edit-error`. Se agrega el mensaje cuando falta la entrada. Subtítulo `#edit-dialog-subtitle`.
  - **Eliminar:** `confirm()` se reemplaza por `#delete-confirm-dialog`. El texto calcula las horas a restar con `getShiftMinutes` y `countShiftHours`, solo lectura. Se elimina si `returnValue === "confirm"`. Tocar el backdrop cierra cualquiera de los dos diálogos.
  - El botón "Cerrar" de texto se reemplaza por la × (`type="button"` que llama a `close("cancel")`; ver §6, Fase 7).
- **`SettingsForm.astro`:** `novalidate` y `validateField` en `blur`, en `input` (si ya es inválido) y en `submit`. Si hay errores, se enfoca el primer campo inválido. Nuevo `#settings-status` (`role="status"`) en lugar de cambiar el texto del botón.
- **Calculadora:** solo markup y textos. Los resultados llevan `aria-live="polite"`.

## 4. Fases

### Fase 1: Fundamentos
- **Objetivo:** tokens, fuentes offline, fondo negro, encabezado compacto y safe areas.
- **Archivos:** `global.css`, `BaseLayout.astro`, `TodayDate.astro`, `index.astro` (solo el encabezado), `astro.config.mjs`, `public/fonts/`.
- [x] Extraer las fuentes del prototipo (idénticas a las de Google Fonts, subconjunto latino):
  ```bash
  mkdir -p public/fonts && python3 - <<'EOF'
  import base64, pathlib, re
  html = pathlib.Path("docs/ui-prototypes/glass.html").read_text()
  f = dict(re.findall(r'font-family: "([^"]+)"; src: url\(data:font/woff2;base64,([A-Za-z0-9+/=]+)\)', html))
  pathlib.Path("public/fonts/spline-sans.woff2").write_bytes(base64.b64decode(f["Spline Sans"]))
  pathlib.Path("public/fonts/spline-sans-mono.woff2").write_bytes(base64.b64decode(f["Spline Sans Mono"]))
  EOF
  ```
- [x] Licencias en `public/fonts/` desde `https://raw.githubusercontent.com/google/fonts/main/ofl/splinesans/OFL.txt` y `.../ofl/splinesansmono/OFL.txt`.
- [x] Tokens completos (§2), **sin** quitar la paleta por defecto. `woff2` en `globPatterns`. Colores `#000` en la PWA.
- **Fuera de alcance:** la nav y los componentes.
- **Aceptación:**
  - [x] `dist/sw.js` incluye los dos `.woff2`.
  - [x] Con `pnpm preview` sin conexión, la app carga con sus fuentes.
  - [x] Inicio muestra la fecha real.
  - [x] No hay scroll horizontal a 360px.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 1.`

### Fase 2: Navegación inferior
- **Depende de:** Fase 1.
- **Archivos:** `Icon.astro`, `Nav.astro`, `BaseLayout.astro`.
- [x] Crear `Icon`.
- [x] Reescribir `Nav` (barra flotante a `12px + safe-area-inset-bottom`, `view-transition-name: nav`, `aria-current`).
- [x] Mover `<Nav />` al final.
- **Aceptación:**
  - [x] `grep -rn "nav-bubble\|data-nav-index" src` no devuelve nada.
  - [ ] Navegar es inmediato y hay crossfade en Chrome (no en Firefox, ni con reduced motion).
  - [x] La nav no tapa el final del contenido.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 2.`

### Fase 3: Primitivas de UI
- **Depende de:** Fase 2 (usa `Icon`).
- **Archivos:** `ui/*` y `lib/durationDisplay.ts`, `lib/fieldError.ts` (§2).
- [x] Modificar `Button`, `Input`, `Select`, `Field` y `ProjectionFormatSelect`.
- [x] Crear `IconButton`, `Panel`, `PanelHeader`, `Tag`, `ProgressBar` y los dos helpers.
- **Fuera de alcance:** el markup de las páginas. Pueden verse mezcladas (paneles viejos con campos nuevos) hasta las fases siguientes.
- **Aceptación:**
  - [x] Campos de 48px con chevron en los selects.
  - [x] Botones con sus estados nuevos.
  - [x] Eliminar todavía funciona con `confirm()`.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 3.`

### Fase 4: Turno de hoy y esfera
- **Depende de:** Fase 3.
- **Archivos:** `CurrentShiftCard.astro`, `ShiftDial.astro`, `lib/shiftDial.ts`.
- [x] Markup del prototipo, con el estado vacío incluido.
- [x] Cambios de script de §3.
- [x] La esfera sigue las reglas de §1.
- **Aceptación:**
  - [x] Funcionan los estados activo y sin turno.
  - [x] Cambiar la jornada actualiza la salida, la barra y el arco.
  - [x] La esfera no asoma bajo la tarjeta, no tapa el encabezado y no causa scroll horizontal.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 4.`

### Fase 5: Progreso, Proyección y layout de Inicio
- **Depende de:** Fase 3.
- **Archivos:** `ProgressStats.astro`, `index.astro`.
- [x] Dos paneles y los cambios de §3.
- [x] Grid con `lg:grid-cols-2` y `wide`.
- **Aceptación:**
  - [x] Los números coinciden con los de antes.
  - [x] Los selects de proyección no modifican los ajustes guardados.
  - [x] Dos columnas a 1280px.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 5.`

### Fase 6: Historial
- **Depende de:** Fase 3.
- **Archivos:** `ShiftHistory.astro`, `lib/shiftHistory.ts` (solo filas y render).
- [x] Lista, plantilla de fila, estado vacío y los formatos de §3.
- **Aceptación:**
  - [x] Mismo orden y mismos datos que antes.
  - [x] Filas de al menos 64px.
  - [x] "(+1 d)" en turnos que cruzan la medianoche.
  - [x] Con `shifts` vacío se ve el estado vacío.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 6.`

### Fase 7: Diálogos
- **Depende de:** Fase 6.
- **Archivos:** `ShiftEditDialog.astro`, `DeleteConfirmDialog.astro`, `ShiftHistory.astro`, `lib/shiftHistory.ts` (solo los diálogos).
- [x] Hoja inferior en móvil y diálogo centrado desde `sm`.
- [x] Confirmación con el foco inicial en "Cancelar".
- [x] Cambios de §3.
- **Aceptación:**
  - [x] No queda `confirm(`.
  - [x] Los tres errores se ven en línea, llevan `role="alert"` y el diálogo no se cierra. Falta oírlos con un lector de pantalla (ver §6).
  - [x] Cancelar, Esc o tocar fuera no borran nada.
  - [x] Eliminar borra y actualiza las estadísticas.
  - [ ] La hoja respeta la safe area inferior. El padding usa `env(safe-area-inset-bottom)`, pero falta verlo en un iPhone real.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 7.`

### Fase 8: Calculadora y Ajustes
- **Depende de:** Fase 3.
- **Archivos:** `calculator.astro`, `settings.astro`, `calculator/*`, `SettingsForm.astro`.
- [x] Markup del prototipo y cambios de §3.
- [x] Subtítulos: "Para otra persona o un caso hipotético" y "Tu meta y tu jornada".
- **Aceptación:**
  - [x] 09:15 con 4 h da 12:46.
  - [x] En Ajustes, 75 minutos muestra el error y no guarda.
  - [x] Con valores válidos guarda y muestra "Ajustes guardados." en `role="status"`. Falta oír el anuncio con un lector de pantalla (ver §6).
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 8.`

### Fase 9: Iconos, limpieza y verificación final
- **Depende de:** Fases 1 a 8.
- [ ] Reemplazar `public/favicon.svg`: reloj blanco sobre negro, viewBox 64, `rx` 14, aro de r=20 con trazo de 4.5, agujas `M32 32V18M32 32l8.5-10` y punto central de r=3.
- [ ] Eliminar `favicon.ico` y enlazar el SVG en `BaseLayout`.
- [ ] Generar el icono maskable con `magick public/icon-512x512.png -resize 80% -background black -gravity center -extent 512x512 public/icon-maskable-512x512.png` y agregarlo al manifest con `purpose: 'maskable'`.
- [ ] Agregar `--color-*: initial;` en `@theme`. `grep -rnE "(zinc|red|gray|neutral)-[0-9]" src` debe salir vacío.
- [ ] Verificación final:
  - [ ] PWA instalada y sin conexión.
  - [ ] Notch y barra de inicio en iOS.
  - [ ] Contraste en los 3 peores casos de §1.
  - [ ] Lector de pantalla (filas, errores, estado de guardado, barras; la esfera se ignora).
  - [ ] Zoom al 200%.
  - [ ] Ningún color que no sea gris, salvo el rojo de eliminar y errores.
  - [ ] `git diff` sin cambios en los archivos prohibidos de §0.
- **Prompt:** `Lee docs/ui-redesign-plan.md y CLAUDE.md. Ejecuta solo la Fase 9.`

## 5. Progreso

| Fase | Estado | Fecha | Notas |
|---|---|---|---|
| 1. Fundamentos | Hecha | 2026-11-30 | Se corrigió el registro del SW (no se cargaba `registerSW.js`). Falta la verificación manual común (ver §6). |
| 2. Navegación | Hecha | 2026-11-30 | Se agregó `scroll-padding-bottom` para que el foco no quede bajo la nav. Falta comprobar el crossfade y la verificación manual común (ver §6). |
| 3. Primitivas | Hecha | 2026-11-30 | Se agregó `FieldError`. Verificado en Chromium headless con una página temporal (ya borrada). Falta la verificación manual común (ver §6). |
| 4. Turno y esfera | Hecha | 2026-12-01 | Se agregó `overflow-x-clip` a `.page` en `BaseLayout` (fuera de la fase). Verificado en Chromium headless con datos de prueba. Falta la verificación manual común (ver §6). |
| 5. Progreso y layout | Hecha | 2026-12-02 | Se agregó `lib/loadAnimation.ts` y se cambió `CurrentShiftCard` para usarlo (fuera de la fase). Porcentaje truncado, no redondeado. Verificado en Chromium headless con datos de prueba. Falta la verificación manual común y decidir el corte del halo de la esfera (ver §6). |
| 6. Historial | Hecha | 2026-12-02 | Se agregó `lib/dateNames.ts` y `TodayDate` lo usa (fuera de la fase). Verificado en Chromium headless con datos de prueba; duraciones iguales a las de antes, minuto a minuto. Falta la verificación manual común (ver §6). |
| 7. Diálogos | Hecha | 2026-12-02 | `tabindex="-1"` en `#history-title` (fuera de lo previsto en la fase). La × es `type="button"` y las columnas de fecha y hora son iguales (desvíos). Verificado en Chromium headless con datos de prueba. Falta la verificación manual común, la safe area y el lector de pantalla (ver §6). |
| 8. Calculadora y Ajustes | Hecha | 2026-12-02 | Sin archivos fuera de la fase. La fila de la hora de salida va en 1 columna por debajo de `sm` (desvío: a 360px se cortaba "10:00 p.m."). El estado de guardado se queda hasta volver a editar. Verificado en Chromium headless con datos de prueba. Falta la verificación manual común, el lector de pantalla y los campos nativos en iOS y Android (ver §6). |
| 9. Limpieza y verificación | Pendiente | | |

## 6. Notas entre fases

_(Cada sesión anota aquí, con la fecha, los desvíos respecto al plan y los pendientes.)_

### Fase 1 (2026-11-30)

- **Service worker:** `@vite-pwa/astro` genera `registerSW.js`, pero no lo inyecta en las páginas de Astro, así que el SW nunca se registraba. `BaseLayout` ahora lo carga con `<script is:inline>`, solo en producción porque en `dev` no existe. Se descartó `virtual:pwa-register` porque sus tipos vienen de `vite-plugin-pwa`, que no es una dependencia directa.
- **Fecha de Inicio:** `TodayDate` usa arreglos fijos de días y meses, porque `toLocaleDateString("es")` agrega una coma después del día. La Fase 6 necesita los nombres abreviados ("lun", "nov"): puede mover los arreglos a un helper en `lib/` y reutilizarlo aquí.
- **Encabezado:** el slot `meta` cae en `subtitle` si no se pasa. La Fase 8 puede usar `subtitle` para "Para otra persona o un caso hipotético" y "Tu meta y tu jornada". El título usa `text-title lg:text-[40px]`, porque el prototipo lo sube a 40px desde 1024px.
- **`wide`** ya existe en `BaseLayout` (`lg:max-w-270`, 1080px), pero `index.astro` todavía no lo usa: le toca a la Fase 5.
- **Para la Fase 2:**
  - `<Nav />` sigue arriba, dentro del contenedor de 560px.
  - El padding inferior es solo `safe-area + 24px`. Al mover la nav hay que sumarle su alto (64px + 44px, como en `.page` del prototipo).
  - `@view-transition` ya está activo, así que mientras exista el script de la burbuja hay animación de burbuja y luego crossfade.
- **Tokens:**
  - `text-data` no puede fijar la fuente: se usa `font-mono text-data`.
  - Los `@keyframes` del `@theme` solo aparecen en el CSS cuando se usa su `animate-*`. Se comprobó compilando las utilidades con la API de Tailwind: las 6 `@utility`, con su `@supports`/`@media` anidados, compilan sin errores.
- **Pendiente menor (no es de esta fase):** sin conexión, `/calculator/` y `/settings/` con barra final muestran Inicio (fallback de navegación de Workbox). Los enlaces de la nav no llevan barra final, así que no afecta el uso normal.
- **Verificación manual pendiente:**
  - registrar, editar y eliminar;
  - comparar con el prototipo en DevTools;
  - navegar con teclado;
  - reduced motion;
  - PWA instalada en un dispositivo real.

### Fase 2 (2026-11-30)

- **`Icon`:** props `name` y `class` (por defecto `size-6`). Exporta el tipo `IconName` y siempre lleva `aria-hidden="true"`, así que el nombre accesible lo pone quien lo usa (por ejemplo, `IconButton` en la Fase 3).
- **`Nav`:**
  - Va al final del `<body>`, fuera del contenedor de 560px, y usa la utilidad `glass-nav`.
  - Desvío: en lugar de `left: 50%` + `translateX(-50%)` + `width: min(...)`, se centra con `left`/`right` de `16px + safe area`, `max-w-105` y `mx-auto`. Da el mismo ancho; solo difiere si las safe areas izquierda y derecha no son iguales.
- **Margen inferior:** `.page` usa `safe-area + 108px` (64 + 44, como el prototipo). La nav mide en realidad 66px; el contenido termina unos 30px por encima. Medido en Chromium headless a 360, 390 y 1280: sin solapamiento y sin scroll horizontal.
- **Agregado (fuera del prototipo):** `<html>` lleva `scroll-pb-[calc(env(safe-area-inset-bottom,0px)+108px)]`, para que al tabular un campo no quede bajo la nav (WCAG 2.4.11).
- **Para la Fase 3:** los inputs y selects actuales tienen `outline: none` en foco (usan `ring`). Al reescribirlos, que hereden el `:focus-visible` global.
- **Para la Fase 9 (o antes, si se nota en iOS):** en `dist/_astro/*.css`, `glass-nav`, `glass-sheet` y `panel-glass` salen solo con `backdrop-filter`, sin `-webkit-backdrop-filter`: el build quita la declaración con prefijo aunque está en `global.css` (no se investigó si es Tailwind o el minificador). iOS 17 o anterior se quedaría sin blur (ver §7). No se tocó porque `global.css` no es de esta fase.
- **Verificación manual pendiente:**
  - crossfade en Chrome, y que no lo haya en Firefox ni con reduced motion;
  - la nav sobre la barra de inicio de iOS (safe area real);
  - comparar con el prototipo en DevTools.

### Fase 3 (2026-11-30)

- **Cómo se verificó:** con una página temporal en `src/pages/` (ya borrada) que mostraba cada primitiva y exponía los helpers, más un script de CDP con Chromium headless fuera del repo. Se midieron estilos calculados con `:hover`, `:focus-visible` y `:active` forzados; se probaron los helpers con casos límite y se recorrieron Ajustes, Calculadora e Inicio (registrar, editar y eliminar con `confirm()`). Chromium headless reporta `hover: none`; para probar el hover hay que lanzarlo con `--blink-settings=primaryHoverType=2,availableHoverTypes=2`.
- **APIs:**
  - `Button`: `variant` (`primary | secondary | danger | danger-solid`) y `size` (`md | lg`). El hover y el `:active` solo se aplican si el botón está habilitado.
  - `IconButton`: `icon` y `label` (obligatorio, va a `aria-label`), más los atributos de `<button>`.
  - `Panel`: es polimórfico (`as`, `section` por defecto) y acepta `glass`.
  - `PanelHeader`: `title` y `titleId` (el `id` del `<h2>`), con un slot a la derecha.
  - `ProgressBar`: `size` `sm` (regla de 6px del turno) o `md` (barra de 10px). Las marcas son `<span>` hijos de `#ticksId`, con `style.left`.
- **Foco de los campos:** `Input` y `Select` heredan el `:focus-visible` global (offset de 3px, no 2px como en el prototipo). Con `:focus` el borde se vuelve blanco y aparece el halo, y con `aria-invalid` el outline se vuelve rojo. El hover lleva `enabled:not-aria-[invalid=true]:`, porque con `enabled:hover:` ganaba al rojo de inválido (Tailwind ordena las variantes compuestas al final).
- **`FieldError` (nuevo, fuera del plan):** `<p hidden>` con `Icon alert` y `[data-msg]`. Lo usa `Field` con `error`. La Fase 7 debe usarlo para `#edit-error` con `role="alert"`.
- **`Field`:** la pista ahora es `<p id="{labelFor}-hint">`, pero `SettingsForm` todavía no la enlaza con `aria-describedby` (le toca a la Fase 8). Acepta `class` para dar el padding de `.cell`.
- **`Tag`:** `active` y `live` se renderizan como `data-active` y `data-live`. La Fase 4 los activa con `toggleAttribute` (al volver a agregar `data-live`, el punto pulsa otra vez). En las filas, la tag "En curso" va con `data-active`.
- **`showError(errorEl, message, inputs)`:** quita `aria-invalid` de todo lo que tenga `errorEl.id` en su `aria-describedby` y de `inputs`. Después, si hay mensaje, marca solo `inputs`. Para el error compartido de la Fase 7 basta con que los 4 campos lo referencien en `aria-describedby`.
- **`getValidationMessage`:** solo cubre campos numéricos (Ajustes). Los mensajes del diálogo se pasan directamente a `showError`.
- **`renderDuration`:** crea `<small>` sin clase. Las cifras usan `[&_small]:units` (comprobado: 0.42em, Spline Sans, `ink-muted`) y las filas de la Fase 6, su propio estilo (0.72em). Recorta a minutos enteros ≥ 0.
- **Para las Fases 4 y 5:**
  - `Input` y `Select` traen `w-full min-w-0`. Para el select de la jornada (`width: auto; min-width: 9.5em`) usa `w-auto! min-w-[9.5em]!`.
  - Para que las barras se llenen al cargar, `<html>` debe tener `is-loading` antes del primer `render()` y quitarse tras dos `requestAnimationFrame`, como en el prototipo. `ProgressBar` ya fuerza `w-0!` con esa clase.
- **Para la Fase 6:** `PanelHeader` solo cubre el encabezado dentro de una tarjeta. El del Historial (`.section-head`, fuera de la tarjeta) se hace aparte.
- **Estado mezclado:** en el diálogo de edición actual, a 360px los campos de fecha miden 131px y el texto de la fecha se corta. Se resuelve con el layout de la Fase 7.
- **Verificación manual pendiente:**
  - hover y presión de botones con mouse y táctil reales;
  - foco con teclado en las páginas reales;
  - selects nativos en iOS y Android (chevron, sin zoom al enfocar);
  - comparar con el prototipo en DevTools.

### Fase 4 (2026-12-01)

- **Cómo se verificó:** `pnpm preview` y Chromium headless con un perfil temporal (ya borrado), zona horaria `America/Mexico_City`, `Date` simulado y `localStorage` sembrado por CDP. Se probaron: sin turno, turno recién iniciado, salida ya superada, turno que cruza la medianoche, turno sin `plannedHours`, `minMinutesToRound` 0, 31 y 60, jornada de 12 h con 60, y entrada en el futuro. También: cambiar la jornada, registrar salida y entrada, los renders por evento, `storage` y `visibilitychange`, reduced motion, el foco con Tab y capturas a 360, 390 y 1280 comparadas con el prototipo.
- **Fuera de la fase: `BaseLayout.astro`.** Con `overflow-x: clip` solo en el `body`, en móvil el viewport de layout se ensanchaba a 444px a 360 (el fondo de la esfera sobresale 100px de la tarjeta): el `overflow` del `body` se propaga al viewport y no evita que se ensanche. Se agregó `overflow-x-clip` al contenedor `.page`, como `.page` en el prototipo. La regla del `body` en `global.css` se dejó igual. §1 se actualizó.
- **APIs:**
  - `ShiftDial.astro` no tiene props. Va antes de la tarjeta, dentro de un envoltorio `relative isolate`. IDs: `#shift-dial-track`, `#shift-dial-done` y `#shift-dial-hand`.
  - `lib/shiftDial.ts` exporta `polar()`, `DIAL_RADIUS` (también los usa el frontmatter) y `updateShiftDial({ start, clockOut, now } | null)`, con `Date`. Con `null` solo mueve la aguja a la hora actual y oculta los arcos.
- **Desvío del prototipo (arco recorrido):** el arco recorrido es `ángulo del turno × avance`, con el avance limitado a 0–1, y no va de la entrada a la hora actual. Así no se pasa de la salida ni da la vuelta después de 12 h. El arco de fondo se limita a 359.9° (jornada de 12 h con `minMinutesToRound = 60`). En los demás casos es idéntico.
- **Comportamiento:**
  - El markup inicial es el estado vacío (`data-state="idle"`, "Sin turno", `Registrar entrada`). El script lo cambia en el primer `render()`.
  - `data-active` y `data-live` del tag se ponen con `toggleAttribute(…, force)`: el punto pulsa solo al iniciar un turno, no en cada `render()`.
  - `is-stamped` se reinicia solo en el `click` de registrar (después de `saveShifts`). La animación `settle` está en `#clock-out-display` y `#time-remaining-display` con `group-[.is-stamped]:`.
  - Con la salida ya superada se ve "0min", la barra al 100 %, el arco completo y la tag "En curso", como en el prototipo.
  - Al registrar la salida, la regla baja a 0 con la transición de 0.9 s (es la transición normal de `ProgressBar`, no la de carga).
- **Para la Fase 5:**
  - `is-loading` lo maneja el script de `CurrentShiftCard`, solo al iniciar: lo agrega a `<html>`, ejecuta el primer `render()` y lo quita tras dos `requestAnimationFrame`. `ProgressStats` debe repetir lo mismo en su script (es idempotente). Los renders posteriores mueven las barras desde su valor anterior, sin volver a 0.
  - En dos columnas (desde 1024px), el fondo de la esfera sobresale 100px a la derecha y queda detrás del Historial, cuyo panel es translúcido. Ocurre igual en el prototipo; revísalo al hacer el grid.
- **Verificación manual pendiente:**
  - registrar entrada y salida con la hora real y ver el "settle" y el pulso;
  - blur de la tarjeta sobre la esfera en Android de gama media e iOS (ver §7);
  - lector de pantalla: la regla anuncia "N % del turno" y la esfera se ignora;
  - comparar con el prototipo en DevTools en tu navegador;
  - editar, eliminar, calcular y guardar ajustes (no cambian en esta fase).

### Fase 5 (2026-12-02)

- **Cómo se verificó:** `pnpm preview` y Chromium headless con un perfil temporal (ya borrado), `localStorage` sembrado por CDP. Casos: sin turnos y sin claves en `localStorage`, horas iniciales 157 con 5 turnos, meta justa (480/480), meta superada (492/480), 1999 de 2000 h, cambios de los 3 selects, evento `storage` desde otra pestaña y un render posterior al registrar la salida. Los números se compararon con una reimplementación independiente del cálculo anterior. También: sin scroll horizontal a 360, 390 y 1280, orden de las columnas, reduced motion, Tab por los selects y capturas comparadas con el prototipo.
- **Fuera de la fase: `lib/loadAnimation.ts` (nuevo) y `CurrentShiftCard.astro`.** En el build, cada componente carga su propio `<script type="module" src>`, y el navegador puede pintar entre uno y otro. Si un script vuelve a agregar `is-loading` después de que el otro lo quitó, la barra del otro regresa a 0 y se vuelve a llenar. `renderOnLoad(render)` guarda el estado en el módulo, que Vite deja en un chunk compartido: solo la primera llamada agrega la clase y la quita tras dos `requestAnimationFrame`. Si una llamada llega cuando ya terminó, solo renderiza; la barra ya se pintó en 0, así que la transición la llena igual. `CurrentShiftCard` cambió solo sus 3 últimas líneas. Se midió cuadro por cuadro en tres órdenes (normal, con ProgressStats retrasado 500 ms y con los scripts invertidos): `is-loading` se agrega y se quita una sola vez, y ninguna barra baja. **Las fases que agreguen barras deben usar `renderOnLoad`.**
- **Desvíos del prototipo:**
  - **Porcentaje truncado:** `toFixed(1)` redondea 99.95 a `100.0`. Se usa `Math.min(1000, Math.floor(completed * 1000 / total)) / 10` (enteros, sin error de coma flotante): 1999/2000 muestra `99.9 %`, y `100.0 %` solo al llegar a la meta. `aria-valuenow` lleva el mismo valor (`"99.9"`). El ancho de la barra sigue usando el valor exacto.
  - **Servicio terminado:** se conserva "¡Servicio terminado!" (el prototipo dice "Servicio terminado"). La etiqueta "A este ritmo terminarías en" (`#projection-label`, ID nuevo) se oculta con `hidden` en ese estado.
  - **`aria-live`:** `#projection-result-display` solo se reescribe si el texto cambia, para que un `shifts-updated` sin cambios no se anuncie de nuevo.
- **Markup:** `#completed-hours-display` y `#remaining-hours-display` son `<span>` con solo el número, seguidos de un `<small>h</small>` estático. La barra es `ProgressBar` con `id="progress-track"` y `fillId="progress-bar"`. `ProgressStats` renderiza dos `Panel` hermanos, sin envoltorio; los espacios los da el grid de `index.astro` (`gap-4`, y `lg:gap-6` entre columnas).
- **Para la Fase 6:** `ShiftHistory.astro` conserva `mt-4` en su `<section>`. Hoy deja 32px entre Proyección y el Historial en móvil, y desde 1024px el Historial empieza 16px más abajo que la tarjeta. Al rehacerlo, quita ese margen: el grid ya da los espacios.
- **Esfera en dos columnas (decisión pendiente):** las marcas llegan unos 20px a la derecha de la tarjeta y terminan unos 4px antes del Historial, como en el prototipo. El halo, en cambio, se recorta con un **corte vertical recto** en el borde del contenedor (100px a la derecha de la tarjeta), que cruza el título "Historial" y el lado izquierdo de su panel. El prototipo tiene el mismo corte (`inset: -120px -100px 0` con `overflow: hidden`). El corte también queda dentro del viewport entre 640 y 1023px, a la derecha de la tarjeta. Una opción es una máscara en `ShiftDial` que desvanezca los últimos ~80px del contenedor, en lugar de cortarlo. No se aplicó porque `ShiftDial` no es de esta fase.
- **Verificación manual pendiente:**
  - registrar entrada y salida, editar, eliminar, calcular y guardar ajustes con la UI real (aquí solo se simuló el cambio de `localStorage`);
  - que el lector de pantalla anuncie el resultado de la proyección al cambiar los selects y lea la barra ("Avance del servicio social, 37.2");
  - comparar con el prototipo en DevTools en tu navegador, y ver el corte del halo a 1280px;
  - selects nativos en iOS y Android.

### Fase 6 (2026-12-02)

- **Cómo se verificó:** `pnpm preview` y Chromium headless con un perfil temporal (ya borrado), zona horaria `America/Mexico_City` y `localStorage` sembrado por CDP. Casos: turno en curso, de 0 min, de 59 min con segundos en `startedAt`, de 4 h exactas, de más de 10 h, que cruza la medianoche, de más de un día (`+2 d`), uno en formato antiguo (`date`/`start`/`end`) y uno de enero, insertados fuera de orden. Las duraciones se compararon minuto a minuto con una reimplementación del render anterior (`Xh Ym`), igual que el orden. También: estado vacío con `[]` y sin claves, renders tras registrar entrada y salida, editar (formulario real) y eliminar (`confirm()` cancelado y aceptado), abrir filas con clic, Enter y Espacio, filas ≥ 64px (miden 69.5px) a 360, 390 y 1280 con el rango más largo en una línea, sin scroll horizontal, foco con Tab, hover y `:active` forzados (con `hover: hover`), reduced motion y capturas comparadas con el prototipo.
- **Fuera de la fase: `lib/dateNames.ts` (nuevo) y `TodayDate.astro`.** El helper exporta `formatLongDate` ("miércoles 2 de diciembre", lo usa `TodayDate`) y `formatShortDate` ("mié 2 dic", filas). Los nombres viven en arreglos fijos. `TodayDate` muestra el mismo texto que antes.
- **Markup:**
  - La sección usa `aria-labelledby="history-title"` (ID nuevo). Ya no lleva `mt-4`.
  - El encabezado se hace en `ShiftHistory.astro`, sin `PanelHeader`.
  - La lista y el estado vacío son `Panel` (`as="ul"` y `as="div"`).
  - Cada fila lleva en la plantilla la duración y una `<Tag active data-field="status">En curso</Tag>`; el script quita la que no aplica. No hay `innerHTML`.
  - El botón de la fila lleva `data-active` si el turno está en curso (sin estilos asociados, como en el prototipo).
  - El nombre accesible empieza con "Editar turno del" (`sr-only`).
- **Contador:** muestra "0 turnos" junto al estado vacío, como el prototipo.
- **Desvío menor del prototipo:** en el prototipo la tag de la fila va dentro de `.row__dur` y hereda su `letter-spacing: -0.03em`, así que se ve algo más apretada. Aquí la tag es hermana de la duración y se ve igual que la `Tag` de la tarjeta del turno.
- **Para la Fase 7:** `formatRange` (en `lib/shiftHistory.ts`) y `formatShortDate` sirven para el subtítulo `#edit-dialog-subtitle` (`${fecha}, ${rango en minúsculas}`) y para el texto de la confirmación de eliminar. El diálogo, `confirm()`, `setCustomValidity` y `reportValidity` no se tocaron.
- **Verificación manual pendiente:**
  - registrar, editar y eliminar con la UI real en tu navegador y en el celular;
  - lector de pantalla en las filas ("Editar turno del …");
  - hover y presión con mouse y táctil reales;
  - comparar con el prototipo en DevTools.

### Fase 7 (2026-12-02)

- **Cómo se verificó:** `pnpm preview` y Chromium headless con un perfil temporal (ya borrado), en en-US y es-MX (`--lang`), con zona horaria `America/Mexico_City`, `localStorage` sembrado por CDP y el service worker desactivado en la prueba. Datos: un turno de 4 h, uno de 3 h 40 min, uno de 20 min (0 h con redondeo a partir de 30), uno de 1 h, uno que cruza la medianoche y uno en curso. Casos:
  - los 3 errores, el mismo error dos veces, y corregirlo y guardar (con clic y con Enter);
  - editar un turno terminado y uno en curso, y terminar uno en curso dejando la fecha de salida vacía;
  - Esc, ×, Cancelar y backdrop en los dos diálogos, y arrastres de dentro hacia fuera y al revés;
  - eliminar cada turno comparando las horas realizadas antes y después con el texto;
  - foco al abrir, al cerrar, al cancelar y al eliminar, incluido el último turno;
  - Tab y Espacio, y reduced motion y reduced transparency emulados;
  - capturas a 360×800, 390×844, 1280×800 y 390×450 (teclado simulado), comparadas con el prototipo.
- **Fuera de lo previsto en la fase: `#history-title` lleva `tabindex="-1"`**, para recibir el foco al eliminar el último turno. Las filas no cambiaron.
- **Desvíos del prototipo:**
  - **La × es `type="button"` y llama a `close("cancel")`.** Como primer botón `submit` del formulario, era el botón por defecto: Enter en un campo cerraba sin guardar. El "Cerrar" anterior tenía el mismo fallo. Ahora Enter guarda.
  - **Columnas de fecha y hora iguales** (`grid-cols-2`, no `1.4fr / 1fr`). A 360px, la hora se cortaba en es-MX ("10:00 p.m.", 129px) y en en-US. Con columnas iguales, las dos caben (152px).
  - **Texto de eliminar:** "se restará 1 hora" en singular, y "No cambia tu progreso." si el turno terminado no suma horas (el prototipo diría "se restarán 0 horas").
  - Con el error de la entrada se marca solo el campo vacío.
- **Comportamiento:**
  - El texto de eliminar usa `countShiftHours(getShiftMinutes(…), minMinutesToRound)`, que es lo que ese turno suma en `getTotalHours`. Un turno en curso no suma. Se comprobó en cada eliminación: 4, 0 (en curso), 0 (20 min), 1, 4 y 4 h.
  - Un error repetido se vacía y se vuelve a escribir a los 100 ms, para que `role="alert"` lo anuncie otra vez. Mientras tanto se conserva la altura, así que los botones no saltan.
  - El backdrop cierra el diálogo solo si el `pointerdown` y el `click` caen fuera de su rectángulo. Así no lo cierra un arrastre que empiece dentro ni un clic en su barra de scroll. Esc es nativo y cierra solo el diálogo de arriba.
  - Foco:
    - Al abrir la edición va a la ×; al abrir la confirmación, a "Cancelar".
    - Al cancelar la confirmación vuelve a "Eliminar turno", con lo escrito intacto.
    - Al cerrar la edición va a la fila del mismo turno, que ya es un nodo nuevo. Al eliminar va a la fila siguiente o a la anterior, y si no quedan turnos, a `#history-title`.
  - **Reduced motion:** la regla global (`*, ::before, ::after`) no alcanza a `::backdrop`. Por eso el fade del backdrop lleva `motion-safe:`. Con `reduce`, `document.getAnimations()` queda vacío.
  - **Margen del `<dialog>`:** el preflight de Tailwind pone `margin: 0`, así que el `margin: auto` de los diálogos se pone a mano (`m-auto mb-0 sm:mb-auto`). Además, `glass-sheet` declara el borde completo, por eso el borde inferior de la hoja se quita con `max-sm:border-b-0!`.
- **`-webkit-backdrop-filter` (ver Fase 2):**
  - El build también lo quita de la condición de `@supports`, que queda como `not ((backdrop-filter…) or (backdrop-filter…))`. Así, en Safari e iOS 17 o anterior se aplica el fallback y la hoja, la nav y la tarjeta salen con fondo sólido `#141414`, sin blur. Se leen bien y no hay fallo funcional; solo se pierde el aspecto de vidrio.
  - En una prueba directa, lightningcss conserva el prefijo con los targets de Tailwind (Safari 16.4) y lo quita sin targets o solo con Chrome. Lo quita un paso posterior del build de Astro/Vite; no se identificó cuál. No se corrigió.
- **Teclado virtual:** en el celular, los campos de fecha y hora abren selectores nativos, no el teclado. Con un viewport de 390×450, la hoja mide `100dvh - 16px` y tiene scroll, y "Eliminar turno" se puede alcanzar.
- **Verificación manual pendiente:**
  - safe area inferior y selectores de fecha y hora en un iPhone y un Android reales;
  - que el lector de pantalla anuncie los errores, también el repetido, y lea los diálogos;
  - tocar el backdrop en iOS Safari;
  - comparar con el prototipo en DevTools en tu navegador;
  - registrar, calcular y guardar ajustes con la UI real.

### Fase 8 (2026-12-02)

- **Cómo se verificó:** `pnpm preview` y Chromium headless con perfiles temporales (ya borrados), zona horaria `America/Mexico_City`, `localStorage` sembrado por CDP y el service worker omitido en la prueba. Se escribió con eventos de teclado reales (selección, borrado, dígitos, Tab y Enter). Casos:
  - **Calculadora:**
    - 09:15 con 4 h, según `minMinutesToRound`: 12:46 sin ajustes guardados (31 por defecto), 12:16 con 0 y con 1, 12:45 con 30, 13:14 con 59 y 13:15 con 60. El valor se lee al pulsar, así que un cambio hecho en otra pestaña se aplica sin recargar.
    - Otros cálculos: 22:30 con 4 h da 02:01 (cruza la medianoche), y 08:00 con 12 h da 19:31.
    - Sin hora de entrada da `--:--`.
    - Proyección: vacía, sin total o con horas negativas da `--`. Con 120 de 480, 4 h y 5 días da los 4 formatos esperados.
  - **Ajustes:**
    - extremos válidos (1/0/0 y 9999/9999/60), comprobando lo guardado en `localStorage`;
    - "0480" y "1e3", que se guardan y se muestran como 480 y 1000;
    - 12 casos inválidos (vacío, 75, -1, 1.5, 60.5, 0, 10000, 480.5, 2.25…): mensaje en `blur`, `aria-invalid`, nada guardado, foco en el campo y estado vacío;
    - varios errores a la vez;
    - que el error se quite al escribir un valor válido, y que en un campo válido no aparezca hasta el `blur`;
    - la descripción accesible (pista + error) en el árbol de accesibilidad.
  - **Común:**
    - navegar con la nav entre las 3 páginas con turnos y ajustes guardados (sin errores en consola y sin cambios en `localStorage`);
    - Inicio con los ajustes nuevos: meta, horas realizadas y restantes, jornada del turno y selects de proyección;
    - Tab y foco visible;
    - Enter para enviar y calcular;
    - reduced motion;
    - capturas a 360, 390 y 1280 comparadas con el prototipo;
    - el campo de hora en en-US y en es-MX (con `LANGUAGE=es_MX`, porque en Linux `--lang` y `Emulation.setLocaleOverride` no cambian el formato del campo).
- **Desvío del prototipo: fila de la hora de salida en 1 columna por debajo de `sm`.** En es-MX, "10:00 p.m." necesita unos 139px. A 360 el campo medía 135 y se cortaba el punto final; desde 375 cabe (143), pero con poco margen, y en un dispositivo real cambian la fuente y el control. Los demás pares (números y selects) siguen en 2 columnas, como el prototipo.
- **Decisiones:**
  - **"Ajustes guardados."** se queda hasta que se edita cualquier campo (`input`/`change`), sin temporizador, para que no desaparezca antes de leerlo (WCAG 2.2.1). Al guardar dos veces seguidas, el texto se vacía y se vuelve a escribir a los 100 ms (mismo patrón que la Fase 7). Se comprobó con un `MutationObserver`. Un envío con errores también vacía el estado.
  - **La calculadora no cambió de lógica:** "Horas al día" y "Días a la semana" siguen empezando en 1 (el prototipo los toma de los ajustes; no se adoptó). Si las horas realizadas superan el total, el resultado es "0 meses, 0 semanas, 0 días" (o "0 días" / "0.0 semanas"), como antes. Un resultado igual al anterior no se vuelve a anunciar con `aria-live`.
  - **Sin cambios en `BaseLayout`:** la prop `subtitle` ya cubría los subtítulos. A 360 y 390, "Tu meta y tu jornada" cabe en la línea del título (alineado a la derecha) y "Para otra persona…" baja a la segunda línea. A 1280 los dos van en la misma línea. Es igual en el prototipo.
  - **IDs nuevos:** `#clock-out-calculator-title`, `#projection-calculator-title`, `#settings-status`, `#{id}-error` de los 3 números y `#min-minutes-to-round-input-hint`. `#clock-out-display` y `#projection-display` ahora son `<p>`. `#settings-form` es un `Panel as="form"`.
  - `renderDuration` no se usa: estas páginas no muestran duraciones. `getValidationMessage` no cambió.
- **Campo de hora con teclado:** en Chromium el campo de hora tiene 3 paradas de Tab (hora, minutos y a.m./p.m.) y una más en el icono del selector, que no muestra el anillo global. Es el control nativo.
- **Verificación manual pendiente:**
  - que el lector de pantalla anuncie "Ajustes guardados." (también la segunda vez) y lea la pista y el error al enfocar el campo;
  - campo de hora y teclado numérico en iOS y Android (ver §7);
  - comparar con el prototipo en DevTools en tu navegador;
  - registrar, editar y eliminar con la UI real.

## 7. Riesgos

- **Blur en Android de gama media:** si la nav da tirones al hacer scroll en un dispositivo real, baja el blur a 16px antes de quitar el efecto.
- **iOS 17 o anterior:** requiere `-webkit-backdrop-filter`. Decláralo junto a `backdrop-filter`.
- **Tailwind 4:** si algo de `@theme` o `@utility` no compila (por ejemplo, `@keyframes` dentro de `@theme` o `&` dentro de `@utility`), conserva los valores, ajusta la forma y anótalo en §6.
- **Fechas y horas nativas:** los inputs de fecha y hora se ven distinto en iOS y Android. Revísalos en un dispositivo real en las Fases 7 y 8. Para la Fase 8, prueba en el celular:
  - A 360px y en tu formato de hora (12 h, "p.m."), que "Hora de entrada" de la calculadora no se corte. Desde 640px va en 2 columnas.
  - Que el selector nativo de hora abra y que al elegir una hora no cambie el alto del campo (48px).
  - Que los campos numéricos de Ajustes y de la calculadora abran el teclado numérico (`inputmode="numeric"`) y que enfocarlos no haga zoom en iOS (texto de 16px). En iOS ese teclado no tiene signo menos ni punto: los errores de negativos y decimales solo se pueden provocar con teclado físico o pegando.
  - Que en iOS los campos numéricos no muestren flechas que tapen el texto, y que en Android "9999" y los placeholders "Ej. 120"/"Ej. 480" quepan a 360px.
