# Decisiones de diseño (issue #45)

## Enfoque

- Rediseño **solo de presentación** siguiendo la skill `.cursor/skills/pauta-diseno`.
- Stack sin cambios: React, Tailwind v4, daisyUI, Capacitor; sin dependencias npm nuevas (fuentes vía Google Fonts en `index.html`).

## Pases 1–3 (aplicados)

1. **Inventario** documentado en [UI-INVENTORY.md](./UI-INVENTORY.md).
2. **Coherencia:** tokens y componentes `pauta-*`; tema daisyUI con radio 12px; componentes `PanelCloseButton`, `RowActionsMenu`, barra fija `pauta-sticky-actions`.
3. **Jerarquía:**
   - Medicación: lista primero; «Pautas y horarios» como fila; Escanear/Añadir fijos abajo; menú ⋮ por producto; secciones Activos/Inactivos; sin logotipo en cabecera del shell.
   - Nombres CIMA formateados en vista con `format-product-display.ts` (dominio intacto).
   - Escanear envase: X superior izquierda; código nacional destacado; orden según lectura OCR.
   - Editar pauta: dosis/hora destacadas; Guardar fijo; fechas en palabras como apoyo.
   - Barra inferior: palabras completas a 12sp.

## Pase 4 (pendiente de elección)

Tres propuestas en Medicamentos y suplementos, conmutables con `?visual=atlas|ledger|harbor` o el selector en pantalla:

| Opción | Acento | Fuente | Carácter |
| --- | --- | --- | --- |
| **Atlas** | Índigo `#2e3a8c` | DM Sans | Mucho aire y acento solo en acciones |
| **Ledger** | Ocre `#6b4f2a` | Source Sans 3 | Filas con líneas finas |
| **Harbor** | Azul pizarra `#1d4c5c` | IBM Plex Sans | Franja superior de color en cabecera |

**Recomendación:** **Harbor** — alejada del verde clínico y del rojo de error, sin parecer app bancaria; el índigo de Atlas puede sentirse más “fintech” y Ledger más editorial pero menos móvil.

Tras la elección de Esther, aplicar `data-pauta-visual` elegido de forma global y retirar el selector de prueba.

## Pase 5

Pendiente tras aplicar la opción visual global: checklist de la skill y capturas en [screenshots/](./screenshots/README.md).

## Capturas

- **Antes:** referencia `33a63c9` (estética farmacia / tarjetas verdes).
- **Después (pases 1–3):** `pnpm run dev` → pestaña Medicación; comparar con el inventario.