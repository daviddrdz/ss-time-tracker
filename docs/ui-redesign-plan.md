# Plan de rediseño de la UI: estilo glassy monocromático

Este documento es autosuficiente: cada fase se ejecuta en una sesión nueva de Claude Code que **no** tiene el contexto de la conversación donde se planeó. Antes de empezar cualquier fase, lee el documento completo (en especial §0, §7 y §8) y `CLAUDE.md`.

- **Referencia visual:** `docs/ui-prototypes/glass.html`. Ábrelo en el navegador y en modo móvil de DevTools. Es la fuente de verdad para lo que este documento no precise. `docs/ui-prototypes/brutalist.html` solo se conserva como registro de la comparación y no se implementa.
- **Alcance:** solo UI. No cambia la lógica de turnos, proyección ni ajustes, ni el formato de los datos en `localStorage`.

---

## 0. Reglas para todas las fases

1. Respeta `CLAUDE.md`: textos de la interfaz en español; código y comentarios en inglés; 4 espacios; alias `@/`; `$` de `@/lib/dom`; `loadShifts`/`saveShifts` y `getSettings`/`saveSettings`. **Nunca hagas commits, push ni `git add`.** Al terminar, propón máximo 4 commits.
2. **No cambies** `src/lib/shifts.ts`, `src/lib/storage.ts`, `src/lib/projection.ts`, `src/config/*` ni `src/types/*`. Si una fase cree necesitarlo, detente y pregunta.
3. **No agregues dependencias** a `package.json`. Las fuentes son archivos estáticos, no dependencias.
4. Conserva los IDs y atributos `data-*` que usan los scripts (§5). Si una fase cambia uno, actualiza en la misma fase el script que lo usa y anótalo en §8.
5. La app debe quedar funcional al terminar cada fase: `pnpm check` y `pnpm build` sin errores, y los flujos de registrar entrada y salida, editar, eliminar, calcular y guardar ajustes funcionando.
6. Solo modo oscuro. Solo grises. El rojo `danger` se usa únicamente para eliminar y para errores.
7. Al terminar la fase, actualiza la tabla de §7 y agrega en §8 las decisiones o pendientes que afecten a las siguientes.

### Verificación visual (todas las fases)
- `pnpm dev`. En Chrome DevTools, en modo dispositivo, revisa a **360×800** (Android), **390×844** (iPhone) y **1280×800** (escritorio).
- Navega solo con teclado (Tab y Shift+Tab, Enter, Esc): el foco debe verse siempre.
- Emula `prefers-reduced-motion: reduce` (DevTools → Rendering) y comprueba que no haya animaciones.
- Compara con `docs/ui-prototypes/glass.html` al mismo ancho.

---

## 1. Decisiones tomadas

### Respuestas del usuario
| Tema | Decisión |
|---|---|
| Dispositivo | Sobre todo el celular (Android, también iPhone), como PWA, en interiores con buena luz. |
| Qué ver primero | La hora de salida **y** el tiempo restante, con la misma importancia. |
| Modo de color | Solo oscuro por ahora. |
| Encabezados | Se pueden quitar o reducir. |
| Calculadora vs. Inicio | La Calculadora es para otra persona o un caso hipotético; Inicio muestra tus datos. Se conservan las dos y se distinguen por el texto. |
| Textos y formato | Se pueden ajustar (copy, decimales, unidades). |
| Navegación | Barra inferior tipo app, con iconos SVG en línea. Se **elimina la burbuja animada** y se usa la navegación más adecuada para el estilo. |
| Tipografía | Fuente propia alojada en el proyecto. Le gustan las monoespaciadas. Aprobó **Spline Sans** con **Spline Sans Mono**. |
| Animaciones | Solo funcionales (propuesta en §2.7, aprobada junto con el prototipo). |
| Escritorio | Una columna, salvo Inicio, que usa dos columnas desde 1024 px. |
| Color | Rojo para eliminar y para errores. Se permitió usar otros colores si hiciera falta, pero no se necesitan: el resto se resuelve en grises. |
| Confirmación de eliminar | Un `<dialog>` propio con el estilo de la app, en lugar de `confirm()`. |
| Favicon | Reemplazar el logo de Astro y agregar un icono `maskable`. |
| Estilo | **Glassy.** El brutalista se descartó porque, con todo grande y en negrita, cuesta distinguir qué es cada elemento. |
| Formatos y copy del prototipo | Aprobados ("1 h 23 min", barra de avance del turno, diálogo inferior, textos nuevos). |

### Concepto: "cristal de reloj"
Detrás del vidrio de la tarjeta **Turno de hoy** hay una esfera de reloj en grises. El arco va de tu hora de entrada a tu hora de salida y la aguja marca la hora actual. Así el vidrio tiene algo real que difuminar sin agregar color.

`backdrop-filter` se usa **solo** donde hay algo detrás: la tarjeta del turno (sobre la esfera), la navegación fija (sobre el contenido) y los diálogos (sobre la página). El resto de los paneles tiene el mismo aspecto, pero sin desenfoque, porque sobre fondo negro no se notaría y cuesta rendimiento.

### Cambios de estructura aprobados
- El encabezado grande pasa a ser compacto: título a la izquierda y metadato a la derecha. En Inicio, el título es **"Hoy"** y el metadato es la fecha actual.
- La navegación pasa de arriba a una barra inferior flotante. Se eliminan la burbuja y su script, y se agregan View Transitions nativas entre páginas (solo CSS).
- **Turno de hoy:** "Sales a las" en grande, "Te faltan" también grande (formato duración), una barra de avance del turno con marcas por hora, un selector "Jornada de hoy" y el botón principal.
- **Estadísticas** pasa a llamarse **Progreso** (realizadas, restantes, barra y porcentaje con 1 decimal) y tiene un panel separado de **Proyección**.
- **Historial:** filas con fecha y día de la semana, rango, duración y un chevron que indica que se puede editar. El turno activo muestra el tag "En curso".
- **Edición:** hoja inferior en móvil (centrada en escritorio), botón × para cerrar y errores en línea en rojo.
- **Eliminar:** un segundo diálogo de confirmación.
- **Ajustes:** errores en línea (sin las burbujas nativas) y mensaje "Ajustes guardados." con `role="status"`.

---

## 2. Sistema de diseño

### 2.1 Color

| Token (`@theme`) | Valor | Uso |
|---|---|---|
| `--color-black` | `#000000` | Fondo de la página, `theme-color`. |
| `--color-white` | `#ffffff` | Base de los blancos translúcidos (`bg-white/6`, etc.), anillo de foco. |
| `--color-canvas` | `#000000` | Fondo de `html` y `body`. |
| `--color-canvas-glow` | `#222222` | Centro del degradado radial superior del `body`. |
| `--color-canvas-mid` | `#0b0b0b` | Paso intermedio de ese degradado. |
| `--color-surface` | `#141414` | Relleno sólido cuando no hay `backdrop-filter` (fallback). |
| `--color-ink` | `#f5f5f5` | Texto principal y relleno del botón primario. |
| `--color-ink-muted` | `#bdbdbd` | Texto secundario: etiquetas, pistas, metadatos, labels de la nav. |
| `--color-ink-faint` | `#8f8f8f` | **Solo decorativo o deshabilitado** (marcas de la esfera, texto disabled). Nunca para texto necesario. |
| `--color-on-light` | `#0a0a0a` | Texto sobre el botón primario y sobre el botón rojo sólido. |
| `--color-stroke` | `rgb(255 255 255 / 0.12)` | Contorno de paneles, tags y nav (decorativo). |
| `--color-stroke-strong` | `rgb(255 255 255 / 0.4)` | Contorno de campos y botones secundarios (≥3:1, WCAG 1.4.11). |
| `--color-hairline` | `rgb(255 255 255 / 0.08)` | Divisores internos de paneles y filas. |
| `--color-danger` | `#ff6961` | **Solo** eliminar y errores. |

Rellenos translúcidos con el modificador de opacidad de Tailwind sobre `white`:
- `bg-white/6`: botón secundario y tag inactivo.
- `bg-white/8`: botón de icono, track de barras.
- `bg-white/10`: track del turno.
- `bg-white/14` o `bg-white/15`: tag activo e ítem activo de la nav.
- `bg-black/30`: fondo de campos.

**Contrastes verificados** (WCAG 2.x, en el peor fondo posible de cada superficie):

| Superficie (peor caso) | `ink` | `ink-muted` | `danger` |
|---|---|---|---|
| Página `#000` | 19.3:1 | 11.2:1 | 7.5:1 |
| Panel sin blur (≈`#2b2b2b`) | 13.0:1 | 7.5:1 | 5.0:1 |
| Tarjeta del turno sobre la esfera y el brillo (≈`#414141`) | 9.4:1 | 5.4:1 | 3.6:1 ✗ (no se usa rojo ahí) |
| Nav sobre un botón blanco (≈`#474747`) | 8.5:1 | 5.0:1 | (no se usa rojo) |
| Hoja o diálogo sobre página atenuada (≈`#272727`) | 13.7:1 | 8.0:1 | 5.3:1 |

Otros valores:
- `on-light` sobre `ink`: 18.2:1. `on-light` sobre `danger`: 7.0:1.
- Texto `danger` sobre el botón rojo tintado dentro de la hoja: 4.6:1.
- Borde de campo `stroke-strong` sobre panel: 3.6:1.

**Reglas que sostienen estos números (no las rompas):**
- La nav usa fondo `rgb(22 22 22 / 0.78)`. Con menos opacidad, `ink-muted` baja de 4.5:1 cuando la nav pasa sobre el botón blanco.
- `dialog::backdrop` debe ser `rgb(0 0 0 / 0.6)` o más oscuro. Si se aclara, el texto rojo de la hoja baja de 4.5:1.
- No pongas texto rojo dentro de la tarjeta del turno.

### 2.2 Tipografía

- **Spline Sans** (variable 300–700): texto.
- **Spline Sans Mono** (variable 300–700): horas, duraciones, cifras y datos pequeños (rangos, etiquetas de la barra del turno, porcentaje).
- Ambas tienen licencia SIL OFL 1.1, subconjunto latino, en `woff2`: 58 KB y 36 KB.
- Las unidades (`h`, `min`) dentro de una cifra van en Spline Sans, a 0.42 em, en `ink-muted` (utilidad `units`, §3).

| Token `--text-*` | Uso | Familia | Tamaño | Peso | Interlineado | Tracking |
|---|---|---|---|---|---|---|
| `display` | "Sales a las 11:35" | mono | `clamp(72px, 24vw, 120px)` | 300 | 1 | −0.07em |
| `figure-xl` | Resultado de "Hora de salida" en Calculadora | mono | `clamp(56px, 19vw, 88px)` | 300 | 1 | −0.06em |
| `figure` | "Te faltan", realizadas y restantes | mono | `clamp(32px, 10vw, 42px)` | 400 | 1 | −0.05em |
| `result` | Texto de la proyección | sans | 22px | 500 | 1.3 | −0.01em |
| `title` | `h1` de página (en `lg`, 40px) | sans | 32px | 600 | 1.1 | −0.03em |
| `sheet-title` | `h2` de diálogos | sans | 22px | 600 | 1.2 | −0.02em |
| `heading` | `h2` de paneles y secciones | sans | 17px | 600 | 1.3 | −0.01em |
| `body` (base) | Texto general, campos, botones (15px) | sans | 16px | 400 | 1.5 | 0 |
| `label` | Labels, pistas, metadatos, errores | sans | 14px | 400 (errores 500) | 1.4 | 0 |
| `data` | Rangos del historial y etiquetas de la barra del turno | mono | 13px | 400 | 1.4 | 0 |
| `nav` | Labels de la nav | sans | 12px | 600 | 1.2 | 0 |

- Usa `tabular-nums` en todas las cifras que cambian.
- Los campos usan **16px** para que iOS no haga zoom al enfocarlos.

### 2.3 Espaciado y layout
- Margen lateral: 16px, más `env(safe-area-inset-left/right)`. Base de 4px.
- Paneles:
  - Padding horizontal: 20px.
  - Encabezado: 18px arriba.
  - Bloques internos: 16px vertical.
  - Último bloque: 20px abajo.
- Separación entre paneles: 16px. Entre columnas en `lg`: 24px.
- Campo: label, 8px, control. Pista o error debajo, a 8px.
- Ancho máximo del contenido: **560px**. Inicio en `lg` (≥1024px): **1080px** con dos columnas (izquierda: Turno, Progreso y Proyección; derecha: Historial).
- Padding del `body`:
  - Arriba: `calc(env(safe-area-inset-top) + 20px)`.
  - Abajo: `calc(env(safe-area-inset-bottom) + 108px)`, para dejar espacio a la nav: 64px de alto, 12px de margen y 32px de aire.
- Áreas táctiles: 48px de alto en botones, campos e ítems de la nav (52px); 64px en filas del historial; 44px en el botón ×.

### 2.4 Bordes y radios
| Token `--radius-*` | Valor | Uso |
|---|---|---|
| `field` | 14px | Inputs y selects |
| `row` | 16px | Filas del historial (hover y foco) |
| `card` | 24px | Paneles y diálogo de confirmación |
| `sheet` | 28px | Hoja de edición (solo esquinas superiores en móvil) |
| `rounded-full` | — | Botones, tags, nav y sus ítems, botón × |

Los bordes son de 1px: `stroke` en paneles, `stroke-strong` en campos y botones secundarios, `hairline` en divisores.

### 2.5 Sombras y efectos
- `--shadow-panel`: `inset 0 1px 0 rgb(255 255 255 / 0.14), 0 24px 48px -24px rgb(0 0 0 / 0.9)`. Es el brillo superior del vidrio más la sombra de profundidad.
- `--shadow-glow`: `0 10px 28px -10px rgb(255 255 255 / 0.4)`. Solo para el botón primario.
- Relleno de las barras: `linear-gradient(90deg, rgb(255 255 255 / 0.45), #fff)` con `box-shadow: 0 0 14px rgb(255 255 255 / 0.45)` (turno) o `0 0 18px rgb(255 255 255 / 0.35)` (progreso).
- **Desenfoque** (`--blur-*`):
  - `glass` 20px: tarjeta del turno.
  - `nav` 24px: barra inferior.
  - `sheet` 28px: diálogos.
- Fondo de panel sin blur (`panel`): `linear-gradient(180deg, rgb(255 255 255 / 0.075), rgb(255 255 255 / 0.025))`.
- Fondo de la tarjeta del turno (`panel-glass`): `linear-gradient(180deg, rgb(255 255 255 / 0.1), rgb(255 255 255 / 0.03)), rgb(16 16 16 / 0.4)`, más el blur.
- Fondo de la nav: `rgb(22 22 22 / 0.78)` con blur. Fondo de los diálogos: `rgb(26 26 26 / 0.82)` con blur.
- **Fallback:** sin soporte de `backdrop-filter`, o con `prefers-reduced-transparency: reduce`, la tarjeta del turno, la nav y los diálogos usan `--color-surface` sólido.
- **Fondo del `body`:** `radial-gradient(120% 520px at 50% -80px, var(--color-canvas-glow) 0%, var(--color-canvas-mid) 55%, transparent 100%) no-repeat, var(--color-canvas)`. No uses `background-attachment: fixed` (falla en iOS).

### 2.6 La esfera (detrás de la tarjeta del turno)
- SVG con `viewBox="-100 -100 200 200"`.
- 60 marcas de r=88 a 94: menores en `#4d4d4d` de 0.7; cada 5, mayores desde r=81 en `#8f8f8f` de 1.4; extremos redondeados.
- Números 12, 3, 6 y 9 en r=68, Spline Sans Mono 300, 11px, `#5c5c5c`.
- Arco del turno en r=76, de 5px de grosor y extremos redondeados:
  - Track en `rgb(255 255 255 / 0.16)`, de la entrada a la salida.
  - Tramo transcurrido en `rgb(255 255 255 / 0.8)`, de la entrada a la hora actual.
- Aguja de la hora actual: desde el centro a r=56, `#d9d9d9`, 1.6, con un círculo central de r=2.6.
- Ángulo de una hora en grados: `((h % 12) + m / 60) * 30`, con 0° arriba.
- Sin turno activo, se ocultan los arcos y solo se ve la aguja.
- Posición:
  - Un contenedor `relative isolate` envuelve la tarjeta.
  - El fondo es `absolute -z-10 pointer-events-none overflow-hidden` con `inset: -120px -100px 0`. Se recorta en el borde inferior de la tarjeta para que la esfera no asome entre paneles.
  - El SVG va con `left: 50%; top: 120px; width: calc(100% - 124px); max-width: 640px; aspect-ratio: 1; transform: translate(-50%, -3%)`.
  - Lleva además un brillo: `right: -18%; top: -40px; width: 75%; aspect-ratio: 1; radial-gradient(closest-side, rgb(255 255 255 / 0.13), transparent)`.
- El `body` (o el contenedor de la página) necesita `overflow-x: clip` para que la esfera no genere scroll horizontal.
- Las marcas y los números se generan **en el frontmatter de Astro** (estáticos). El script solo actualiza los dos arcos y la aguja.

### 2.7 Movimiento

Con `prefers-reduced-motion: reduce` todo se desactiva, con una regla global (§3) más `@view-transition` en `none`.

| Momento | Animación | Duración y curva |
|---|---|---|
| Carga de Inicio | Las barras de turno y progreso crecen de 0 a su valor, una vez. | 0.9s, `ease-soft` |
| Registrar entrada o salida | "Settle" en la hora de salida y "Te faltan": de `opacity: 0; blur(6px); translateY(6px)` a su estado normal. | 0.5s, `ease-soft` |
| Tag "En curso" | Punto que pulsa (anillo que se expande) **3 veces** y se detiene. Más de 5s de movimiento exigiría poder pausarlo (WCAG 2.2.2). | 2.4s × 3 |
| Abrir la hoja de edición | Sube desde abajo (`translateY(100%)` → 0). En `sm`+, `pop-in`. | 0.32s, `ease-soft` |
| Abrir la confirmación | `pop-in`: `scale(0.94)` y `opacity: 0` → normal. | 0.22s, `ease-soft` |
| Backdrop de diálogos | Aparece con fade. | 0.25s, `ease-out` |
| Pulsar un botón | `scale(0.97)` (botón ×: `0.94`). | 0.12s |
| Hover y foco de campos, filas y nav | Transición de color, borde y sombra. | 0.15–0.2s |
| Cambio de página | Crossfade con View Transitions entre documentos (`@view-transition { navigation: auto; }`). La nav tiene `view-transition-name: nav` y no parpadea. Firefox lo ignora y navega normal. | 0.18s |

`--ease-soft: cubic-bezier(0.2, 0.8, 0.2, 1)`. Cerrar un diálogo no se anima.

### 2.8 Estados

| Elemento | Hover (`@media (hover: hover)`) | Focus visible | Active | Disabled | Error |
|---|---|---|---|---|---|
| Botón primario | `bg-white` | Outline 2px blanco, offset 3px | `scale(0.97)` | Sin relleno: borde `stroke`, texto `ink-faint`, sin glow ni escala | — |
| Botón secundario | `bg-white/12` | Igual | Igual | Igual | — |
| Botón danger (contorno) | `rgb(255 105 97 / 0.18)` | Outline en `danger` | Igual | Igual | — |
| Botón danger sólido | `#ff8079` | Outline en `danger` | Igual | — | — |
| Input y select | Borde `white/60` | Borde blanco, `ring` de 4px `white/12` y outline 2px blanco con offset 2px | — | Borde `stroke`, texto `ink-faint` | Borde `danger`, `ring` de 4px `rgb(255 105 97 / 0.14)`, outline en `danger`, `aria-invalid="true"` y mensaje con icono |
| Fila del historial | `bg-white/6` | Outline blanco, offset −2px | `bg-white/8` | — | — |
| Ítem de la nav | Texto blanco | Outline blanco, offset −2px | — | — | — |
| Ítem activo de la nav | — | — | `bg-white/15`, texto blanco, brillo `inset 0 1px 0 white/18`, `aria-current="page"` | — | — |

**Vacío:**
- Historial sin turnos: panel con "Aún no hay turnos." y, en `ink-muted`, "Cuando registres tu entrada, cada turno aparecerá aquí."
- Turno sin entrada: tag "Sin turno", hora "--:--" y "Te faltan" "--" en `ink-muted`, barra vacía con etiquetas "Entrada" y "Salida", pista "Registra tu entrada al llegar y aquí verás a qué hora sales." y botón "Registrar entrada".
- Calculadora sin calcular: "--:--" y "--".

**Mensajes de error** (texto exacto):

| Caso | Mensaje |
|---|---|
| Campo numérico vacío o no numérico | "Escribe un número." |
| Fuera de rango | "Usa un número entre {min} y {max}." |
| Decimal donde se pide un entero | "Usa un número entero." |
| Edición sin fecha u hora de entrada | "Indica la fecha y la hora de entrada." |
| Edición: otro turno en curso | "Ya hay otro turno en curso. Registra su salida primero." (texto actual) |
| Edición: salida antes de la entrada | "La salida debe ser posterior a la entrada." (texto actual) |

---

## 3. Tokens en Tailwind 4 (`src/styles/global.css`)

Borrador a implementar en la Fase 1. La paleta por defecto de Tailwind (`zinc`, `red`, …) **se mantiene hasta la Fase 9**, porque los componentes aún no migrados la usan. En la Fase 9 se agrega `--color-*: initial;` al inicio del bloque `@theme`, así cualquier color fuera del sistema deja de existir.

```css
@import "tailwindcss";

@font-face {
    font-family: "Spline Sans";
    src: url("/fonts/spline-sans.woff2") format("woff2");
    font-weight: 300 700;
    font-display: swap;
}

@font-face {
    font-family: "Spline Sans Mono";
    src: url("/fonts/spline-sans-mono.woff2") format("woff2");
    font-weight: 300 700;
    font-display: swap;
}

@theme {
    /* Phase 9 adds here: --color-*: initial; */
    --color-black: #000000;
    --color-white: #ffffff;
    --color-canvas: #000000;
    --color-canvas-glow: #222222;
    --color-canvas-mid: #0b0b0b;
    --color-surface: #141414;
    --color-ink: #f5f5f5;
    --color-ink-muted: #bdbdbd;
    --color-ink-faint: #8f8f8f;
    --color-on-light: #0a0a0a;
    --color-stroke: rgb(255 255 255 / 0.12);
    --color-stroke-strong: rgb(255 255 255 / 0.4);
    --color-hairline: rgb(255 255 255 / 0.08);
    --color-danger: #ff6961;

    --font-sans: "Spline Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    --font-mono: "Spline Sans Mono", ui-monospace, "SFMono-Regular", Menlo, monospace;

    --text-display: clamp(72px, 24vw, 120px);
    --text-display--line-height: 1;
    --text-display--letter-spacing: -0.07em;
    --text-display--font-weight: 300;
    --text-figure-xl: clamp(56px, 19vw, 88px);
    --text-figure-xl--line-height: 1;
    --text-figure-xl--letter-spacing: -0.06em;
    --text-figure-xl--font-weight: 300;
    --text-figure: clamp(32px, 10vw, 42px);
    --text-figure--line-height: 1;
    --text-figure--letter-spacing: -0.05em;
    --text-result: 22px;
    --text-result--line-height: 1.3;
    --text-result--letter-spacing: -0.01em;
    --text-result--font-weight: 500;
    --text-title: 32px;
    --text-title--line-height: 1.1;
    --text-title--letter-spacing: -0.03em;
    --text-title--font-weight: 600;
    --text-sheet-title: 22px;
    --text-sheet-title--line-height: 1.2;
    --text-sheet-title--letter-spacing: -0.02em;
    --text-sheet-title--font-weight: 600;
    --text-heading: 17px;
    --text-heading--line-height: 1.3;
    --text-heading--letter-spacing: -0.01em;
    --text-heading--font-weight: 600;
    --text-label: 14px;
    --text-label--line-height: 1.4;
    --text-data: 13px;
    --text-data--line-height: 1.4;
    --text-nav: 12px;
    --text-nav--line-height: 1.2;
    --text-nav--font-weight: 600;

    --radius-field: 14px;
    --radius-row: 16px;
    --radius-card: 24px;
    --radius-sheet: 28px;

    --blur-glass: 20px;
    --blur-nav: 24px;
    --blur-sheet: 28px;

    --shadow-panel: inset 0 1px 0 rgb(255 255 255 / 0.14), 0 24px 48px -24px rgb(0 0 0 / 0.9);
    --shadow-glow: 0 10px 28px -10px rgb(255 255 255 / 0.4);

    --ease-soft: cubic-bezier(0.2, 0.8, 0.2, 1);

    --animate-sheet-in: sheet-in 0.32s var(--ease-soft);
    --animate-pop-in: pop-in 0.22s var(--ease-soft);
    --animate-fade-in: fade-in 0.25s ease-out;
    --animate-settle: settle 0.5s var(--ease-soft);
    --animate-breathe: breathe 2.4s ease-out 3;

    @keyframes sheet-in { from { transform: translateY(100%); } }
    @keyframes pop-in { from { transform: scale(0.94); opacity: 0; } }
    @keyframes fade-in { from { opacity: 0; } }
    @keyframes settle { from { opacity: 0; filter: blur(6px); transform: translateY(6px); } }
    @keyframes breathe {
        0% { box-shadow: 0 0 0 0 rgb(255 255 255 / 0.5); }
        100% { box-shadow: 0 0 0 8px rgb(255 255 255 / 0); }
    }
}

/* Panels: same look everywhere; only panel-glass blurs. */
@utility panel {
    position: relative;
    border: 1px solid var(--color-stroke);
    border-radius: var(--radius-card);
    background: linear-gradient(180deg, rgb(255 255 255 / 0.075), rgb(255 255 255 / 0.025));
    box-shadow: var(--shadow-panel);
}

@utility panel-glass {
    background: linear-gradient(180deg, rgb(255 255 255 / 0.1), rgb(255 255 255 / 0.03)), rgb(16 16 16 / 0.4);
    -webkit-backdrop-filter: blur(var(--blur-glass));
    backdrop-filter: blur(var(--blur-glass));
}

@utility glass-nav {
    background: rgb(22 22 22 / 0.78); /* ≥0.78 keeps ink-muted at 4.5:1 over white buttons */
    -webkit-backdrop-filter: blur(var(--blur-nav));
    backdrop-filter: blur(var(--blur-nav));
}

@utility glass-sheet {
    background: rgb(26 26 26 / 0.82);
    -webkit-backdrop-filter: blur(var(--blur-sheet));
    backdrop-filter: blur(var(--blur-sheet));
}

/* Units inside figures: <span>1</span><small>h</small> */
@utility units {
    & small {
        margin-inline: 0.18em 0.4em;
        font-family: var(--font-sans);
        font-size: 0.42em;
        font-weight: 500;
        letter-spacing: 0;
        color: var(--color-ink-muted);
    }
}

@utility select-chevron {
    padding-right: 40px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23bdbdbd' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 14px center;
    background-size: 16px;
}

@layer base {
    :root { color-scheme: dark; }

    html {
        background: var(--color-canvas);
        -webkit-text-size-adjust: 100%;
        -webkit-tap-highlight-color: transparent;
    }

    body {
        overflow-x: clip;
        background:
            radial-gradient(120% 520px at 50% -80px, var(--color-canvas-glow) 0%, var(--color-canvas-mid) 55%, transparent 100%) no-repeat,
            var(--color-canvas);
        color: var(--color-ink);
        -webkit-font-smoothing: antialiased;
    }

    :focus-visible { outline: 2px solid var(--color-white); outline-offset: 3px; }

    html:has(dialog[open]) { overflow: hidden; }

    /* iOS centers date/time values; keep them aligned with other fields. */
    ::-webkit-date-and-time-value { text-align: left; }
}

@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .panel-glass, .glass-nav, .glass-sheet { background: var(--color-surface); }
}

@media (prefers-reduced-transparency: reduce) {
    .panel-glass, .glass-nav, .glass-sheet {
        -webkit-backdrop-filter: none;
        backdrop-filter: none;
        background: var(--color-surface);
    }
}

@view-transition { navigation: auto; }

::view-transition-old(root),
::view-transition-new(root) { animation-duration: 0.18s; }

@media (prefers-reduced-motion: reduce) {
    @view-transition { navigation: none; }

    *, *::before, *::after {
        animation-duration: 0.01ms !important;
        animation-iteration-count: 1 !important;
        transition-duration: 0.01ms !important;
        scroll-behavior: auto !important;
    }
}
```

Uso: `text-display`, `font-mono`, `rounded-card`, `backdrop-blur-glass`, `shadow-panel`, `ease-soft`, `animate-sheet-in`, `text-ink-muted`, `border-stroke-strong`, `bg-white/6`, `panel panel-glass`, `units`, `select-chevron`.

Si algún detalle de sintaxis de Tailwind 4 no compila (por ejemplo `@keyframes` dentro de `@theme`, o anidar `&` en `@utility`), ajústalo manteniendo los valores y anótalo en §8.

---

## 4. Cambios por componente y página

Leyenda: **R** = reutilizar tal cual · **M** = modificar · **N** = nuevo · **E** = eliminar.

### `src/components/ui/`
| Archivo | Acción | Cambio |
|---|---|---|
| `Icon.astro` | N | `name: "clock" \| "calculator" \| "sliders" \| "close" \| "alert" \| "chevron-right"`, más `class`. SVG 24×24, `fill="none"`, `stroke="currentColor"`, `stroke-width` 1.75, extremos y uniones redondeados, `aria-hidden="true"`. Paths en §4.1. |
| `Button.astro` | M | Variantes `primary \| secondary \| danger \| danger-solid`; `size: "md" \| "lg"` (48/56px). `rounded-full`, `font-semibold`, 15px (lg: 17px), `px-[22px]`, transición de `transform`. Estados en §2.8. Sigue con `type="button"` por defecto y pasa `...rest`. |
| `IconButton.astro` | N | Botón redondo de 44×44, `bg-white/8`, borde `stroke`. Props: `label` (obligatorio, va a `aria-label`) y `icon` (nombre de `Icon`). Pasa `...rest` (para `type`, `value`, `formnovalidate`). |
| `Input.astro` | M | `h-12 w-full rounded-field border border-stroke-strong bg-black/30 px-3.5 text-base text-ink appearance-none`, más hover, focus y `aria-[invalid=true]:` de §2.8. Quitar `[color-scheme:dark]` (pasa a `:root`). |
| `Select.astro` | M | Las mismas clases que `Input`, más `select-chevron cursor-pointer`. |
| `Field.astro` | M | Label en `text-label text-ink-muted`. Props nuevas: `hint?: string` (renderiza `<p id={`${labelFor}-hint`}>`) y `error?: boolean` (renderiza `<p id={`${labelFor}-error`} class="… text-danger font-medium" hidden><Icon name="alert" class="size-[18px] shrink-0"/><span data-msg></span></p>`). Quien usa el campo debe poner `aria-describedby` en el input con esos IDs. |
| `Panel.astro` | N | Props: `as?: "section" \| "div" \| "form" \| "ul"` (por defecto `section`), `glass?: boolean` (agrega `panel-glass`) y `class`, más `...rest` (ids, `data-*`, `aria-*`). Clase base: `panel`. |
| `PanelHeader.astro` | N | `<div class="flex min-h-10 items-center justify-between gap-3 px-5 pt-[18px]">`. Props: `title` y `titleId`. Renderiza `<h2 id={titleId} class="text-heading">` y un slot a la derecha (tag o metadato). |
| `Tag.astro` | N | Pill `inline-flex items-center gap-2 rounded-full border border-stroke bg-white/6 px-3 py-1 text-[13px] font-semibold text-ink-muted`. Prop `active?: boolean`: `bg-white/14 border-white/22 text-white`. Prop `live?: boolean`: agrega el punto `before:` de 7px blanco con `animate-breathe`. En la tarjeta del turno, el estado se controla con `group-data-[state=active]:` desde la tarjeta (`group`). |
| `ProgressBar.astro` | N | Props: `id` (track con `role="progressbar"`, `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow="0"`), `fillId`, `label` (`aria-label`), `size: "sm" \| "md"` (6px o 10px, track `bg-white/10` o `bg-white/8`) y `ticksId?` (contenedor `absolute inset-0` para las marcas del turno). Relleno en §2.5, con `transition-[width] duration-900 ease-soft`. |
| `HoursSelect.astro`, `DaysSelect.astro` | R | Sin cambios (heredan de `Select`). |
| `ProjectionFormatSelect.astro` | M | Mismos `value`. Textos: `detailed` → "Meses, semanas y días", `days` → "Días", `weeks` → "Semanas", `months` → "Meses". |

### 4.1 Paths de los iconos (viewBox 24)
- `clock`: `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`
- `calculator`: `<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.5 7.5h7M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01"/>`
- `sliders`: `<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>`
- `close`: `<path d="M6 6l12 12M18 6L6 18"/>`
- `alert`: `<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>`
- `chevron-right`: `<path d="M9 6l6 6-6 6"/>`

### `src/lib/` (solo código de UI nuevo; la lógica existente no se toca)
| Archivo | Acción | Contenido |
|---|---|---|
| `durationDisplay.ts` | N | `renderDuration(target: HTMLElement, totalMinutes: number): void`. Construye con el DOM, **sin `innerHTML`**: `<span>1</span><small>h</small> <span>23</span><small>min</small>`. Si hay horas, los minutos van con 2 dígitos; si `hours === 0`, solo `<span>23</span><small>min</small>`. Usa `splitMinutes` de `@/lib/shifts`. |
| `fieldError.ts` | N | `getValidationMessage(input): string` (mensajes de §2.8, a partir de `input.validity`). `showError(errorEl, message, inputs)`: muestra u oculta `errorEl`, escribe en su `[data-msg]` y pone o quita `aria-invalid="true"` en `inputs`. `validateField(input): boolean`: busca `#${input.id}-error` y llama a `showError`. |
| `shiftDial.ts` | N | `updateShiftDial(state: { start: Date; clockOut: Date; now: Date } \| null): void`. Actualiza `#shift-dial-track`, `#shift-dial-done` (atributo `d`, arco de §2.6) y `#shift-dial-hand` (`x2`, `y2`). Con `null`, oculta los arcos y mueve la aguja a `new Date()`. |
| `shiftHistory.ts` | M | Fases 6 y 7 (ver abajo). |

### `src/layouts/BaseLayout.astro` (M)
- Props: `title`, `heading`, `subtitle?` y `wide?: boolean` (Inicio). Agregar `<slot name="meta" />`, que se usa cuando no hay `subtitle`.
- `<meta name="theme-color" content="#000000">` y `<meta name="color-scheme" content="dark">`. Mantener `apple-mobile-web-app-status-bar-style: black-translucent`.
- Precargar la fuente principal: `<link rel="preload" href="/fonts/spline-sans.woff2" as="font" type="font/woff2" crossorigin>`.
- Favicon (Fase 9): `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` más el PNG de 192 como alternativa.
- Estructura:
  - `<body>` con el padding de §2.3, incluidas las safe areas laterales.
  - `<header class="mx-auto flex max-w-[560px] flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 mb-5">` con `<h1 class="text-title lg:text-[40px]">` y el metadato en `text-label text-ink-muted`.
  - `<main class="mx-auto max-w-[560px]">`. Con `wide`, header y main usan `lg:max-w-[1080px]`.
  - `<Nav />` **después** de `<main>`.

### `src/components/layout/`
| Archivo | Acción | Cambio |
|---|---|---|
| `Nav.astro` | M | Reescritura: barra inferior flotante. `<nav aria-label="Navegación principal" class="glass-nav fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-50 w-[min(calc(100%-32px),420px)] -translate-x-1/2 rounded-full border border-stroke p-1.5 shadow-panel [view-transition-name:nav]">`. Dentro, `<ul class="grid grid-cols-3 gap-1">` con `<a>` de 52px, `rounded-full`, columna con `Icon` de 22px y label en `text-nav`; activo con `aria-current="page"` y los estilos de §2.8. La página activa se calcula con la lógica actual de `currentPath`. **Se elimina el `<script>` completo**, junto con `#main-nav`, `#nav-bubble`, `data-nav-index` y `data-active`. |
| `TodayDate.astro` | N | `<p id="today-display" class="text-label text-ink-muted"></p>` con un script que escribe `new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long" }).format(new Date())` y lo refresca en `visibilitychange`. Se usa en Inicio con `slot="meta"`, porque la fecha no puede calcularse en el build estático. |

### `src/components/shifts/`
| Archivo | Acción | Cambio |
|---|---|---|
| `ShiftDial.astro` | N | El fondo de §2.6: brillo más SVG `#shift-dial`. Las marcas y los números se generan en el frontmatter. Contiene `<path id="shift-dial-track">`, `<path id="shift-dial-done">`, `<line id="shift-dial-hand">` y el círculo central. Todo con `aria-hidden="true"`. |
| `CurrentShiftCard.astro` | M | Estructura de §6 (Inicio). Contenedor `relative isolate` → `<ShiftDial />` → `<Panel glass id="shift-card" data-state="idle\|active" class="group">`. En el script:<br>• `render()` además actualiza `data-state`, `#shift-tag`, la barra `#shift-progress` y `#shift-progress-fill` (avance = `(now − startedAt) / (clockOut − startedAt)`, entre 0 y 100), las marcas en `#shift-ticks` (una `<span>` por hora completa: `Math.floor((minutesToReach − 1) / 60)` marcas en `left: (i·60 / minutesToReach)·100%`), `#shift-start-label` ("Entraste HH:MM" o "Entrada"), `#shift-end-label` (salida o "Salida") y `#shift-hint` (visible sin turno); usa `renderDuration` en `#time-remaining-display` (idle: "--"); y llama a `updateShiftDial`.<br>• En el clic de `#register-button`, antes de `saveShifts`, reinicia la clase `is-stamped` en `#shift-card` (quitar, forzar reflow y agregar). Esa clase aplica `animate-settle` a la hora de salida y a "Te faltan".<br>• Textos: "Jornada de hoy", "Sales a las", "Te faltan". |
| `ShiftHistory.astro` | M | Fase 6. `section-head` con `h2` "Historial" y `#history-count` a la derecha. `<ul id="history-list">` como `Panel as="ul"` con `p-1.5` y `li + li` con `border-t border-hairline`. `#history-empty-message` como `Panel` con el texto de §2.8. Plantilla de fila en §6. |
| `ShiftEditDialog.astro` | M | Fase 7. Hoja inferior. Ver §6 (Diálogos). |
| `DeleteConfirmDialog.astro` | N | Fase 7. `<dialog id="delete-confirm-dialog">`. Ver §6. |

### `src/components/stats/ProgressStats.astro` (M)
Dos `Panel`: **Progreso** y **Proyección**.
- Los displays muestran solo el número; la unidad va en el markup: `<span id="completed-hours-display"></span><small>h</small>` dentro de un contenedor `units font-mono text-figure`.
- `#goal-hours-display` → `Meta ${totalHours} h`.
- `#progress-percentage-display` → `${percentage.toFixed(1)} %`.
- `#progress-track` recibe `aria-valuenow`.
- "Servicio terminado" sin signos de exclamación.
- Textos: "Horas al día", "Días a la semana", "Mostrar en", "A este ritmo terminarías en". Los IDs se conservan (§5).

### `src/components/calculator/` (M) y `src/components/settings/SettingsForm.astro` (M)
Fase 8. Ver §6.

### `astro.config.mjs` (M)
- `globPatterns: ['**/*.{css,js,html,svg,png,ico,txt,woff2}']` (Fase 1).
- `theme_color` y `background_color`: `'#000000'` (Fase 1).
- Icono maskable (Fase 9): `{ src: '/icon-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }`.

### `public/` (M)
- Fase 1: `public/fonts/spline-sans.woff2`, `public/fonts/spline-sans-mono.woff2` y las licencias `public/fonts/OFL-SplineSans.txt` y `public/fonts/OFL-SplineSansMono.txt`.
- Fase 9:
  - `favicon.svg` se reemplaza.
  - `favicon.ico` se elimina (es el logo de Astro).
  - Se agrega `icon-maskable-512x512.png`.

---

## 5. IDs y `data-*` que usan los scripts

Los IDs con prefijo `calc-` o `settings-` en el prototipo **no** se copian: en `src/` cada página tiene los suyos.

| Archivo / script | Se conservan | Se agregan | Se eliminan |
|---|---|---|---|
| `Nav.astro` | — | — | `#main-nav`, `#nav-bubble`, `a[data-nav-index]`, `data-active` (junto con el script, Fase 2) |
| `CurrentShiftCard.astro` | `#clock-out-display`, `#shift-hours-select`, `#register-button`, `#time-remaining-display` | `#shift-card[data-state]`, `#shift-tag`, `#shift-progress`, `#shift-progress-fill`, `#shift-ticks`, `#shift-start-label`, `#shift-end-label`, `#shift-hint`, `#shift-dial`, `#shift-dial-track`, `#shift-dial-done`, `#shift-dial-hand` | — |
| `ProgressStats.astro` | `#completed-hours-display`, `#remaining-hours-display`, `#goal-hours-display`, `#progress-bar` (relleno), `#progress-percentage-display`, `#hours-per-day-select`, `#days-per-week-select`, `#projection-format-select`, `#projection-result-display` | `#progress-track` | — |
| `ShiftHistory.astro` + `lib/shiftHistory.ts` | `#history-list`, `#history-empty-message`, `#shift-row-template`, `button[data-shift-id]`, `[data-field="date"\|"range"\|"duration"]` | `#history-count`, `data-active` en la fila del turno en curso | — |
| `ShiftEditDialog.astro` + `lib/shiftHistory.ts` | `#edit-dialog`, `#edit-form`, `#edit-id-input`, `#edit-start-date-input`, `#edit-start-time-input`, `#edit-end-date-input`, `#edit-end-time-input`, `#delete-shift-button`, botones `value="cancel"` y `value="save"` | `#edit-dialog-title`, `#edit-dialog-subtitle`, `#edit-hint`, `#edit-error` (`[data-msg]`) | — |
| `DeleteConfirmDialog.astro` | — | `#delete-confirm-dialog`, `#delete-confirm-title`, `#delete-confirm-text`, botones `value="cancel"` y `value="confirm"` | — |
| `ClockOutCalculator.astro` | `#start-time-input`, `#shift-hours-select`, `#clock-out-display`, `#calculate-clock-out-button` | — | — |
| `ProjectionCalculator.astro` | `#completed-hours-input`, `#total-hours-input`, `#hours-per-day-select`, `#days-per-week-select`, `#projection-format-select`, `#projection-display`, `#calculate-projection-button` | — | — |
| `SettingsForm.astro` | `#settings-form`, `#total-hours-input`, `#initial-hours-input`, `#min-minutes-to-round-input`, `#default-shift-hours-select`, `#days-per-week-select`, `#save-settings-button` | `#<id>-error` en los tres inputs numéricos, `#min-minutes-to-round-input-hint`, `#settings-status` | — |
| `TodayDate.astro` | — | `#today-display` | — |

---

## 6. Páginas

### Inicio (`src/pages/index.astro`)
- `BaseLayout` con `heading="Hoy"`, sin `subtitle`, con `wide` y `<TodayDate slot="meta" />`. El `title` sigue siendo "SS Time Tracker".
- Layout: `<div class="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-6">`. Columna 1 (`grid gap-4`): `CurrentShiftCard`, `ProgressStats`. Columna 2: `ShiftHistory`.

**Turno de hoy**, de arriba abajo:
1. `PanelHeader` "Turno de hoy" con `Tag` (`#shift-tag`): "En curso" activo con punto, o "Sin turno".
2. "Sales a las" (`text-label text-ink-muted`) y `#clock-out-display` (`font-mono text-display tabular-nums`, `-ml-[0.04em]`).
3. "Te faltan" y `#time-remaining-display` (`units font-mono text-figure`).
4. Barra del turno (`ProgressBar size="sm"`, con `pt-[22px]`). Las marcas miden 1×14px en `white/40` y sobresalen 4px. Debajo, la fila de etiquetas en `font-mono text-data text-ink-muted`. Después, `#shift-hint`.
5. Fila "Jornada de hoy" (label 15px a la izquierda, `#shift-hours-select` con `w-auto min-w-[9.5em]` a la derecha), separada por `border-t border-hairline`, con margen de 18px arriba.
6. `#register-button`: `Button variant="primary" size="lg"` de ancho completo, con margen de 16px arriba y 20px abajo y a los lados. Textos: "Registrar entrada" y "Registrar salida".

**Progreso:**
- `PanelHeader` "Progreso" con `#goal-hours-display` a la derecha.
- Dos columnas con el número (`units font-mono text-figure`) y debajo "realizadas" o "restantes". Las separa `border-l border-hairline`.
- Fila con la barra (`size="md"`) y `#progress-percentage-display` (`font-mono`, 15px, `min-w-[4.4em] text-right`).

**Proyección:**
- `PanelHeader` "Proyección".
- "A este ritmo terminarías en" y `#projection-result-display` (`text-result`, `aria-live="polite"`).
- Dos `Field` en columnas (Horas al día y Días a la semana) y `Field` "Mostrar en".

**Historial:**
- Encabezado fuera del panel: `h2` "Historial" y `#history-count` ("6 turnos"; usa singular y plural).
- Plantilla de fila:
  ```html
  <li>
      <button type="button" data-shift-id class="grid w-full min-h-16 grid-cols-[minmax(0,1fr)_auto_18px] items-center gap-3 rounded-row px-3.5 py-3 text-left …">
          <span class="sr-only">Editar turno del</span>
          <span class="grid min-w-0 gap-0.5">
              <span data-field="date" class="font-semibold"></span>
              <span data-field="range" class="font-mono text-data text-ink-muted"></span>
          </span>
          <span data-field="duration" class="units font-mono text-[17px] tracking-[-0.03em] whitespace-nowrap text-right"></span>
          <Icon name="chevron-right" class="size-[18px] text-ink-muted" />
      </button>
  </li>
  ```
- Formatos (en `createShiftRow`; **solo presentación**):
  - **Fecha:** `"lun 30 nov"`, con arreglos fijos en el archivo: `["dom","lun","mar","mié","jue","vie","sáb"]` y `["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"]`. Así no depende de cómo cada navegador abrevia en `es-MX`.
  - **Rango:** `"08:00 – 12:31"` con guion largo y espacios. Si cruza de día, `"22:15 – 02:20 (+1 d)"`. Turno en curso: `"Entrada 08:04"`.
  - **Duración:** `renderDuration` (`4 h 05 min`). En curso: `<span class="…tag activo…">En curso</span>`, creado con el DOM. Reemplaza "Activo".
  - **Fila del turno en curso:** `button.toggleAttribute("data-active", !shift.endedAt)`.
  - **Contador:** `renderHistory` actualiza `#history-count`.

### Diálogos (Fase 7)

**`ShiftEditDialog.astro`:**
- `<dialog id="edit-dialog" aria-labelledby="edit-dialog-title" class="glass-sheet …">`.
- **Móvil:**
  - `m-auto mb-0 w-full max-w-[560px] rounded-t-sheet border border-b-0 border-stroke shadow-panel animate-sheet-in`.
  - `backdrop:bg-black/60 backdrop:animate-fade-in`.
  - `max-h-[calc(100dvh-env(safe-area-inset-top)-16px)] overflow-auto`.
- **`sm`+:** `sm:mb-auto sm:rounded-sheet sm:border-b sm:animate-pop-in`.
- `<form id="edit-form" method="dialog" novalidate class="grid gap-4 px-5 pt-2.5 pb-[calc(20px+env(safe-area-inset-bottom))]">`. Solo en móvil, lleva arriba una barra decorativa de 40×4px en `white/25`.
- **Cabecera:**
  - `h2#edit-dialog-title` "Editar turno" (`text-sheet-title`).
  - Debajo, `#edit-dialog-subtitle` (`text-label text-ink-muted`), por ejemplo "jue 26 nov, 14:10 – 18:02".
  - A la derecha, `IconButton type="submit" value="cancel" formnovalidate label="Cerrar" icon="close"`.
- `#edit-id-input` oculto.
- **Entrada y salida:** dos `<fieldset class="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] gap-2">` con `<legend>` "Entrada" o "Salida" (`text-label text-ink-muted mb-2`) y labels `sr-only` ("Fecha de entrada", "Hora de entrada", "Fecha de salida", "Hora de salida"). Los inputs llevan `aria-describedby="edit-error"`; el de hora de salida, además, `edit-hint`.
- `#edit-hint`: "Deja la hora de salida vacía si el turno sigue en curso."
- `#edit-error`: `role="alert"`, oculto, con `Icon` alert y `[data-msg]`.
- **Acciones** (`grid gap-2.5`):
  - `Button type="submit" value="save" variant="primary"` "Guardar cambios", de ancho completo.
  - `Button id="delete-shift-button" variant="danger"` "Eliminar turno", de ancho completo, con margen de 6px arriba.
  - Ya no hay botón "Cerrar" de texto; lo reemplaza la ×.

**`DeleteConfirmDialog.astro`:**
- `<dialog id="delete-confirm-dialog" aria-labelledby="delete-confirm-title" aria-describedby="delete-confirm-text" class="glass-sheet m-auto w-[calc(100%-40px)] max-w-[360px] rounded-card border border-stroke shadow-panel animate-pop-in backdrop:bg-black/60">`.
- `<form method="dialog" class="grid gap-2.5 p-5 pt-6">`, con:
  - `h2` "¿Eliminar este turno?" (20px, 600).
  - `p#delete-confirm-text` (15px, `ink-muted`).
  - `grid grid-cols-2 gap-2.5 mt-2.5` con `Button type="submit" value="cancel" variant="secondary" autofocus` "Cancelar" y `Button type="submit" value="confirm" variant="danger-solid"` "Eliminar".
- Se renderiza junto a `ShiftEditDialog` dentro de `ShiftHistory.astro`.

**Cambios en `lib/shiftHistory.ts` (Fase 7), solo UI:**
- `openEditDialog`: llena `#edit-dialog-subtitle` y limpia el error con `showError(editError, "", [])`. Quitar `setCustomValidity`.
- `rejectEnd` → `showError(editError, message, [endDateInput, endTimeInput])` más `event.preventDefault()`. El caso "otro turno en curso" marca solo `endTimeInput`.
- Sin `startedAt`: además de `preventDefault`, mostrar "Indica la fecha y la hora de entrada." marcando los inputs de entrada.
- `editForm` `input`: si el error está visible, ocultarlo (reemplaza `setCustomValidity("")`).
- `deleteButton` click:
  - Ya no usa `confirm()`.
  - Calcula las horas con `getShiftMinutes` y `countShiftHours(minutes, getSettings().minMinutesToRound)` (solo lectura).
  - Escribe `#delete-confirm-text`:
    - Terminado: "Se borrará el turno del {lun 30 nov} y se restarán {n hora/horas} de tu progreso. No se puede deshacer."
    - En curso: "Se borrará el turno en curso del {fecha}. No se puede deshacer."
  - Pone `returnValue = ""` y llama a `showModal()`.
- `confirmDialog` `close`: si `returnValue === "confirm"`, ejecuta la misma eliminación de hoy (`saveShifts(loadShifts().filter(...))`) y `editDialog.close()`.
- Clic en el backdrop (`event.target === dialog`) cierra cada diálogo con `close("cancel")`.

### Calculadora (`src/pages/calculator.astro`, Fase 8)
- `BaseLayout` con `heading="Calculadora"` y `subtitle="Para otra persona o un caso hipotético"`. Contenido en `grid gap-4`.

**`ClockOutCalculator`:** `Panel` con `PanelHeader` "Hora de salida".
- Dos `Field` en columnas: "Hora de entrada" y "Jornada".
- `Button` de ancho completo "Calcular salida".
- Bloque de resultado (`border-t border-hairline`, `min-h-[110px]`) con "Saldría a las" y `#clock-out-display` (`font-mono text-figure-xl`, `aria-live="polite"`).

**`ProjectionCalculator`:** `Panel` "Proyección de término".
- Campos en columnas: "Horas realizadas" con "Horas a cumplir" (`inputmode="numeric"`), y "Horas al día" con "Días a la semana".
- "Mostrar en".
- `Button` "Calcular proyección".
- Resultado con "Terminaría en" y `#projection-display` (`text-result`, `aria-live="polite"`).
- La lógica de los scripts no cambia.

### Ajustes (`src/pages/settings.astro`, Fase 8)
- `BaseLayout` con `heading="Ajustes"` y `subtitle="Tu meta y tu jornada"`.
- `<form id="settings-form" novalidate>` como `Panel as="form"`.
- **Campos** (labels nuevos):
  - "Total de horas del servicio social" (`error`).
  - "Horas que ya tenías antes de usar la app" (`error`).
  - "Minutos mínimos para contar una hora extra" (`error` y `hint`: "Con 0, cualquier minuto extra suma una hora. Con 60, nunca se redondea.").
  - En dos columnas: "Jornada habitual" y "Días a la semana".
  - Inputs numéricos con `inputmode="numeric"` y el `aria-describedby` correspondiente.
- **Script:**
  - En `blur`, `validateField(input)`.
  - En `input`, si ya tiene `aria-invalid`, revalidar.
  - En `submit`, `preventDefault`, validar todos y, si alguno falla, enfocar el primero y no guardar. Si todo está bien, `saveSettings` y `fillForm` como hoy.
  - `#settings-status` (`role="status"`, centrado, 14px) muestra "Ajustes guardados." durante 3 s. **El texto del botón ya no cambia.**

---

## 7. Fases

### Tabla de progreso
| Fase | Nombre | Estado | Fecha | Notas |
|---|---|---|---|---|
| 1 | Fundamentos: tokens, fuentes, layout base y PWA | Pendiente | | |
| 2 | Navegación inferior e iconos | Pendiente | | |
| 3 | Primitivas de UI | Pendiente | | |
| 4 | Inicio: Turno de hoy y esfera | Pendiente | | |
| 5 | Inicio: Progreso, Proyección y layout | Pendiente | | |
| 6 | Inicio: Historial | Pendiente | | |
| 7 | Diálogos de edición y de eliminar | Pendiente | | |
| 8 | Calculadora y Ajustes | Pendiente | | |
| 9 | Iconos, limpieza y verificación final | Pendiente | | |

Estados: Pendiente · En curso · Hecha · Hecha con pendientes (detallar en §8).

**Cierre de cada fase:**
1. Verificar los criterios de aceptación.
2. Marcar la fila de la tabla con la fecha.
3. Anotar en §8 lo que afecte a otras fases.
4. Seguir "Después de cada cambio" de `CLAUDE.md`: `pnpm check`, `git status` y `git diff`, y la propuesta de máximo 4 commits.

---

### Fase 1: Fundamentos (tokens, fuentes, layout base y PWA)
**Objetivo:** tener el sistema de diseño disponible, las fuentes funcionando offline, el fondo negro con degradado y el encabezado compacto con safe areas.

**Depende de:** nada.

**Archivos:** `src/styles/global.css`, `src/layouts/BaseLayout.astro`, `src/components/layout/TodayDate.astro` (nuevo), `src/pages/index.astro` (solo `heading`/`subtitle`/`wide` y `TodayDate`), `astro.config.mjs`, `public/fonts/*` (nuevos).

**Tareas:**
- [ ] Extraer las fuentes del prototipo (son las mismas de Google Fonts, subconjunto latino):
  ```bash
  mkdir -p public/fonts && python3 - <<'EOF'
  import base64, pathlib, re
  html = pathlib.Path("docs/ui-prototypes/glass.html").read_text()
  fonts = dict(re.findall(r'font-family: "([^"]+)"; src: url\(data:font/woff2;base64,([A-Za-z0-9+/=]+)\)', html))
  pathlib.Path("public/fonts/spline-sans.woff2").write_bytes(base64.b64decode(fonts["Spline Sans"]))
  pathlib.Path("public/fonts/spline-sans-mono.woff2").write_bytes(base64.b64decode(fonts["Spline Sans Mono"]))
  EOF
  file public/fonts/*.woff2   # Debe decir "Web Open Font Format (Version 2)"; 57984 y 36476 bytes
  ```
- [ ] Descargar las licencias: `curl -sSo public/fonts/OFL-SplineSans.txt https://raw.githubusercontent.com/google/fonts/main/ofl/splinesans/OFL.txt` y `curl -sSo public/fonts/OFL-SplineSansMono.txt https://raw.githubusercontent.com/google/fonts/main/ofl/splinesansmono/OFL.txt`.
- [ ] `global.css` completo según §3, **sin** `--color-*: initial`.
- [ ] `astro.config.mjs`: agregar `woff2` a `globPatterns`; `theme_color` y `background_color` en `'#000000'`.
- [ ] `BaseLayout.astro`:
  - [ ] Metas (`theme-color` `#000000`, `color-scheme`) y `preload` de la fuente.
  - [ ] Quitar `bg-zinc-950 text-white` del `body` (los pone `global.css`).
  - [ ] Padding con safe areas (§2.3).
  - [ ] Header compacto, `wide` y `<slot name="meta" />` (§4).
  - [ ] Dejar `<Nav />` donde está por ahora (la Fase 2 la mueve).
- [ ] `TodayDate.astro` y su uso en `index.astro` (`heading="Hoy"`, `wide`).

**Fuera de alcance:** la nav, los componentes y la paleta por defecto (no se borra).

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores.
- [ ] `dist/sw.js` (o el manifiesto de precache) incluye los dos `.woff2`: `grep -o 'fonts/[a-z-]*\.woff2' dist/sw.js`.
- [ ] Toda la app se ve en Spline Sans. En DevTools → Network, las fuentes vienen de `/fonts/`.
- [ ] Inicio muestra "Hoy" y la fecha real. Calculadora y Ajustes muestran su título compacto.
- [ ] Fondo negro con degradado superior; `theme-color` `#000000` en el HTML y en el manifest.
- [ ] Con `pnpm preview`, en DevTools → Application, poner offline y recargar: la app carga y las fuentes siguen bien.
- [ ] Sin scroll horizontal a 360 px.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 1 (Fundamentos). Usa docs/ui-prototypes/glass.html como referencia visual. Al terminar, verifica los criterios de aceptación, actualiza la tabla de progreso y §8 del plan, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 2: Navegación inferior e iconos
**Objetivo:** barra inferior flotante de vidrio con iconos, sin burbuja ni retraso al navegar, y con crossfade nativo entre páginas.

**Depende de:** Fase 1.

**Archivos:** `src/components/ui/Icon.astro` (nuevo), `src/components/layout/Nav.astro`, `src/layouts/BaseLayout.astro` (mover `<Nav />` después de `<main>`).

**Tareas:**
- [ ] `Icon.astro` con los 6 iconos de §4.1.
- [ ] Reescribir `Nav.astro` según §4. Borrar el `<script>` y los atributos que solo usaba él (§5).
- [ ] Mover `<Nav />` al final del `body`.
- [ ] Comprobar que `@view-transition` (ya en `global.css`) hace el crossfade y que la nav no parpadea gracias a `view-transition-name: nav`.

**Fuera de alcance:** el contenido de las páginas.

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores. No queda código que referencie `nav-bubble` ni `data-nav-index`: `grep -rn "nav-bubble\|data-nav-index" src` vacío.
- [ ] A 360 y 390 px la nav flota a 12 px del borde inferior más la safe area, sin tapar contenido al final del scroll.
- [ ] La página activa se marca con fondo `white/15` y `aria-current="page"`. Navegar es inmediato.
- [ ] En Chrome hay crossfade de unos 0.18 s; con reduced motion, no. En Firefox navega normal.
- [ ] Foco visible en cada ítem con Tab. Cada ítem mide al menos 48 px de alto.
- [ ] Al pasar sobre texto o el botón blanco al hacer scroll, los labels siguen legibles (fondo de la nav con opacidad 0.78).

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 2 (Navegación inferior e iconos). Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 3: Primitivas de UI
**Objetivo:** dejar listos y con estilo final los componentes reutilizables y los helpers de UI. Las páginas pueden verse mezcladas (paneles viejos con campos nuevos) hasta las fases siguientes.

**Depende de:** Fases 1 y 2 (usa `Icon`).

**Archivos:**
- Modificados: `src/components/ui/Button.astro`, `Input.astro`, `Select.astro`, `Field.astro`, `ProjectionFormatSelect.astro`.
- Nuevos: `src/components/ui/IconButton.astro`, `Panel.astro`, `PanelHeader.astro`, `Tag.astro`, `ProgressBar.astro`, `src/lib/durationDisplay.ts`, `src/lib/fieldError.ts`.

**Tareas:**
- [ ] `Button` (variantes, tamaños y estados de §2.8). Revisar los usos actuales: `variant="danger"` del diálogo sigue funcionando y `variant="secondary"` de "Cerrar" también, hasta la Fase 7.
- [ ] `Input`, `Select` (con `select-chevron`) y `Field` (`hint` y `error`).
- [ ] `IconButton`, `Panel`, `PanelHeader`, `Tag`, `ProgressBar` según §4.
- [ ] `durationDisplay.ts` y `fieldError.ts` según §4, con JSDoc breve en inglés.
- [ ] Textos de `ProjectionFormatSelect`.
- [ ] Ajustar los usos de `Field` con `hint` en `SettingsForm` para que no se rompan. El rediseño completo de Ajustes es de la Fase 8.

**Fuera de alcance:** cambiar el markup de las tarjetas o paneles de las páginas.

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores.
- [ ] En todas las páginas, inputs y selects miden 48 px, usan texto de 16 px (sin zoom en iOS), tienen borde visible y foco visible, y los selects muestran el chevron.
- [ ] Botones con la forma y los estados nuevos. El botón danger se ve rojo solo con contorno y tinte.
- [ ] Todos los flujos siguen funcionando: registrar, editar, eliminar (todavía con `confirm()`), calcular y guardar ajustes.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 3 (Primitivas de UI). Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 4: Inicio, Turno de hoy y esfera
**Objetivo:** la tarjeta principal tal como en el prototipo: vidrio sobre la esfera, hora de salida y tiempo restante grandes, barra del turno, estados activo y sin turno, y animación al registrar.

**Depende de:** Fase 3.

**Archivos:** `src/components/shifts/CurrentShiftCard.astro`, `src/components/shifts/ShiftDial.astro` (nuevo), `src/lib/shiftDial.ts` (nuevo).

**Tareas:**
- [ ] `ShiftDial.astro`: marcas y números generados en el frontmatter, arcos y aguja con IDs (§2.6).
- [ ] `shiftDial.ts`: `updateShiftDial` (§4).
- [ ] Markup de `CurrentShiftCard` según §6, con `Panel glass`, `PanelHeader`, `Tag live`, `ProgressBar size="sm"`, `Field` o label en línea y `Button size="lg"`.
- [ ] Script: ampliar `render()` (§4) sin cambiar cómo se calculan `clockOut` y `remainingMinutes`, ni los listeners de cambio de jornada, `visibilitychange`, el intervalo de 30 s y `SHIFT_UPDATED_EVENT`.
- [ ] Animación `is-stamped` en el clic de registrar.
- [ ] La barra se llena una vez al cargar, de 0 al valor. Con reduced motion no se anima.

**Fuera de alcance:** Progreso, Proyección e Historial (siguen con el estilo anterior).

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores.
- [ ] Con turno activo: tag "En curso" con un punto que pulsa 3 veces; "Sales a las HH:MM"; "Te faltan X h YY min" (o "YY min"); la barra avanza y tiene una marca por hora; etiquetas "Entraste HH:MM" y "HH:MM".
- [ ] Sin turno: "Sin turno", "--:--", "--", barra vacía, pista visible y botón "Registrar entrada".
- [ ] Registrar entrada y salida funciona igual que antes (mismos datos en `localStorage`; compáralos en DevTools → Application) y dispara la animación "settle".
- [ ] Cambiar "Jornada de hoy" con turno activo actualiza la salida, la barra y el arco.
- [ ] La esfera se ve nítida en los márgenes laterales y difuminada bajo la tarjeta. No asoma por debajo de la tarjeta, no tapa el encabezado y no genera scroll horizontal (360, 390, 1280).
- [ ] El arco va de la entrada a la salida y la aguja marca la hora actual.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 4 (Inicio: Turno de hoy y esfera). Compara con docs/ui-prototypes/glass.html a 390 px. Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 5: Inicio, Progreso, Proyección y layout
**Objetivo:** paneles de Progreso y Proyección, y las dos columnas de Inicio en escritorio.

**Depende de:** Fase 3. Se recomienda después de la Fase 4.

**Archivos:** `src/components/stats/ProgressStats.astro`, `src/pages/index.astro`.

**Tareas:**
- [ ] Markup de Progreso y Proyección según §6, con dos `Panel`.
- [ ] Script: números sin "h" (la unidad va en el markup), `Meta N h`, `toFixed(1) + " %"`, `aria-valuenow` en `#progress-track`, "Servicio terminado". El cálculo no cambia.
- [ ] Layout de `index.astro` (§6) con `lg:grid-cols-2`.

**Fuera de alcance:** Historial.

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores.
- [ ] Los números coinciden con los de antes del cambio para los mismos datos.
- [ ] Cambiar Horas al día, Días a la semana o Mostrar en actualiza la proyección y **no** cambia los ajustes guardados.
- [ ] A 1280 px: dos columnas, con Turno, Progreso y Proyección a la izquierda e Historial a la derecha. A 390 px: una columna en ese orden.
- [ ] La barra de progreso se llena una vez al cargar.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 5 (Inicio: Progreso, Proyección y layout). Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 6: Inicio, Historial
**Objetivo:** lista de turnos con el formato nuevo y estado vacío.

**Depende de:** Fase 3.

**Archivos:** `src/components/shifts/ShiftHistory.astro`, `src/lib/shiftHistory.ts` (solo `createShiftRow`, `renderHistory` y los formateadores de fecha y rango).

**Tareas:**
- [ ] Markup: encabezado con `#history-count`, `Panel as="ul"` y estado vacío (§6, §2.8).
- [ ] Plantilla de fila de §6.
- [ ] `shiftHistory.ts`: fecha "lun 30 nov", rango con "–" y "(+1 d)", "Entrada HH:MM" en curso, duración con `renderDuration`, tag "En curso", `data-active`, contador con plural. **No tocar** la lógica del diálogo (Fase 7).

**Fuera de alcance:** los diálogos.

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores.
- [ ] Orden y datos iguales que antes. Un turno que cruza la medianoche muestra "(+1 d)".
- [ ] Cada fila mide al menos 64 px, tiene chevron y hover o foco visibles, y al tocarla abre el diálogo (todavía con el estilo anterior).
- [ ] Sin turnos (borra `shifts` en DevTools): se ve el estado vacío. Con turnos: la lista y el contador.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 6 (Inicio: Historial). Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 7: Diálogos de edición y de eliminar
**Objetivo:** hoja de edición de vidrio con errores en línea, y confirmación propia en lugar de `confirm()`.

**Depende de:** Fases 3 y 6.

**Archivos:** `src/components/shifts/ShiftEditDialog.astro`, `src/components/shifts/DeleteConfirmDialog.astro` (nuevo), `src/components/shifts/ShiftHistory.astro` (incluir el nuevo diálogo), `src/lib/shiftHistory.ts` (solo la parte de diálogos).

**Tareas:**
- [ ] Markup de los dos diálogos según §6, con `IconButton`, `Button` y `Icon`.
- [ ] `shiftHistory.ts`: subtítulo, errores en línea con `showError`, `novalidate`, caso sin entrada, confirmación con texto calculado, eliminación al confirmar y cierre al tocar el backdrop (§6).
- [ ] Verificar que el scroll del fondo queda bloqueado con el diálogo abierto (`html:has(dialog[open])`).

**Fuera de alcance:** cambiar las reglas de validación (las mismas tres de hoy, más el mensaje cuando falta la entrada).

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores. `grep -n "confirm(" src/lib/shiftHistory.ts` no encuentra llamadas a `window.confirm`.
- [ ] A 390 px el diálogo sube desde abajo, respeta la safe area inferior y se ve el vidrio. A 1280 px aparece centrado.
- [ ] Salida anterior a la entrada: el error aparece en rojo con icono, los inputs de salida quedan en rojo, el lector lo anuncia (`role="alert"`) y el diálogo no se cierra. Al escribir, el error desaparece.
- [ ] Con otro turno en curso y la salida vacía, aparece el mensaje correspondiente.
- [ ] Eliminar abre la confirmación con el foco en "Cancelar". "Cancelar", Esc o tocar fuera no borran nada. "Eliminar" borra el turno, cierra ambos diálogos y actualiza las estadísticas.
- [ ] Guardar cambios funciona igual que antes (mismos datos en `localStorage`).
- [ ] La × cierra sin validar.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 7 (Diálogos de edición y de eliminar). Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 8: Calculadora y Ajustes
**Objetivo:** las dos páginas restantes con paneles, textos nuevos, resultados anunciados y validación en línea en Ajustes.

**Depende de:** Fase 3.

**Archivos:** `src/pages/calculator.astro`, `src/pages/settings.astro`, `src/components/calculator/ClockOutCalculator.astro`, `src/components/calculator/ProjectionCalculator.astro`, `src/components/settings/SettingsForm.astro`.

**Tareas:**
- [ ] Calculadora según §6. Los scripts no cambian salvo, si hace falta, los textos.
- [ ] Ajustes según §6: `novalidate`, `Field` con `error` y `hint`, `aria-describedby`, `validateField`, `#settings-status`. Quitar el cambio de texto del botón.
- [ ] `subtitle` de ambas páginas.

**Fuera de alcance:** cambiar límites o saneamiento (`sanitizeSettings` no se toca).

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores.
- [ ] Calculadora: con 09:15 y 4 horas (redondeo 31 por defecto) da 12:46. La proyección da lo mismo que antes.
- [ ] Ajustes:
  - Escribir 75 en minutos y salir del campo muestra "Usa un número entre 0 y 60.".
  - Guardar con errores no guarda y enfoca el primer campo inválido.
  - Con valores válidos guarda, muestra "Ajustes guardados." y los valores guardados coinciden con lo esperado (DevTools → Application → `settings`).
- [ ] Todo es legible a 360 px y no hay labels cortados.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 8 (Calculadora y Ajustes). Al terminar, verifica los criterios, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

### Fase 9: Iconos, limpieza y verificación final
**Objetivo:** favicon propio, icono maskable, bloquear colores fuera del sistema y revisión completa.

**Depende de:** Fases 1 a 8.

**Archivos:** `public/favicon.svg`, `public/favicon.ico` (eliminar), `public/icon-maskable-512x512.png` (nuevo), `astro.config.mjs`, `src/layouts/BaseLayout.astro`, `src/styles/global.css` y cualquier archivo con clases residuales.

**Tareas:**
- [ ] Reemplazar `public/favicon.svg` por:
  ```svg
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
      <rect width="64" height="64" rx="14" fill="#000"/>
      <circle cx="32" cy="32" r="20" fill="none" stroke="#fff" stroke-width="4.5"/>
      <path d="M32 32V18M32 32l8.5-10" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="32" cy="32" r="3" fill="#fff"/>
  </svg>
  ```
- [ ] Eliminar `public/favicon.ico`. En `BaseLayout`, `<link rel="icon" href="/favicon.svg" type="image/svg+xml">` más `<link rel="icon" href="/icon-192x192.png" sizes="192x192">`.
- [ ] Generar el icono maskable con contenido en la zona segura del 80%: `magick public/icon-512x512.png -resize 80% -background black -gravity center -extent 512x512 public/icon-maskable-512x512.png`. Si no hay ImageMagick, usar `rsvg-convert` o Chromium headless. Agregarlo al manifest con `purpose: 'maskable'`. Revisarlo en https://maskable.app (subir el archivo) o en DevTools → Application → Manifest.
- [ ] Agregar `--color-*: initial;` al inicio de `@theme`. Ejecutar `pnpm build` y buscar residuos: `grep -rnE "(zinc|red|gray|neutral|slate|stone|amber|green|blue)-[0-9]" src`. Reemplazar por tokens. `text-white`, `bg-white/N` y `bg-black/N` sí son válidos, porque `white` y `black` están definidos.
- [ ] Recorrer la verificación final (§10) y anotar resultados en §8.

**Criterios de aceptación:**
- [ ] `pnpm check` y `pnpm build` sin errores. No queda ninguna clase de la paleta por defecto.
- [ ] La pestaña muestra el reloj nuevo. El manifest lista el icono maskable y Chrome no muestra advertencias en Application → Manifest.
- [ ] Toda la verificación final (§10) en verde.

**Prompt:**
```
Lee docs/ui-redesign-plan.md completo y CLAUDE.md. Ejecuta solo la Fase 9 (Iconos, limpieza y verificación final). Al terminar, verifica los criterios y la verificación final, actualiza la tabla de progreso y §8, y sigue "Después de cada cambio" de CLAUDE.md.
```

---

## 8. Notas entre fases

Cada sesión agrega aquí, con la fecha y la fase, las decisiones tomadas, los desvíos respecto al plan y los pendientes.

- _(vacío)_

---

## 9. Riesgos

| Riesgo | Mitigación |
|---|---|
| `backdrop-filter` en Android de gama media: la nav fija vuelve a difuminar en cada frame de scroll. | Blur solo en la tarjeta del turno, la nav y los diálogos (nunca en listas). Radios de 20–28px. Fallback sólido con `@supports` y `prefers-reduced-transparency`. Si hay tirones en un dispositivo real, bajar `--blur-nav` a 16px antes de quitar el efecto. |
| iOS ≤17 necesita `-webkit-backdrop-filter`. | Las utilidades de §3 declaran ambas propiedades. |
| El contraste en vidrio depende de lo que haya detrás. | Respetar las tres reglas de §2.1 (nav ≥0.78, backdrop ≥0.6, sin rojo en la tarjeta del turno). Revisar con DevTools → contraste al terminar cada fase. |
| Fuentes sin conexión. | `woff2` en `globPatterns` (Fase 1) y comprobar el precache en `dist/sw.js`. `registerType: 'autoUpdate'` actualiza el SW en la siguiente visita. |
| Parpadeo de fuente (FOUT) al cargar. | `font-display: swap` más `preload` de Spline Sans. Los fallbacks del sistema tienen métricas parecidas. |
| Romper scripts por IDs. | Tabla de §5. Cada fase prueba todos los flujos. `$` lanza un error claro si falta un elemento (revisar la consola). |
| Fecha de Inicio calculada en el build (Astro genera HTML estático). | `TodayDate` la calcula en el cliente. |
| Scroll horizontal por la esfera. | `overflow-x: clip` en `body` y el fondo recortado (§2.6). |
| View Transitions no soportadas (Firefox) o con bfcache. | Es una mejora progresiva solo con CSS: sin soporte se navega normal. Ya no hay JS de navegación que restaurar en `pageshow`. |
| Animación de diálogos al cerrar o `@starting-style`. | No se anima el cierre (evita estados inconsistentes entre navegadores). |
| Al quitar la paleta por defecto se rompen clases olvidadas. | Se hace al final (Fase 9) con `grep`. |
| Campos de fecha y hora con estilos nativos distintos en iOS y Android. | `appearance-none`, `h-12`, alineación a la izquierda (§3). Revisar en un dispositivo real en las Fases 7 y 8. |
| Tailwind 4: sintaxis de `@theme` y `@utility`. | Si algo no compila, mantener los valores, ajustar la forma y anotarlo en §8. |

---

## 10. Verificación final (Fase 9)

**Build y datos**
- [ ] `pnpm check` y `pnpm build` sin errores ni advertencias nuevas.
- [ ] Con datos existentes en `localStorage` (incluido uno del formato antiguo, si lo tienes), la app los muestra igual que antes. Registrar, editar y eliminar escriben el mismo formato (`id`, `startedAt`, `endedAt`, `plannedHours`).
- [ ] `git diff --stat` no muestra cambios en `src/lib/shifts.ts`, `src/lib/storage.ts`, `src/lib/projection.ts`, `src/config/*` ni `src/types/*`.

**PWA y offline**
- [ ] `pnpm preview`, instalar la PWA, poner offline y recargar las tres páginas: todo carga con las fuentes correctas.
- [ ] `theme-color` y `background_color` en `#000000`. Splash y barra de estado negras en Android. En iOS, el contenido no queda bajo el notch ni bajo la barra de inicio.

**Accesibilidad (WCAG AA)**
- [ ] Contraste de §2.1 comprobado con DevTools en: nav sobre el botón blanco, tarjeta del turno, hoja de edición con error, Ajustes con error.
- [ ] Navegación completa con teclado: orden lógico, foco visible en todos los controles, Esc cierra los diálogos y el foco vuelve a la fila que abrió el diálogo.
- [ ] Lector de pantalla (TalkBack o VoiceOver):
  - Las filas se anuncian como "Editar turno del lun 30 nov…".
  - Los errores se anuncian.
  - "Ajustes guardados." se anuncia.
  - Las barras se anuncian como progressbar con su valor.
  - La esfera se ignora.
- [ ] Áreas táctiles: botones, campos y nav ≥48px; filas ≥64px; × ≥44px.
- [ ] `prefers-reduced-motion: reduce`: no hay animaciones ni crossfade.
- [ ] Zoom del navegador al 200%: sin texto cortado ni solapado a 390 px.

**Visual** (comparar con `docs/ui-prototypes/glass.html`)
- [ ] 360×800, 390×844 y 1280×800 en las tres páginas, con turno activo, sin turno y con historial vacío.
- [ ] El único color además de los grises es el rojo, y solo en "Eliminar turno", "Eliminar" y los errores.
