# CLAUDE.md

PWA para registrar y controlar horas de servicio social. Sin backend: los datos se guardan en `localStorage`.

**Stack:** Astro 7, TypeScript (strict), Tailwind CSS 4, `@vite-pwa/astro`, pnpm, Node >= 22.12.

## Comandos

- `pnpm dev`: servidor de desarrollo
- `pnpm check`: verificación de tipos
- `pnpm build`: build de producción

## Estructura (`src/`)

- `pages/`, `layouts/`: rutas y layout base
- `components/`: agrupados por función; los reutilizables van en `ui/`
- `lib/`: lógica de turnos, proyección, almacenamiento y DOM
- `config/`: valores por defecto y ajustes
- `types/`: tipos compartidos

## Convenciones

- Textos de la interfaz en español; código y comentarios en inglés.
- Usa el alias `@/` en los imports y 4 espacios de indentación en `src/`.
- Reutiliza los componentes de `components/ui/` antes de crear nuevos.
- Obtén elementos del DOM con `$` de `@/lib/dom`.
- Accede a turnos con `loadShifts` / `saveShifts` y a ajustes con `getSettings` / `saveSettings`.
- No rompas la compatibilidad con datos ya guardados: si cambia su formato, agrega la migración.

## Restricciones de Git (obligatorio)

- **NUNCA hagas commits ni push**, aunque la tarea parezca terminada.
- No ejecutes `git add` ni otros comandos que modifiquen el repositorio o su historial. Los commits los hago yo.

## Después de cada cambio

1. Ejecuta `pnpm check`.
2. Ejecuta `git status` y revisa todos los archivos modificados, nuevos y eliminados (usa `git diff` para ver los cambios).
3. Propón cómo agrupar **todos** los archivos pendientes en commits, **máximo 4**. Usa solo los necesarios y agrupa por cambio lógico.
4. Escribe cada mensaje **en inglés**, con el formato de Conventional Commits del repositorio, por ejemplo `feat(nav): animate active bubble between pages`.

Formato de la propuesta:

**Commit 1:** `type(scope): message`
- `path/to/file`

Cada archivo aparece en un solo commit. Si un archivo mezcla cambios distintos, inclúyelo en un solo commit cuyo mensaje los cubra. Si no hay cambios pendientes, indícalo.
