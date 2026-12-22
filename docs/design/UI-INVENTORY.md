# Inventario visual (pase 1)

Estado de referencia previo al rediseño Azul noche: capturas `before-*` en [screenshots/](screenshots/). Tras los pases 2–3, los valores canónicos pasan a `pauta-design-tokens.css` y `pauta-daisyui.css`.

## Resumen de hallazgos (antes)

| Hallazgo | Pantallas |
| --- | --- |
| Botón «Guardar» mucho más bajo que «Añadir producto» | Editar producto / pauta vs Medicamentos |
| «Pautas» (`text-3xl`) y «Medicamentos y suplementos» (`text-2xl`) distintos | Pautas vs Medicación |
| Etiquetas de Escanear envase pegadas al campo anterior (`label-text` sin margen) | Escanear envase |
| Etiquetas de Editar pauta con más aire (`gap-1` en label) | Editar pauta |

## Tabla por token (código legado → pantalla)

| Token / patrón | Valor antes | Pantalla / uso |
| --- | --- | --- |
| Título pantalla | `text-2xl font-bold text-primary` | Medicación, Vademécum, Ajustes, Privacidad |
| Título pantalla | `text-3xl font-bold text-primary` | Pautas |
| Título bloque | `text-lg font-bold text-primary` | Escanear envase (modal) |
| Título card | `card-title` / `text-lg font-semibold` | Recordatorio, ajustes internos |
| Cuerpo | `text-base`, `text-sm text-base-content/80` | Formularios, avisos |
| Botón primario | `btn btn-primary w-full` (altura daisyUI por defecto, a menudo &lt; 52px con `btn-sm` en otros) | Acciones principales |
| Botón secundario | `btn btn-outline btn-secondary` | Escanear, filas secundarias |
| Botón peligro | `btn btn-error btn-outline` | Eliminar |
| Campo | `input input-bordered`, `form-control` + `label-text` | Productos, escaneo, vademécum |
| Campo pauta | `label` + `gap-1`, sin `form-control` | Editar pauta |
| Tarjeta lista | `card border border-base-300 shadow-sm` | Productos, pautas, vademécum |
| Márgen página | `p-4` / `p-6` (16–24px) | Todas las pantallas |
| Ancho contenido | `max-w-md` vs `max-w-2xl` | Medicación/Pautas vs shell Hoy/Historial |
| Colores marca | `#087F70` primary, `#22C55E` accent, `#243D38` texto | Tema `pauta` en `pauta-daisyui.css` |
| Radio | `--radius-field/box` 0.5rem / 1rem | Tema daisyUI |
| Barra inferior | `text-xs`, abreviaturas «Med.», «Vad.» | Shell |
| Cabecera shell | Logotipo en todas las pestañas | `AppHeader` |

## Escala unificada (pase 2, objetivo)

| Rol | Tamaño (sp) | Peso |
| --- | --- | --- |
| Dato principal | 40 | 500 |
| Título pantalla | 28 | 600 |
| Nombre / fila | 17 | 500 |
| Texto y campos | 16 | 400 |
| Apoyo | 14 | 400 |
| Barra inferior | 12 | 500 |

Espaciado: 4, 8, 16, 24, 40; margen lateral 20. Radio único 12px. Altura mínima 52 en botones y campos.

Implementación: clases `pauta-*` en `src/presentation/theme/pauta-design-tokens.css`.