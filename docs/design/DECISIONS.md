# Decisiones de diseño — identidad Azul noche

## Enfoque

- Rediseño **solo de presentación** siguiendo la skill `.cursor/skills/pauta-diseno` (`diseno-ui`).
- Stack sin cambios: React, Tailwind v4, daisyUI, Capacitor; fuente **IBM Plex Sans** local en `public/fonts/ibm-plex-sans/` (`pauta-fonts.css`).

## Identidad elegida: Azul noche (tickets)

Esther eligió **Azul noche** con tarjetas tipo ticket (diciembre 2026), en sustitución de la propuesta Harbor probada en pase 4.

| Aspecto | Decisión |
| --- | --- |
| Fondo de pantalla | `#070F1F` |
| Superficie (tarjetas, barra inferior) | `#FFFFFF` |
| Texto en superficie | `#0B1733` |
| Texto en fondo | `#F5F7FB` / apoyo `#A8B3C7` |
| Acento (Escanear, primario, enlaces activos) | `#E8A317` |
| Fuente | IBM Plex Sans |
| Radio | 14px (`0.875rem`) |
| Composición | Fondo oscuro, listas en tickets blancos con talón de cantidad; cabecera sin franja, solo título |
| Eliminar | Rojo `#DC2626` |

Implementación: `pauta-daisyui.css`, `pauta-design-tokens.css`, clases `pauta-*` en `src/presentation/theme/`.

## Histórico pase 4

Atlas, Ledger y Harbor (pizarra `#1D4C5C`) fueron exploradas en ramas anteriores. Capturas en `screenshots/after-pase4-*.png` y `harbor-*.png`.

## Talón de cantidad (tickets)

- Solo se muestra si `extractProductPackQuantity` identifica cantidad y unidad del **envase** (comprimidos, cápsulas, ml, g, sobres, etc.).
- No se muestra para concentraciones (mg, mg/ml), dosis ambiguas o textos sin cifra de envase.

## Pase 5

Checklist cerrado: [PASS5-REVIEW.md](./PASS5-REVIEW.md).

## Capturas

- Antes: capturas de referencia en `docs/design/screenshots/before-*.png`.
- Definitivo Azul noche: `docs/design/screenshots/azul-noche-*.png` (ver [screenshots/README.md](./screenshots/README.md)).