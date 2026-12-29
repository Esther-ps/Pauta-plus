<!-- setup-compliance sha256=ca6ea27cde6ea077f9caaad2ae69e5dfcdc539f1f36f2aee129eaaa3bfc9c766 -->
# System card

Fecha: 2026-12-14.

## Descripción del sistema

pauta+ es una aplicación **mobile first** (Vite + React + TypeScript, **Capacitor 9** — `@capacitor/core` ^9.1.1 y `@capacitor/ios` 9.1.1 en `package.json`, identificador `plus.pauta.app`, SQLite local) para catálogo, pautas, panel diario, historial, recordatorios locales en Android e iOS, consulta CIMA-AEMPS y escaneo de envase. En Android el plugin usa **ML Kit** empaquetado (text-recognition 16.0.1, barcode-scanning 17.3.0). En iOS el mismo reconocimiento es Vision en el dispositivo. Despliegue: build web, sincronización Capacitor, APK Android y el proyecto iOS del mismo repositorio. En esta fase iOS cubre arranque, SQLite local, flujos compartidos, recordatorios locales y reconocimiento del envase: sin App Store y sin PDF nativo. La prueba en iPhone del reconocimiento no consta. La base iOS queda fuera de la copia automática y desinstalar puede borrarla. **Sin contenedores Docker** ni backend en el MVP. Datos de desarrollo ficticios.

Fuente: package.json; docs/ARCHITECTURE.md; docs/CONSTITUTION.md (stack)

## Despliegue sin Docker

El producto es un **cliente** empaquetado (web estática, proyecto Gradle Android y proyecto `ios/`). En Windows el flujo es instalar, probar y `pnpm run build`; Android sigue con `pnpm run cap:sync` → `assembleDebug` o release firmado en Android Studio. Abrir y ejecutar iOS exige macOS y Xcode. Preparar el proyecto exige CocoaPods (`pnpm run ios:prepare`, que llama a `cap:sync:ios`). No hay servicios HTTP propios, workers ni bases de datos en servidor en el MVP: SQLite vive en el dispositivo y CIMA-AEMPS es un tercero consultado bajo demanda. Contenedores Docker no aportan valor al ciclo de build actual (no orquestan runtime de la app ni entorno de datos centralizado). Un entorno reproducible del cliente web y Android se obtiene con Node 24+, pnpm bloqueado, JDK del Android Studio y el SDK declarado en `android/`. Langfuse u otros stacks locales para agentes de desarrollo son opcionales y no sustituyen el empaquetado de la app. La validación en simulador iOS no consta.

Fuente: docs/ARCHITECTURE.md; docs/CONSTITUTION.md (stack excluido); [COMMANDS.md](COMMANDS.md)

## Uso previsto y fuera de uso

- **Uso previsto:** organización personal de medicación y suplementación por adultos en su dispositivo.
- **Usuarios:** personas que gestionan sus propias rutinas de forma autónoma (público previsto 30–50 años).
- **Fuera de uso:** diagnóstico, recomendación de tratamiento, sustitución del criterio profesional sanitario (docs/CONSTITUTION.md).

Fuente: README.md; docs/CONSTITUTION.md (§7)

## Modelos y datos

- **ML Kit:** modelo latino empaquetado en el APK (`android/app/build.gradle`); proveedor Google; sin entrenamiento en el repositorio. Sigue en Android.
- **Vision:** reconocimiento del envase en el dispositivo iOS (`VNRecognizeTextRequest`, `VNDetectBarcodesRequest`); sin entrenamiento en el repositorio y sin servicio de pago.
- **model-card.md / data-card.md:** no se generan como fichas propias: no hay modelo ni conjunto de entrenamiento desarrollado por el equipo; ML Kit y Vision quedan descritos en `docs/THIRD_PARTY.md`, `docs/ARCHITECTURE.md` y esta ficha.

Fuente: docs/THIRD_PARTY.md; `setup-compliance detect` (aiSignals vacío en npm; dependencia Gradle)

## Evaluación

**Metodología (sin resultados puntuales en el repositorio):**

1. **Vitest:** dominio, aplicación y adaptadores acotados según el plan de cada tarea.
2. **Fronteras de capas:** `pnpm run check:boundaries` (dependency-cruiser).
3. **Build cliente web (CI y local):** `pnpm run build` (Vitest y fronteras en CI; sin `cap:sync` en GitHub Actions). **Empaquetado Android (local):** `pnpm run cap:sync` y, cuando aplique, Gradle `assembleDebug` o release (comandos en [COMMANDS.md](COMMANDS.md) y [README.md](../README.md#arranque)).
4. **Nativo Android:** recordatorios, escaneo de envase (texto y códigos) y entrega offline se contrastan en emulador o dispositivo según [ARCHITECTURE.md](ARCHITECTURE.md); la validación sistemática en hardware físico sigue pendiente. El reconocimiento en iPhone no consta hecho ([validation/ios-medicine-box-vision-matrix.md](validation/ios-medicine-box-vision-matrix.md)). No documentar como garantizado un comportamiento nativo no contrastado (docs/CONSTITUTION.md §10.5–10.6).
5. **Supervisión humana:** la persona revisa el borrador del envase (OCR y CN derivado del código) y confirma el alta (docs/CONSTITUTION.md 7.5).
6. **Guardrails de escaneo on-device:** límites de imagen y texto, un reconocimiento en vuelo, tiempo máximo e intentos por sesión — `src/domain/scan/medicine-box-ocr-guardrails.ts`; heurísticas del borrador en `build-medicine-box-label.ts`; parseo y fusión de códigos en `parse-medicine-box-barcodes.ts` y `merge-medicine-box-label-from-sources.ts` (regresión Vitest; matriz [validation/barcode-scan-matrix.md](validation/barcode-scan-matrix.md)). Detalle en [ARCHITECTURE.md](ARCHITECTURE.md) y [security.md](security.md). Precisión con ML Kit en emulador o dispositivo: pendiente de validación manual del plan de producto.

Los informes con métricas concretas de sesiones, matrices fechadas o recuentos históricos de pruebas no forman parte de la documentación versionada del producto.

**Langfuse:** variables opcionales en `.env.example` para telemetría local del flujo de agentes de desarrollo (`setup-langfuse`). No monitoriza ML Kit ni el OCR de la app, y no recibe las observaciones de escaneo.

**PostHog (observabilidad del reconocimiento en cliente):** herramienta opcional en Android e iOS. **Canal público** (`production`): métricas vía `posthog-js` con `scan-telemetry-v2`, clave y host EU, desde Android y desde iOS; sin imágenes. **Canal interno** (`internal_evaluation`, APK `.scaneval`): además puede enviar JPEG de evaluación (`scan_evaluation_image`) por `/batch/` con `scan-evaluation-image-v1` y build Gradle alineado; iOS no envía esa imagen; `VITE_SCAN_EVALUATION_IMAGES` en el manifiesto **no** habilita imágenes en el canal público. El payload de métricas incluye duraciones y esquema versionado; sin texto OCR ni medicación. `scan-telemetry-v1` no autoriza propiedades nuevas de calidad. El adaptador no llama a `identify` y configura `person_profiles: 'never'` (véase [THIRD_PARTY.md](THIRD_PARTY.md)). Retirar consentimiento vacía colas en memoria; copias ya aceptadas por PostHog quedan fuera del borrado local. En proyectos de prueba, datos ficticios; «Discard client IP data» no equivale a anonimización completa. Acuerdo de encargado y supresión en proveedor pendientes (CL-01 en `docs/CONSTITUTION.md`).

Fuente: docs/CONSTITUTION.md (§8 y §10.6); docs/ARCHITECTURE.md; .env.example; README.md (alcance)

## Preparación para producción (estado)

| Ámbito | Estado |
| --- | --- |
| Cliente Android funcional | Implementado; APK debug local y [release demo v1.0.0-demo](https://github.com/Esther-ps/Pauta-plus/releases/tag/v1.0.0-demo) (instalación directa; no es canal Play) |
| Pruebas automatizadas del cliente web | Vitest, fronteras y `pnpm run build` en **GitHub Actions** ([CONTRIBUTING.md](CONTRIBUTING.md)); `cap:sync`/Gradle solo en local |
| Validación en dispositivo físico | Pendiente: recordatorios background, escaneo real (OCR y códigos), modo avión, validación nativa CIMA |
| Cliente iOS | Proyecto en el repositorio (`@capacitor/ios` 9.1.1, `plus.pauta.app`): arranque, SQLite local, flujos compartidos, recordatorios locales y reconocimiento del envase con Vision. Sin App Store y sin PDF nativo. ML Kit sigue en Android. La base queda fuera de la copia automática; desinstalar puede borrarla. La prueba en iPhone del reconocimiento no consta |
| Google Play | Pendiente: **AAB** release firmado (distinto del APK debug o demo), ficha de Play Console, política de privacidad enlazada, **Data safety**, pruebas en dispositivos objetivo y permisos (`CAMERA`, notificaciones, alarmas exactas si aplica) |

Ninguna fila anterior implica homologación sanitaria, certificación RGPD ni garantía de comportamiento nativo no contrastado en hardware.

Fuente: README.md; docs/USAGE.md; docs/CONSTITUTION.md §10.5–10.6

## Limitaciones y riesgos

MVP local sin sync en nube; DPIA formal pendiente; posible telemetría ML Kit; telemetría PostHog del escaneo opcional, con copias ya recibidas fuera del borrado local. El cliente iOS incluye el reconocimiento del envase con Vision, además del arranque, la SQLite local, los flujos compartidos y los recordatorios locales (sin App Store y sin PDF nativo); la prueba en iPhone del reconocimiento no consta. La base queda fuera de la copia automática y desinstalar puede borrarla. Detalle normativo y de datos: `docs/ai-act.md`, `docs/dpia.md`, `docs/security.md`, `docs/CONSTITUTION.md`, `docs/THIRD_PARTY.md`.

Fuente: README.md; docs/CONSTITUTION.md

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.