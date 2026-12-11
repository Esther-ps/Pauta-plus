# Guía de estilo visual de pauta+

Identidad **sanitaria moderna**: limpia, minimalista y cercana. Mobile first. Los componentes usan **Tailwind CSS** y **daisyUI** con un único tema reutilizable; no repitas colores hex en cada pantalla.

Arranque del cliente y comprobaciones (`pnpm run dev`, `build`, `test`): [README.md](../README.md#comandos).

## Tema predeterminado

| Aspecto | Decisión |
| --- | --- |
| Nombre del tema daisyUI | `pauta` |
| Modo | Claro fijado (`prefersdark: false`, `color-scheme: light`) |
| Activación | `data-theme="pauta"` en `index.html` |
| Configuración CSS | `src/presentation/theme/pauta-daisyui.css` importado desde `src/index.css` |
| Referencia de tokens | `src/presentation/theme/pauta-palette.ts` (documentación y pruebas) |

El tema no sigue el modo oscuro del sistema operativo en esta entrega.

## Paleta de marca

| Token de producto | Hex | Uso en daisyUI |
| --- | --- | --- |
| Principal | `#087F70` | `primary` |
| Secundario | `#45B49D` | `secondary`, `accent` |
| Verde suave | `#E5F5EF` | `base-300` (elevaciones suaves) |
| Superficies | `#FFFFFF` | `base-100` (tarjetas, superficies) |
| Fondo general | `#F5F9F7` | `base-200` (lienzo de página) |
| Texto principal | `#243D38` | `base-content`, `secondary-content` |

Botones primarios: `btn btn-primary`. Acciones secundarias: `btn btn-outline btn-secondary`. Fondos de página: `bg-base-200`. Bloques elevados: `card bg-base-100` con borde `border-base-300`.

## Colores semánticos

Se mantienen los roles **info**, **success**, **warning** y **error** del tema daisyUI (`text-error`, `text-success`, `alert`, etc.). Úsalos solo para estado o feedback, no para branding.

## Accesibilidad

- Texto principal sobre fondos claros: `base-content` sobre `base-100` / `base-200`.
- Contenido sobre `primary`: `primary-content` (blanco).
- Mensajes de error: `role="alert"` y `text-error`.
- Confirmaciones de la prueba de notificación: `text-success` y `role="status"`.

Contrasta siempre con herramientas de accesibilidad al cambiar la paleta.

## Cómo extender

1. Ajusta solo `pauta-daisyui.css` y, si cambia un hex de referencia, `pauta-palette.ts`.
2. En presentación, usa clases semánticas daisyUI (`primary`, `base-content`, `error`…), no colores arbitrarios.
3. Documenta decisiones nuevas en este fichero antes de añadir pantallas.

Flujos nativos (vademécum, escaneo de envase, recordatorios) reutilizan los mismos tokens; el acabado visual global sigue **pendiente** de una pasada de diseño dedicada.