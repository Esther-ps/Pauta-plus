<!-- setup-compliance sha256=ca6ea27cde6ea077f9caaad2ae69e5dfcdc539f1f36f2aee129eaaa3bfc9c766 -->
# System card

Fecha: 2026-12-14.

## Descripción del sistema

pauta+ es una aplicación **mobile first** (Vite + React + TypeScript, **Capacitor 9** — `@capacitor/core` ^9.1.1 en `package.json`, SQLite local) para catálogo, pautas, panel diario, historial, recordatorios Android, consulta CIMA-AEMPS y OCR de envase en Android vía plugin nativo y **ML Kit Text Recognition** 16.0.1. Despliegue: build web, sincronización Capacitor y APK Android; **sin contenedores Docker** ni backend en el MVP.

Fuente: package.json; docs/ARCHITECTURE.md; docs/CONSTITUTION.md (stack)

## Uso previsto y fuera de uso

- **Uso previsto:** organización personal de medicación y suplementación por adultos en su dispositivo.
- **Usuarios:** personas que gestionan sus propias rutinas (30–50 años, perfil bootcamp).
- **Fuera de uso:** diagnóstico, recomendación de tratamiento, sustitución del criterio profesional sanitario (docs/CONSTITUTION.md).

Fuente: README.md; docs/CONSTITUTION.md (§7)

## Modelos y datos

- **ML Kit:** modelo latino empaquetado en el APK (`android/app/build.gradle`); proveedor Google; sin entrenamiento en el repositorio.
- **model-card.md / data-card.md:** no se generan como fichas propias: no hay modelo ni conjunto de entrenamiento desarrollado por el equipo; ML Kit queda descrito en `docs/THIRD_PARTY.md`, `docs/ARCHITECTURE.md` y esta ficha.

Fuente: docs/THIRD_PARTY.md; `setup-compliance detect` (aiSignals vacío en npm; dependencia Gradle)

## Evaluación

Pruebas automatizadas Vitest, fronteras de capas (`check:boundaries`), build web y Gradle `assembleDebug` documentados en `docs/validation-bootcamp.md`. Supervisión humana en OCR y decisiones de medicación (docs/CONSTITUTION.md 7.5).

**Langfuse:** variables opcionales en `.env.example` para telemetría local del flujo de agentes de desarrollo (`setup-langfuse`). **No** se usa para monitorizar ML Kit ni el comportamiento del OCR en la app.

**PostHog (u otra analítica de producto):** queda fuera de esta entrega; el feedback del bootcamp apunta a abordar la evaluación en una **issue independiente**. Sin PostHog ni SDK equivalente instalado en el cliente.

Fuente: docs/validation-bootcamp.md; .env.example; README.md (alcance)

## Limitaciones y riesgos

MVP local sin sync en nube; DPIA formal pendiente; posible telemetría ML Kit; iOS fuera de entrega actual. Detalle normativo y de datos: `docs/ai-act.md`, `docs/dpia.md`, `docs/security.md`, `docs/CONSTITUTION.md`.

Fuente: README.md; docs/CONSTITUTION.md

> **Hueco:** validación sistemática en dispositivo Android físico (pendiente en README).

Documento orientativo: no certifica cumplimiento ni es asesoramiento jurídico.
