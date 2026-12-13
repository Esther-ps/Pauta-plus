# Condiciones de terceros y licencia del código propio

El **código fuente propio** de este repositorio se publica bajo [Apache License 2.0](../LICENSE). El aviso de copyright está en [NOTICE](../NOTICE). Esa licencia **no** cubre servicios, datos ni SDK de terceros integrados en el cliente.

## Código propio (Apache-2.0)

Aplica a los ficheros del repositorio salvo dependencias con su propia licencia (véase los manifiestos de Gradle/npm) y salvo el uso de APIs o SDK sujetos a condiciones del proveedor.

## CIMA-AEMPS (AEMPS)

- **Qué es:** API REST pública de información farmacológica oficial en España (`cima.aemps.es`).
- **Uso en pauta+:** búsqueda y ficha documental desde el vademécum; parámetros de consulta públicos (nombre, principio activo, código nacional, `nregistro`, paginación). No se envían pautas, historial ni identificadores locales de producto.
- **Datos que pueden registrar AEMPS/CIMA:** los términos de búsqueda y metadatos de conexión habituales en servicios HTTP, incluida la **dirección IP** del origen de la petición, según las condiciones y políticas publicadas por AEMPS/CIPS. pauta+ no controla el tratamiento que AEMPS aplique a esos datos.
- **Condiciones:** consulta la documentación y avisos legales vigentes en el sitio de CIMA-AEMPS antes de un uso distinto del previsto (consulta documental puntual desde la app).

## Google ML Kit Text Recognition

- **Qué es:** SDK `com.google.mlkit:text-recognition` 16.0.1 (modelo latino empaquetado en el APK de Android).
- **Uso en pauta+:** reconocimiento **local** del texto del envase; la imagen y el borrador revisado no se envían a CIMA como imagen. Los términos de Google para ML Kit pueden permitir contacto con Google para métricas, corrección de errores o metadatos del SDK; en la versión usada **no** hay bandera documentada para desactivar por completo ese comportamiento.
- **Medidas en el cliente:** eliminación del pipeline DataTransport fusionado en `AndroidManifest.xml` (véase comentario en `android/app/build.gradle`). **Limitación:** no se ha ejecutado en este proyecto una auditoría de red que demuestre la ausencia total de tráfico hacia Google en todos los escenarios; la documentación describe diseño e intento de bloqueo, no una garantía absoluta.
- **Condiciones:** [ML Kit terms](https://developers.google.com/ml-kit/terms) y documentación de privacidad de Google aplican al SDK; son independientes de Apache-2.0 del código propio.

## Otras dependencias

Las bibliotecas npm y Android (Capacitor, React, SQLite, jsPDF, etc.) llevan sus propias licencias en `pnpm-lock.yaml`, `package.json` y los árboles de dependencias de Gradle. No se reproducen aquí; revisar el origen de cada componente si hace falta cumplimiento legal detallado.