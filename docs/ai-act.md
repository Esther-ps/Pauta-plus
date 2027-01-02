<!-- setup-compliance sha256=2181a3474be1bd85931ade8a39a8744c3388e512317152b8b0215aa0694dce27 -->
# Clasificación según el AI Act

Reglamento (UE) 2024/1689, CELEX 32024R1689. Fecha: 2026-12-14.

## Sistema evaluado

- **Descripción:** pauta+ es una aplicación móvil (Capacitor) para organizar medicación y suplementación. El alta asistida de productos puede usar **reconocimiento de texto on-device**: Google ML Kit en Android (`com.google.mlkit:text-recognition` 16.0.1) y Vision en iOS. La persona revisa el borrador antes de guardar. No hay modelos generativos ni chat integrado en el producto. **PostHog** (opcional, UE) aporta observabilidad de ese flujo: métricas técnicas desde Android y desde iOS y, en el build interno de Android, imágenes de evaluación del intento; no sustituye la supervisión humana ni constituye un modelo de IA adicional. Langfuse no monitoriza el OCR de la app.
- **Rol de la persona responsable:** proveedor del producto en fase MVP local; la persona usuaria trata sus propios datos en el dispositivo (sin responsable externo del tratamiento en el producto según la constitución del proyecto).

Fuente: docs/CONSTITUTION.md (apartados 7.4–7.5 y §8); docs/ARCHITECTURE.md; android/app/build.gradle

## Categoría propuesta

- **Categoría:** riesgo mínimo
- **Motivo:** El componente de IA en el producto es OCR on-device (ML Kit en Android y Vision en iOS) para extraer texto del envase; no toma decisiones automatizadas con efectos jurídicos ni perfila personas. La categoría propuesta sigue en riesgo mínimo. No encaja en prácticas prohibidas ni en los sistemas de alto riesgo del anexo III para este uso previsto (organización personal, revisión humana). La transparencia tipo chatbot (art. 50) no aplica porque no hay interacción con un sistema generativo.
- **Artículos y anexos:** art. 6, art. 50 (evaluado como no aplicable al flujo actual); anexo III (sin encaje claro para este MVP).

Fuente: docs/CONSTITUTION.md (7.5); evaluación orientativa a partir del código y la documentación del repositorio (2026-12-14)

## Recorrido de la clasificación

| Paso | Pregunta | Respuesta | Artículo |
| --- | --- | --- | --- |
| 1 | Prácticas prohibidas | No se identifican en el uso previsto (organización de tomas, OCR con revisión humana). | art. 5 |
| 2 | Producto del anexo I | No aplica como producto de seguridad regulado en este MVP. | art. 6.1, anexo I |
| 3 | Ámbito del anexo III | No se usa IA para admisión educativa, scoring crediticio, selección laboral, servicios esenciales privados, orden público, migración, etc. | art. 6.2, anexo III |
| 4 | Excepciones | Sin encaje en alto riesgo; sin excepciones específicas requeridas. | art. 6.3 y 6.4 |
| 5 | Transparencia | Sin sistema que interactúe con personas como IA generativa conversacional; OCR no requiere las etiquetas de art. 50 para chatbots en el flujo documentado. | art. 50 |

Fuente: docs/CONSTITUTION.md; docs/USAGE.md

## Obligaciones asociadas

Para **riesgo mínimo**, el Reglamento prevé principalmente conocimiento del marco y seguimiento de cambios futuros. Si el producto incorporase IA generativa, perfilado o decisiones automatizadas relevantes, habría que reclasificar y revisar obligaciones de transparencia, supervisión humana y documentación.

Fuente: Reglamento (UE) 2024/1689, arts. 6 y 50

## Siguiente revisión

Reclasificar si se añade IA generativa en la app, decisión automatizada sin revisión humana sobre medicación, perfilado de personas en la telemetría, o cambio de finalidad hacia evaluación de personas.

Fuente: docs/CONSTITUTION.md (restricciones sanitarias y §8)

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.
