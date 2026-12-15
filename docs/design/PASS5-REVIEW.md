# Pase 5 — Revisión (identidad Azul noche)

Fecha: **2026-12-15** · Issue [#45](https://github.com/Esther-ps/Pauta-plus/issues/45), PR [#46](https://github.com/Esther-ps/Pauta-plus/pull/46).

## Checklist (skill diseno-ui)

| Pregunta | Respuesta | Evidencia / límites |
| --- | --- | --- |
| ¿Cambió la composición de cada pantalla? | **Sí** | Fondo lienzo `#070F1F`, tarjetas ticket blancas, paneles para formularios; cabecera sin franja de color. |
| ¿Botones, campos y títulos coherentes? | **Sí** | Tokens `pauta-*`, tema `pauta` en `pauta-daisyui.css`. Barra inferior blanca; pastilla navy en pestaña activa. |
| ¿Siguen todos los campos, avisos y acciones? | **Sí** | Sin cambios de dominio; menú ⋮; confirmación al eliminar. |
| ¿Contraste ≥ 4,5:1 y textos legibles? | **Sí** (código + revisión) | Texto en lienzo: `#F5F7FB` / `#A8B3C7` sobre `#070F1F`. En tarjetas: `#0B1733` sobre `#FFFFFF`. Acento ámbar `#E8A317` solo en primario/enlaces activos. Splash: wordmark blanco sobre fondo `#070F1F`. **No ejecutado:** texto del SO al 130 % en dispositivo físico. |
| ¿Cumple el apartado Estilo? | **Sí**, con decisión de producto | Tickets con talón de cantidad solo si la unidad del envase es inequívoca (`extractProductPackQuantity`). Vademécum: un solo botón relleno (Buscar). Medicación: Escanear primario + Añadir secundario (patrón acordado en mockup). |

## Comprobaciones adicionales

| Tema | Estado | Notas |
| --- | --- | --- |
| IBM Plex Sans local (OFL) | **Hecho** | `public/fonts/ibm-plex-sans/`, `pauta-fonts.css`. |
| Talón de cantidad (unidad real) | **Hecho** | `format-product-display.ts` + tests (comprimidos, cápsulas, ml, g, sobres; rechazo de mg/ml). |
| Vademécum: una acción principal | **Hecho** | `Buscar` → `pauta-btn-primary`; `Escanear` → `pauta-btn-secondary`. |
| Informe PDF | **Hecho** (código) | `medication-report-brand-colors.ts` alineado con Azul noche. |
| Splash Android (wordmark) | **Hecho** | `splash_composite_image.png` regenerado; «pauta» blanco, «+» ámbar. |
| Capturas definitivas | **Hecho** | `docs/design/screenshots/azul-noche-*.png` (viewport 390×844 salvo barra estrecha). |
| `pnpm test` / `check:boundaries` / `build` | **Hecho** | Registro en comentario de cierre de la tarea en PR #46. |

## Correcciones finales (esta pasada)

- Unidades reales en talón del ticket; sin talón si la cantidad no es segura.
- Contraste en lienzo (Ajustes, Vademécum, Hoy) y wordmark del splash.
- Documentación y capturas solo Azul noche.

## Pendiente con Esther (no automatizable)

- Validación visual en dispositivo Android (splash/icono).
- Merge de PR #46 tras visto bueno.