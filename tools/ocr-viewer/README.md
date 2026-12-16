# Visor local de evaluación OCR

Herramienta **solo para desarrollo y validación técnica**. No forma parte del cliente Vite ni del bundle que Capacitor copia a Android (`webDir: dist`). La APK de producción no incluye este visor.

## Cuándo usarlo

Cuando el build de la app lleva `VITE_SCAN_EVALUATION_IMAGES`, PostHog EU está configurado y los consentimientos de métricas e imágenes de evaluación están activos, Android puede enviar el evento `scan_evaluation_image` con la propiedad `evaluationImageDataUrl` (JPEG en data URL, sin texto OCR). Este visor decodifica ese valor en el equipo del mantenedor para contrastar calidad de imagen con las métricas del mismo `attemptId`, sin subir nada a Internet.

Usa **únicamente** fotografías de prueba ficticias o de envase de laboratorio sin datos personales.

## Cómo abrirlo

1. En el repositorio, localiza `tools/ocr-viewer/index.html`.
2. Ábrelo en el navegador:
   - **Windows:** doble clic o arrastrar el fichero a una ventana del navegador.
   - **Alternativa:** desde la raíz del repo, un servidor estático local (por ejemplo `pnpm exec serve tools/ocr-viewer -p 4179`) y visitar `http://localhost:4179/`.

La página tiene CSP estricta (`connect-src 'none'`): funciona sin red. No guarda la imagen en disco.

## Uso

1. En PostHog, abre un evento `scan_evaluation_image` del proyecto de prueba.
2. Copia el valor completo de `evaluationImageDataUrl` (incluye el prefijo `data:image/jpeg;base64,`).
3. Pégalo en el visor y pulsa **Ver fotografía**.
4. **Borrar** o cerrar la pestaña elimina la vista previa en memoria; el portapapeles no se limpia solo.

## Qué no hacer

- No commitear data URLs, capturas de escaneo ni resultados exportados de PostHog con datos reales.
- No enlazar este visor desde rutas de la aplicación ni añadirlo a `vite.config`.
- No usar imágenes con datos sanitarios personales.

Documentación del flujo OCR en producto: [docs/USAGE.md](../../docs/USAGE.md) (sección «Escanear el envase en Android») y [docs/THIRD_PARTY.md](../../docs/THIRD_PARTY.md).