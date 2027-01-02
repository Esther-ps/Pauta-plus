<!-- setup-compliance sha256=e628505ce068906c244ac7bf9aaffaf5950427d74951e3b296600d7c8d7cb910 -->
# Evaluación de impacto en la protección de datos (DPIA)

Reglamento (UE) 2016/679, art. 35. Fecha: 2026-12-14.

## Datos del proyecto

- **Rol en el tratamiento:** la persona usuaria trata sus propios datos en el dispositivo; formalización del rol antes de distribución amplia pendiente.
- **Interesados:** usuarios adultos que gestionan su propia medicación o suplementación.
- **Categorías especiales:** medicamentos, suplementos, pautas y registros de tomas (datos de salud en el sentido del RGPD 9).
- **Estado de la DPIA:** pendiente de evaluar necesidad formal antes de despliegue con usuarios reales (esta ficha es base orientativa, no sustituye una DPIA aprobada).

Fuente: docs/CONSTITUTION.md, sección «Datos personales»

## 1. Descripción del tratamiento y sus fines

Organización y seguimiento de tomas: catálogo de productos, pautas, panel diario, historial, recordatorios locales en el dispositivo (Android e iOS; el aviso visible no amplía los datos de salud y no añade un encargado ni una finalidad distinta), consulta documental CIMA-AEMPS, reconocimiento opcional del envase en el dispositivo (ML Kit en Android y Vision en iOS). Datos en SQLite local. La fotografía del envase se procesa en el dispositivo (OCR y medición local de calidad) y se descarta del tratamiento habitual al terminar el intento o la sesión, sin persistencia en SQLite. Solo en el **canal interno** de Android (`releaseChannel` `internal_evaluation`, alineado con Gradle; véase [COMMANDS.md](COMMANDS.md)), con PostHog EU y ambos consentimientos de escaneo concedidos, puede enviarse una JPEG re-encodada al canal B; el canal público no transfiere imágenes e iOS tampoco. `VITE_SCAN_EVALUATION_IMAGES` **no** habilita el envío sin ese canal.

**Canal A — métricas técnicas (sin imágenes):** con el consentimiento `scan-telemetry-v2`, Android e iOS pueden enviar a PostHog (alojamiento EU) eventos del escaneo vía `posthog-js`. El consentimiento `scan-telemetry-v1` no cubre las propiedades nuevas de calidad de imagen. El payload queda acotado a inicio y cierre de sesión, códigos técnicos de fallo, duraciones (`ocrDurationMs`, `imageQualityDurationMs`, `flowDurationMs`), campos del borrador con texto sobre cinco, origen cámara o galería cuando aplique y, por intento con reconocimiento sobre foto, `attemptId`, esquema y medidas locales de calidad (`validated` / `unavailable`) **sin enviar píxeles**. Cada evento aceptado lleva `$geoip_disable: true` además de «Discard client IP data» en el proyecto. Quedan fuera el texto leído, los nombres, las fotografías del envase y las pautas. Permanece desactivado hasta concederlo.

**Canal B — evaluación visual (opcional, distinto, solo canal interno de Android):** solo si el APK empaqueta `internal_evaluation` (no en `plus.pauta.app` público y no desde iOS), están activos `scan-telemetry-v2` y `scan-evaluation-image-v1`, y hay proyecto EU configurado. Envía el evento `scan_evaluation_image` por ingestión `/batch/` (no por la cola de métricas): JPEG re-encodada del intento, sin texto OCR. Finalidad: inspección visual enlazada por `attemptId`; no sustituye la revisión humana del borrador en la app.

En ambos canales, borrar datos locales no borra copias ya recibidas en PostHog; en proyectos de prueba deben usarse datos ficticios y el operador define conservación y supresión en el proveedor.

Fuente: README.md; docs/ARCHITECTURE.md; docs/CONSTITUTION.md (§8)

## 2. Necesidad y proporcionalidad

Base jurídica prevista: consentimiento explícito (RGPD 6.1.a) con excepción 9.2.a para categorías de salud registradas por la persona. Minimización y almacenamiento local en MVP; `allowBackup=false` en Android. En iOS la copia automática también queda excluida (`Library/CapacitorDatabase`) y no hay restauración de SQLite. El estado de esta DPIA sigue pendiente de evaluar y no pasa a evaluada. No hay un registro de accesos. El riesgo residual es no detectar una consulta o una extracción de la base local solo con el cliente, en Android y en iOS. Hay que evaluar esa carencia antes de una distribución con usuarios reales. DP-12 no queda cubierto. La auditoría de accesos y la gestión de incidentes que cubra las dos plataformas quedan para otro cambio.

El envío a PostHog se apoya en un consentimiento independiente del de los datos locales (RGPD 6.1.a y 7; LOPDGDD 6). Orientación preventiva (CL-01): las métricas no incluyen directamente información sanitaria, pero el contexto de la app y los metadatos posibles del SDK impiden descartar de antemano el art. 9 y declarar un cumplimiento jurídico definitivo. El diseño minimiza el payload y aplica medidas del art. 25 (RGPD 4, 5, 6, 7, 9 y 25).

Fuente: docs/CONSTITUTION.md (§8)

## 3. Riesgos para los derechos de los interesados

| Riesgo | Probabilidad | Gravedad | Ítem y artículo |
| --- | --- | --- | --- |
| Pérdida de datos por desinstalación o robo del dispositivo | Media | Media | DP-11; RGPD 32 |
| Exposición en notificaciones o registros técnicos | Baja | Alta | DP-06, DP-11; RGPD 12, 32 |
| Tratamiento de categorías especiales sin salvaguarda documentada | Media | Alta | DP-05; RGPD 9 |
| Envío involuntario de términos de búsqueda a CIMA-AEMPS (IP, query) | Media | Baja | DP-01; RGPD 5 |
| Telemetría ML Kit / Google no completamente verificada | Media | Media | DP-11; docs/CONSTITUTION.md (reconocimiento del envase) |
| Alta incorrecta por OCR (medicamento, dosis o producto equivocado) | Media | Alta | DP-05; docs/CONSTITUTION.md (7.5) |
| Envío de métricas de escaneo a PostHog (metadatos de SDK o de conexión) | Media | Media | CL-01; DP-07, DP-09, DP-11; RGPD 5, 9, 25, 32 |
| Envío de fotografía de evaluación del intento a PostHog (puede contener envase legible) | Media | Alta | DP-05, DP-07; RGPD 5, 9, 25; solo con doble consentimiento y el build interno de Android |
| Brecha no detectable por falta de registro de accesos | Media | Alta | DP-12; RGPD 33, 34. DP-12 no queda cubierto |

Fuente: docs/CONSTITUTION.md; docs/THIRD_PARTY.md; docs/security.md; `.agents/skills/data-protection-guideline/assets/checklist.md`

## 4. Medidas previstas

| Riesgo | Medida | Estado |
| --- | --- | --- |
| Pérdida local | Aviso en README (incl. desinstalación); informe PDF como archivo personal, sin restauración SQLite; `allowBackup=false` en Android; en iOS la base queda fuera de la copia automática | Implementado en cliente (MVP) |
| Notificaciones / logs | Constitución exige minimizar exposición; registros sin datos sanitarios innecesarios | Parcial; revisar en despliegue |
| Categorías especiales | Consentimiento y borrado en app; sin backend en MVP | Implementado |
| CIMA | Solo parámetros públicos de búsqueda; sin pautas ni historial | Documentado en constitución |
| ML Kit | OCR on-device; imagen descartada; bloqueo DataTransport en manifiesto | Implementado con límites documentados |
| OCR erróneo | Pantalla de revisión editable; elección explícita en CIMA; registro manual; avisos de limitaciones en UI | Parcial; la persona puede confirmar datos incorrectos (ver docs/security.md T-OCR) |
| PostHog (métricas) | Consentimiento `scan-telemetry-v2` opcional en Android e iOS; propiedades acotadas y esquema versionado; `person_profiles: never`; cola en memoria; host EU; «Discard client IP data» en el proyecto | Cliente implementado; acuerdo art. 28 y supresión de copias ya recibidas, pendientes antes de usuarios reales |
| PostHog (imágenes de evaluación) | Consentimiento `scan-evaluation-image-v1` además de telemetría; JPEG acotada en dominio; cola separada; retirada vacía pendientes; copias en PostHog fuera del borrado local; iOS no envía la imagen | Cliente implementado en el build interno de Android; uso previsto con fotos de prueba sin datos personales; art. 28 y supresión en proveedor pendientes |
| Registro de accesos e incidentes | No hay auditoría de accesos. El procedimiento básico de detección, registro, evaluación y gestión está en la sección siguiente. DP-12 no queda cubierto | Pendiente de evaluar antes de usuarios reales, en Android e iOS |

Fuente: docs/CONSTITUTION.md; android/app/src/main/AndroidManifest.xml; src/presentation/scan/

> **Hueco:** prueba de tráfico de red que demuestre ausencia de telemetría ML Kit en este proyecto.

## Registro local de trazas

- **Langfuse (opcional):** comentado en `.env.example` para trazas del entorno de desarrollo con agentes (`LANGFUSE_HOST` local). `setup-compliance detect` puede marcar `traceMonitoring.declared` sin que esté activo. No monitoriza ML Kit, el OCR ni los datos de medicación de la app, y no recibe las observaciones de PostHog.
- **App (MVP):** sin backend analítico propio. Las pautas y el historial permanecen en el dispositivo. El único envío de producto hacia un servicio de métricas es el de PostHog descrito arriba, acotado y opcional.
- **PostHog (observabilidad del reconocimiento):** `posthog-js` para métricas técnicas e ingestión `/batch/` separada para `scan_evaluation_image`. Desactivado por defecto. Métricas: consentimiento `scan-telemetry-v2`, desde Android y desde iOS. Imágenes: además `scan-evaluation-image-v1` y el build interno de Android; iOS no las envía. Clave y host EU obligatorios para cualquier envío. Los proyectos de prueba usan datos ficticios; «Discard client IP data» es un ajuste del proyecto PostHog configurado. El acuerdo de encargado y el canal de derechos sobre copias ya recibidas (métricas e imágenes) siguen pendientes antes de usuarios reales.

Fuente: .env.example; `setup-compliance detect` (traceMonitoring.declared, active: false)

> **Hueco:** política operativa si se activa Langfuse en desarrollo con datos sensibles en prompts de agentes.

## Incidentes y brechas

1. **Detección.** Quien mantiene el producto, o la persona que usa la app, advierte un acceso no previsto, la pérdida del dispositivo con la base local, un envío fuera de lo descrito (texto leído, código nacional, nombre de medicamento, o una foto desde iOS o desde el canal público) o un fallo que deja la base al alcance de un tercero.
2. **Registro.** Se anota la fecha, qué se observó, qué datos podían estar afectados y la plataforma. Ese apunte no sale de un registro de accesos de la app.
3. **Evaluación.** Se valora si hubo exposición de datos personales, si el riesgo para la persona es alto y si corresponde avisar a la autoridad de control en 72 horas y a la persona afectada cuando el riesgo sea alto (RGPD 33 y 34). Esta ficha no da por hecha esa evaluación ni cambia el estado de la DPIA.
4. **Gestión.** Se contiene el fallo: retirar el consentimiento afectado, dejar de enviar, corregir el cliente o indicar el borrado local. Se deja constancia de lo hecho y del resultado de la evaluación.

## Revisión

Revisar esta evaluación antes de distribución amplia, al añadir backend, nube o nuevos tratamientos, y cuando cambie el componente de OCR o las integraciones externas.

Fuente: docs/CONSTITUTION.md (estado DPIA)

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.
