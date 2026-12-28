# Guía de estilo visual de pauta+

Identidad **sanitaria moderna**: limpia, minimalista y cercana. Mobile first. Los componentes usan **Tailwind CSS** y **daisyUI** con un único tema reutilizable; no repitas colores hex en cada pantalla.

Arranque del cliente y comprobaciones (`pnpm run dev`, `build`, `test`): [README.md](../README.md#arranque) y [COMMANDS.md](COMMANDS.md).

## Marca y logotipo

- Nombre en minúsculas: **pauta+**; **pauta** en azul noche `#0B1733` y el carácter **+** en acento `#E8A317`.
- **Isotipo:** tile redondeado con **p** y **+** (fondo `#0B1733`, **p** blanca, **+** ámbar). Sin calendario, pastillas ni subrayados decorativos.
- **Variantes:** `horizontal` y `compact` (wordmark), `mark` (isotipo), `stacked` (isotipo + wordmark + frase diaria en superficies claras, p. ej. consentimiento).
- **Frase diaria:** «Tú decides cuándo registrar cada toma.» — constante `PAUTA_DAILY_TAGLINE` en `src/presentation/brand/brand-content.ts`; en el lockup apilado (`pauta-logo-stacked.svg`) y en `AppStartupScreen` mientras la app carga.
- **Implementación:** SVG canónicos en `public/brand/`; tipografía **IBM Plex Sans** servida desde `public/fonts/ibm-plex-sans/` (OFL, sin Google Fonts). Colores en `src/presentation/brand/brand-colors.ts`.
- **Favicon:** `public/favicon.svg`.
- **Android (nativo):** icono adaptativo con fondo lienzo `#070F1F` y tile **p** + **+** ámbar (`drawable/ic_launcher_foreground.xml` y el mismo contenido en `drawable-v24/`, que Android prioriza en API 24+). El splash nativo es el isotipo centrado en la zona segura circular, sobre el lienzo `#070F1F`. `scripts/generate-android-splash-composite.ps1` regenera ese isotipo en `splash_composite_image.png`. El logotipo completo y la frase diaria se ven en `AppStartupScreen` mientras la app carga, con IBM Plex Sans, el «+» ámbar y el contraste de lienzo (`#F5F7FB` / `#A8B3C7` sobre `#070F1F`). El proyecto iOS está en el repositorio y reutiliza `AppStartupScreen`, el isotipo y el lienzo `#070F1F` (`ios.backgroundColor`). El shell iOS no define otra identidad. Tras cambiar marca: `scripts/generate-android-launcher-png.ps1` y `generate-android-splash-composite.ps1`. Reinstalar la app para refrescar el icono del launcher.

No uses la lámina de presentación completa como logotipo embebido ni símbolos de terceros u organismos oficiales.

## Tema predeterminado

| Aspecto | Decisión |
| --- | --- |
| Nombre del tema daisyUI | `pauta` |
| Modo | Oscuro fijado (`prefersdark: true`, `color-scheme: dark`) |
| Activación | `data-theme="pauta"` en `index.html` |
| Configuración CSS | `src/presentation/theme/pauta-daisyui.css` importado desde `src/index.css` |
| Referencia de tokens | `src/presentation/theme/pauta-palette.ts` (documentación y pruebas) |

El tema no sigue el modo claro del sistema operativo en esta entrega.

## Paleta de interfaz (Azul noche)

Decisión de producto y tokens: [docs/design/DECISIONS.md](design/DECISIONS.md).

| Token de producto | Hex | Uso en daisyUI / UI |
| --- | --- | --- |
| Ámbar (acento) | `#E8A317` | `primary`, `accent`, Escanear, enlaces activos |
| Azul noche | `#0B1733` | `secondary`, `neutral`, texto en tarjetas |
| Lienzo | `#070F1F` | `base-200`, fondo de pantalla |
| Elevación | `#0E1A30` | `base-300` |
| Blanco | `#FFFFFF` | `base-100`, tarjetas y barra inferior |
| Texto en tarjeta | `#0B1733` | `base-content` |
| Texto en lienzo | `#F5F7FB` / `#A8B3C7` | títulos (`pauta-text-canvas-date`), apoyos (`pauta-text-canvas`) |

Componentes de UI: clases `pauta-*` en `pauta-design-tokens.css`. Listas: `pauta-ticket` (talón solo con cantidad de envase segura). Botón principal: `pauta-btn-primary` (ámbar). Secundario en lienzo: `pauta-btn-secondary` (blanco). Vademécum: primario único = Buscar.

Las fechas civiles se capturan con `CivilDateField` (`src/presentation/ui/`): texto **DD/MM/AA**, botón **Calendario** y rejilla mensual en popover. Las fechas con hora usan `CivilDateTimeField` (**DD/MM/AA, HH:mm**). Los campos `time` siguen siendo nativos en 24 h. Estilo de entrada: `pauta-input` sobre tarjeta blanca con `accent-color` ámbar. En **Android**, el calendario embebido respeta el tema `AppTheme.NoActionBar` (`colors.xml`: acento `#E8A317`); tras cambiar icono o tema, recompila e instala la app.

## Contraste (AA)

- Lienzo `#070F1F`: títulos `#F5F7FB`; apoyos `#A8B3C7` (≥ 4,5:1).
- Tarjetas `#FFFFFF`: texto `#0B1733`; apoyos `base-content/75`.
- Splash Android: wordmark «pauta» blanco, «+» `#E8A317` sobre fondo `#070F1F`.

## Marca en logotipo (SVG)

Wordmark, isotipo y lockup apilado en `public/brand/` usan la misma paleta Azul noche que la UI.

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

Privacidad sin consentimiento y recordatorios del sistema quedan **fuera** de la barra.

Respetar `env(safe-area-inset-*)` en cabecera y barra inferior.

Barra inferior: fondo blanco siempre; pestaña activa con isotipo en pastilla `#0B1733` y texto `#0B1733` legible (`pauta-bottom-nav-item`, sin `btn-ghost` que rellena la celda).

## Accesibilidad

- Texto en tarjetas y paneles blancos: `base-content` sobre `base-100`.
- Texto en lienzo oscuro: `pauta-text-canvas`, `pauta-text-canvas-date`, `pauta-screen-header`.
- Contenido sobre botón primario: `primary-content`.
- Mensajes de error: `role="alert"` y `text-error`.
- Confirmaciones: `text-success` y `role="status"` cuando proceda.
- Targets táctiles cómodos (`btn`, `min-h-12` en navegación inferior).

Contrasta siempre con herramientas de accesibilidad al cambiar la paleta.

## Informes PDF

Cabecera con isotipo navy y wordmark **pauta+** (ámbar en «+»), línea `#070F1F` y cabeceras de tabla `#E8EDF5`. Colores: `src/infrastructure/reports/medication-report-brand-colors.ts`. Renderer: `jspdf-medication-report-renderer.ts`.

## Cómo extender

1. Ajusta solo `pauta-daisyui.css` y, si cambia un hex de referencia, `pauta-palette.ts`.
2. Añade SVG de marca solo en `public/brand/` y enlázalos desde `PautaLogo` o documentos estáticos.
3. En presentación, usa clases semánticas daisyUI (`primary`, `base-content`, `error`…), no colores arbitrarios.
4. Documenta decisiones nuevas en este fichero antes de ampliar pantallas.

Flujos nativos (vademécum, escaneo, recordatorios) reutilizan los mismos tokens y el shell global.