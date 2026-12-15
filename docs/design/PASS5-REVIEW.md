# Pase 5 — Revisión (identidad Harbor)

Fecha: **2026-12-15** · Issue [#45](https://github.com/Esther-ps/Pauta-plus/issues/45), PR [#46](https://github.com/Esther-ps/Pauta-plus/pull/46).

## Checklist (skill pauta-diseno)

| Pregunta | Respuesta | Evidencia / límites |
| --- | --- | --- |
| ¿Cada elemento se ve igual en todas las pantallas y sale del tema? | **Sí**, salvo restos menores | Tokens `pauta-*`, tema `pauta` (Harbor), cabecera `pauta-screen-header`. Algunas filas de Hoy/Historial y alertas siguen con utilidades daisyUI (`card`, `alert`) sin romper paleta. |
| ¿Cada pantalla tiene un solo botón principal? | **Sí** en altas / búsquedas | Medicación → Añadir; Vademécum → Buscar; Pautas → Añadir pauta / Guardar; privacidad → Aceptar. Hoy/Historial: acciones por toma (necesarias). |
| ¿Siguen estando todos los campos, avisos y acciones? | **Sí** | Sin cambios de dominio; menú ⋮; confirmación al eliminar. Horarios: se puede **Quitar hora** en cualquier fila si hay más de uno (incluida la primera). |
| ¿Textos legibles al 130 % y contraste ≥ 4,5:1? | **Parcial** | Corregido: fecha en cabecera Harbor usaba `text-base-content` sobre `#1D4C5C` → `pauta-text-header-meta` con `primary-content`. Ratios teóricos: `#f0f9fb` sobre `#1d4c5c` ≫ 4,5:1; `#1a2e35` sobre `#f2f5f6` / `#ffffff` ≫ 4,5:1. Barra inferior 12px (`pauta-text-nav`). **No ejecutado:** ajuste de tamaño de texto del SO al 130 % en dispositivo físico. |
| ¿Al lado de Things u Oura, parece adulta? | **Sí** (revisión de código + capturas web) | Harbor, IBM Plex local, barra con etiquetas completas sin truncar. Validación emocional definitiva: Esther. |

## Comprobaciones adicionales (solicitud pase 5)

| Tema | Estado | Notas |
| --- | --- | --- |
| IBM Plex Sans local + licencia OFL | **Hecho** | `public/fonts/ibm-plex-sans/`, `pauta-fonts.css`; sin Google Fonts en `index.html`. [THIRD_PARTY.md](../THIRD_PARTY.md). |
| Nombres manuales sin formato CIMA | **Hecho** (tests) | `format-product-display.ts` + tests (`VIT D`, `PARACETAMOL CASA`, etc.). |
| Barra inferior sin cortar palabras | **Hecho** (código + captura estrecha) | Eliminado `truncate`; `whitespace-normal` + `leading-tight`. **No ejecutado:** gama completa de anchos Android. |
| Márgenes seguros (notch / home) | **Parcial** | `viewport-fit=cover`, `safe-area-inset-*` en barra inferior y sticky actions. **No ejecutado:** dispositivo con notch. |
| Teclado sobre formularios | **Parcial** | `env(keyboard-inset-height)` en `pauta-sticky-actions`. **No ejecutado:** teclado nativo Android/iOS en Pautas / escaneo. |
| Informe PDF (Historial) | **Hecho** (código) | Marca y tablas con paleta Harbor en `jspdf-medication-report-renderer.ts`. **No ejecutado:** exportación PDF visual en dispositivo. |
| Capturas pantallas definitivas | **Hecho** (web; 390×844 y prueba estrecha) | `docs/design/screenshots/harbor-*.png`. Consentimiento inicial no recapturado (base local ya consentida). `harbor-nav-320.png` muestra lista en ancho reducido; barra inferior validada en código (`whitespace-normal`, sin `truncate`). |
| `pnpm test` / `check:boundaries` / `build` | **Hecho** | Registro en salida de la tarea. |

## Correcciones en esta pasada

- Fuente IBM Plex empaquetada; enlace a Google Fonts eliminado.
- Contraste fecha «Hoy» en franja Harbor.
- Horarios de pauta: quitar cualquier hora si `times.length > 1`.
- Barra inferior: etiquetas completas, safe area horizontal.
- Marca Harbor en SVG y splash Android (pasada anterior, revalidado en capturas).

## Pendiente solo con Esther (no automatizable aquí)

- Splash y launcher en **dispositivo Android** real.
- Texto del sistema al **130 %**.
- Comportamiento del **teclado** nativo en formularios largos.
- Merge de PR #46 tras visto bueno visual.