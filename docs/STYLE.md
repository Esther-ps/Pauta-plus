# Guía de estilo visual de pauta+

Identidad **sanitaria moderna**: limpia, minimalista y cercana. Mobile first. Los componentes usan **Tailwind CSS** y **daisyUI** con un único tema reutilizable; no repitas colores hex en cada pantalla.

Arranque del cliente y comprobaciones (`pnpm run dev`, `build`, `test`): [README.md](../README.md#arranque) y [COMMANDS.md](COMMANDS.md).

## Marca y logotipo

- Nombre en minúsculas: **pauta+**; **pauta** en Harbor primary (`#1D4C5C`) y el carácter **+** en acento `#5A9AAC` (wordmark) o `#8CBFD0` (isotipo sobre tile).
- **Isotipo:** tile redondeado con **p** y **+** (fondo `#1D4C5C`, **p** blanca, **+** acento claro). Sin calendario, pastillas ni subrayados decorativos.
- **Variantes:** `horizontal` y `compact` (wordmark), `mark` (isotipo), `stacked` (isotipo + wordmark + frase diaria, p. ej. consentimiento y splash).
- **Frase diaria (Harbor):** «Tú decides cuándo registrar cada toma.» — constante `PAUTA_DAILY_TAGLINE` en `src/presentation/brand/brand-content.ts`; en el lockup apilado (`pauta-logo-stacked.svg`).
- **Implementación:** SVG canónicos en `public/brand/`; tipografía **IBM Plex Sans** servida desde `public/fonts/ibm-plex-sans/` (OFL, sin Google Fonts). Colores en `src/presentation/brand/brand-colors.ts`.
- **Favicon:** `public/favicon.svg`.
- **Android (nativo):** icono adaptativo con fondo `#1D4C5C` y primer plano **p** + **+** (`ic_launcher_foreground.xml`). Splash: fondo `#F2F5F6`, lockup en PNG cuadrado 432×432 (`splash_composite_image.png`, `scripts/generate-android-splash-composite.ps1`) para que el sistema no recorte el animated icon. PNG de launcher en `mipmap-*` vía `scripts/generate-android-launcher-png.ps1`.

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

## Paleta de interfaz (Harbor)

Decisión de producto y tokens: [docs/design/DECISIONS.md](design/DECISIONS.md).

| Token de producto | Hex | Uso en daisyUI / UI |
| --- | --- | --- |
| Pizarra (acento) | `#1D4C5C` | `primary`, `accent`, franja `pauta-screen-header` |
| Pizarra profunda | `#163A47` | `secondary` |
| Éxito (estado) | `#15803D` | `success` (realizadas), sin acento de marca en botones |
| Neutro elevado | `#DDE5E8` | `base-300` |
| Blanco | `#FFFFFF` | `base-100` |
| Lienzo | `#F2F5F6` | `base-200` |
| Texto | `#1A2E35` | `base-content` |

Componentes de UI: clases `pauta-*` en `pauta-design-tokens.css`. Botón principal: `pauta-btn-primary`. Secundario: `pauta-btn-secondary`. Fondo de página: `bg-base-200`. Agrupar con espacio antes que tarjetas con sombra.

## Marca en logotipo (SVG)

Wordmark, isotipo y lockup apilado en `public/brand/` usan la misma paleta Harbor que la UI.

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

Cabecera Harbor (isotipo + **pauta+**), línea `#163A47` y cabeceras de tabla `#DDE5E8`. Colores: `src/infrastructure/reports/medication-report-brand-colors.ts` (alineado con `pauta-palette.ts`). Renderer: `jspdf-medication-report-renderer.ts`.

## Cómo extender

1. Ajusta solo `pauta-daisyui.css` y, si cambia un hex de referencia, `pauta-palette.ts`.
2. Añade SVG de marca solo en `public/brand/` y enlázalos desde `PautaLogo` o documentos estáticos.
3. En presentación, usa clases semánticas daisyUI (`primary`, `base-content`, `error`…), no colores arbitrarios.
4. Documenta decisiones nuevas en este fichero antes de ampliar pantallas.

Flujos nativos (vademécum, escaneo, recordatorios) reutilizan los mismos tokens y el shell global.