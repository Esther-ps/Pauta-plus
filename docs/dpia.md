<!-- setup-compliance sha256=e628505ce068906c244ac7bf9aaffaf5950427d74951e3b296600d7c8d7cb910 -->
# Evaluación de impacto en la protección de datos (DPIA)

Reglamento (UE) 2016/679, art. 35. Fecha: 2026-12-14.

## Datos del proyecto

- **Rol en el tratamiento:** la persona usuaria trata sus propios datos en el dispositivo; formalización del rol antes de distribución amplia pendiente.
- **Interesados:** usuarios adultos que gestionan su propia medicación o suplementación.
- **Categorías especiales:** medicamentos, suplementos, pautas y registros de tomas (datos de salud en el sentido del RGPD 9).
- **Estado de la DPIA:** pendiente de evaluar necesidad formal antes de despliegue con usuarios reales (esta ficha es base orientativa del bootcamp, no sustituye una DPIA aprobada).

Fuente: docs/CONSTITUTION.md, sección «Datos personales»

## 1. Descripción del tratamiento y sus fines

Organización y seguimiento de tomas: catálogo de productos, pautas, panel diario, historial, recordatorios locales (Android), consulta documental CIMA-AEMPS, OCR opcional del envase en dispositivo. Datos en SQLite local; imagen de envase procesada y descartada tras OCR.

Fuente: README.md; docs/ARCHITECTURE.md; docs/CONSTITUTION.md (§8)

## 2. Necesidad y proporcionalidad

Base jurídica prevista: consentimiento explícito (RGPD 6.1.a) con excepción 9.2.a para categorías de salud registradas por la persona. Minimización y almacenamiento local en MVP; `allowBackup=false` en Android.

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

Fuente: docs/CONSTITUTION.md; docs/THIRD_PARTY.md; docs/security.md; `.agents/skills/data-protection-guideline/assets/checklist.md`

## 4. Medidas previstas

| Riesgo | Medida | Estado |
| --- | --- | --- |
| Pérdida local | Aviso en README; PDF local; sin backup automático Android | Implementado en cliente (MVP) |
| Notificaciones / logs | Constitución exige minimizar exposición; registros sin datos sanitarios innecesarios | Parcial; revisar en despliegue |
| Categorías especiales | Consentimiento y borrado en app; sin backend en MVP | Implementado |
| CIMA | Solo parámetros públicos de búsqueda; sin pautas ni historial | Documentado en constitución |
| ML Kit | OCR on-device; imagen descartada; bloqueo DataTransport en manifiesto | Implementado con límites documentados |
| OCR erróneo | Pantalla de revisión editable; elección explícita en CIMA; registro manual; avisos de limitaciones en UI | Parcial; la persona puede confirmar datos incorrectos (ver docs/security.md T-OCR) |

Fuente: docs/CONSTITUTION.md; android/app/src/main/AndroidManifest.xml; src/presentation/scan/

> **Hueco:** prueba de tráfico de red que demuestre ausencia de telemetría ML Kit en este proyecto.

## Registro local de trazas

- **Langfuse (opcional):** comentado en `.env.example` para trazas del entorno de desarrollo con agentes (`LANGFUSE_HOST` local). `setup-compliance detect` puede marcar `traceMonitoring.declared` sin que esté activo. **No monitoriza ML Kit, OCR ni datos de medicación en la app.**
- **App (MVP):** sin backend analítico propio; sin envío de pautas ni historial a servicios de evaluación de producto.
- **PostHog / analítica de uso:** pendiente de issue aparte según feedback del bootcamp; **no instalado** en este alcance.

Fuente: .env.example; `setup-compliance detect` (traceMonitoring.declared, active: false)

> **Hueco:** política operativa si se activa Langfuse en desarrollo con datos sensibles en prompts de agentes.

## Revisión

Revisar esta evaluación antes de distribución amplia, al añadir backend, nube o nuevos tratamientos, y cuando cambie el componente de OCR o las integraciones externas.

Fuente: docs/CONSTITUTION.md (estado DPIA)

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.
