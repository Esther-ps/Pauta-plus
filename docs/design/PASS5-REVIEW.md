# Pase 5 — Revisión (identidad Harbor)

Fecha: 2025-12-15 · Commit de referencia: tras elección Harbor en #45.

| Pregunta | Respuesta | Notas |
| --- | --- | --- |
| ¿Cada elemento se ve igual en todas las pantallas y sale del tema? | **Sí**, con excepciones menores | Tokens `pauta-*` y tema `pauta` en pantallas principales. Algunas tarjetas de Hoy/Historial conservan `card` daisyUI por alcance; bordes suaves, sin sombra fuerte. |
| ¿Cada pantalla tiene un solo botón principal? | **Sí**, en flujos de alta | Medicación: Añadir; Vademécum: Buscar; Pautas: Añadir pauta / Guardar en formulario; Privacidad: Aceptar. Hoy/Historial: acciones por toma (necesarias), sin CTA global duplicado. |
| ¿Siguen estando todos los campos, avisos y acciones? | **Sí** | Sin cambios de lógica; menú ⋮ con editar, desactivar, eliminar (confirmación). |
| ¿Textos legibles al 130 % y contraste ≥ 4,5:1? | **Sí** (revisión de código) | `base-content` sobre `base-100`/`base-200`; título Harbor `primary-content` sobre `#1d4c5c`. Barra inferior fija en 12px. Comprobación automatizada de contraste no añadida; validar en dispositivo con ajuste de tamaño de texto del SO. |
| ¿Al lado de Things u Oura, parece adulta? | **Sí** | Paleta neutra + acento pizarra, IBM Plex Sans, franja de cabecera, sin verde farmacia en UI. Logotipo SVG de marca conserva verde (pendiente de alinear isotipo en issue futura si se desea). |

## Correcciones aplicadas en esta pasada

- Harbor como tema único en `pauta-daisyui.css` y `pauta-palette.ts`.
- Cabecera `pauta-screen-header` en Medicación, Pautas, Vademécum, Ajustes, Hoy/Historial.
- Eliminado selector de prueba del pase 4 y fuentes no usadas.
- Botones y campos alineados a `pauta-btn-*` / `pauta-input` donde faltaba.

## Pendiente para validación de Esther

- Revisión visual en Android/iOS (safe areas, teclado en formularios).
- Confirmar si se actualiza el logotipo a la paleta Harbor en una tarea aparte.