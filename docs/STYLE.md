# Guía de estilo visual de pauta+

Identidad **sanitaria moderna**: limpia, minimalista y cercana. Mobile first. Los componentes usan **Tailwind CSS** y **daisyUI** con un único tema reutilizable; no repitas colores hex en cada pantalla.

Arranque del cliente y comprobaciones (`pnpm run dev`, `build`, `test`): [README.md](../README.md#comandos).

## Marca y logotipo

- Nombre en minúsculas: **pauta+**; **pauta** en verde hospital (`#087F70`) y el carácter **+** en verde positivo (`#22C55E`).
- **Isotipo:** tile redondeado con **p** y **+** (fondo `#087F70`, **p** blanca, **+** positivo; variante sobre menta `#E5F5EF` con **p** hospital). Sin calendario, pastillas ni subrayados decorativos.
- **Variantes:** `horizontal` y `compact` (wordmark), `mark` (isotipo), `stacked` (isotipo sobre wordmark, p. ej. splash).
- **Implementación:** SVG canónicos en `public/brand/` (`pauta-mark.svg`, `pauta-wordmark.svg`); la UI web los sirve tal cual vía `PautaMark` / `PautaWordmark` (sin variantes inventadas). Cabecera: isotipo + wordmark (`compact`); splash / bienvenida: `stacked` o solo `wordmark`.
- **Favicon:** `public/favicon.svg`.
- **Android (nativo):** icono adaptativo con **tile verde** `#087F70`, **p** blanca y **+** `#22C55E` en el primer plano (`ic_launcher_foreground.xml`, igual que `ic_splash_foreground.xml`); fondo adaptativo blanco para que el tile no se funda con la máscara. Splash: fondo blanco + mismo tile en `ic_splash_foreground.xml`. PNG en `mipmap-*` vía `scripts/generate-android-launcher-png.ps1`.

No uses la lámina de presentación completa como logotipo embebido ni símbolos de terceros u organismos oficiales.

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

| Token de producto | Hex | Uso en daisyUI / UI |
| --- | --- | --- |
| Verde hospital | `#087F70` | `primary` |
| Verde profundo | `#075E54` | `secondary`, cabeceras de contraste |
| Verde positivo | `#22C55E` | `accent`, `success` (realizadas), símbolo + |
| Verde menta | `#E5F5EF` | `base-300` (elevaciones suaves) |
| Blanco | `#FFFFFF` | `base-100` (tarjetas, superficies) |
| Blanco neutro | `#F5F8F7` | `base-200` (lienzo de página) |
| Verde oscuro | `#243D38` | `base-content`, textos |

Botones primarios: `btn btn-primary`. Acciones secundarias: `btn btn-outline btn-secondary`. Fondos de página: `bg-base-200`. Bloques elevados: `card bg-base-100` con borde `border-base-300` y `shadow-sm`.

## Colores semánticos

Se mantienen los roles **info**, **success**, **warning** y **error** del tema daisyUI (`text-error`, `text-success`, `alert`, etc.). Úsalos para estado o feedback; el verde positivo de marca puede alinearse con «realizada» pero combina siempre icono, texto o forma (no solo color).

## Navegación y shell

Tras el consentimiento, la app usa un **shell** con cabecera (`AppHeader` + logotipo compacto) y **barra inferior** de cinco secciones:

| Pestaña | Contenido |
| --- | --- |
| Hoy | Tomas del día, progreso y fecha destacada |
| Medicación | Catálogo, alta/edición, escaneo; entrada **Pautas y horarios** → pantalla de pautas apilada |
| Vademécum | CIMA-AEMPS y escaneo de envase |
| Historial | Filtros, estadísticas, exportación PDF |
| Ajustes | Privacidad, notificaciones, retirada de consentimiento, borrado local |

Privacidad sin consentimiento y recordatorios del sistema quedan **fuera** de la barra. La prueba técnica de notificación vive en **Ajustes → Herramientas técnicas** (plegable).

Respetar `env(safe-area-inset-*)` en cabecera y barra inferior.

## Accesibilidad

- Texto principal sobre fondos claros: `base-content` sobre `base-100` / `base-200`.
- Contenido sobre `primary`: `primary-content` (blanco).
- Mensajes de error: `role="alert"` y `text-error`.
- Confirmaciones: `text-success` y `role="status"` cuando proceda.
- Targets táctiles cómodos (`btn`, `min-h-12` en navegación inferior).

Contrasta siempre con herramientas de accesibilidad al cambiar la paleta.

## Informes PDF

Cabecera alineada con la marca (logotipo horizontal o wordmark), verde profundo y menta en tablas. Renderer: `src/infrastructure/reports/jspdf-medication-report-renderer.ts`.

## Cómo extender

1. Ajusta solo `pauta-daisyui.css` y, si cambia un hex de referencia, `pauta-palette.ts`.
2. Añade SVG de marca solo en `public/brand/` y enlázalos desde `PautaLogo` o documentos estáticos.
3. En presentación, usa clases semánticas daisyUI (`primary`, `base-content`, `error`…), no colores arbitrarios.
4. Documenta decisiones nuevas en este fichero antes de ampliar pantallas.

Flujos nativos (vademécum, escaneo, recordatorios) reutilizan los mismos tokens y el shell global.