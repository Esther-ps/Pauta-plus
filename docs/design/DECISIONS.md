# Decisiones de diseño (issue #45)

## Enfoque

- Rediseño **solo de presentación** siguiendo la skill `.cursor/skills/pauta-diseno`.
- Stack sin cambios: React, Tailwind v4, daisyUI, Capacitor; fuente **IBM Plex Sans** local en `public/fonts/ibm-plex-sans/` (`pauta-fonts.css`).

## Identidad elegida: Harbor

Esther eligió **Harbor** en el pase 4 (dic. 2025; aplicación global y pase 5 en dic. 2026).

| Aspecto | Decisión |
| --- | --- |
| Acento / primario | Azul pizarra `#1D4C5C` |
| Fondos | `#F2F5F6` (página), `#DDE5E8` (elevación suave) |
| Texto | `#1A2E35` |
| Fuente | IBM Plex Sans |
| Radio | 14px (`0.875rem`) |
| Composición | Franja superior `pauta-screen-header` en títulos de pantalla |
| Eliminar | Rojo semántico `#DC2626` (sin teja ni verde marca en botones) |

Implementación: `pauta-daisyui.css`, `pauta-design-tokens.css`, clases `pauta-*` en `src/presentation/ui/`.

## Pases 1–3 (aplicados)

Inventario: [UI-INVENTORY.md](./UI-INVENTORY.md). Coherencia y jerarquía en Medicación, Pautas, escaneo, barra inferior y formularios compartidos.

## Pase 4

Opciones Atlas y Ledger descartadas. Capturas de comparación en `screenshots/after-pase4-*.png` (histórico). Selector de prueba eliminado del código.

## Pase 5

Checklist: [PASS5-REVIEW.md](./PASS5-REVIEW.md).

## Capturas

- Antes: commit `33a63c9`.
- Después Harbor: `pnpm run dev` → todas las pestañas; exportar según [screenshots/README.md](./screenshots/README.md).