# Mapa de capas

Estas rutas son la referencia válida para ubicar archivos. El **stack móvil está decidido** (Capacitor + Ionic React + Vite). Los detalles de cada tarea (ficheros, operaciones, pasos) van en el plan de su issue.

## Stack tecnológico aprobado

| Capa del producto | Tecnología | Notas |
| --- | --- | --- |
| Cliente UI | Ionic React + React + TypeScript | Componentes en presentación; sin lógica de negocio |
| Build / dev server | Vite | Salida web consumida por Capacitor |
| Nativo | Capacitor  (`android/`; `ios/` más adelante) | Sync tras `npm run build` |
| Estado | Zustand | Stores en presentación o capa acordada en cada tarea; dominio sin Zustand |
| Persistencia | SQLite | Plugin de comunidad (p. ej. `@capacitor-community/sqlite`); no usar Preferences para el modelo de datos principal |
| Recordatorios | `@capacitor/local-notifications` | PoC en Android real antes del sistema completo |
| Ciclo de vida | `@capacitor/app` | Reprogramación tras reinicio o cambio de permisos de alarmas |
| Tests | Vitest | Unitarios y de lógica de aplicación/dominio |
| Información farmacológica | API CIMA-AEMPS | Solo consulta documental; requiere red puntual |

**Validación de versiones:** al inicializar el proyecto, alinear versiones de `@capacitor/core`, plugins oficiales, `@ionic/react`, Vite y el plugin SQLite elegido según la documentación Ionic/Capacitor vigente. Registrar en el plan de la tarea de scaffold las versiones fijadas.

**Excluido inicialmente:** NestJS, PostgreSQL, Docker, Auth0, backend propio, versión de escritorio.

## Plataformas

- Mobile first.
- **Primera entrega:** Android (Android Studio, dispositivo físico recomendado para notificaciones).
- **iOS:** misma base Capacitor; validación posterior.
- Sin app de escritorio.

## Contexto de arquitectura

- Una aplicación cliente; almacenamiento **local** sin backend en el MVP.
- Organización **solo por capa** bajo `src/` (dominio único: medicación y suplementación del usuario).
- Priorizar **simplicidad** y mantenibilidad; evitar sobreingeniería.
- La lógica de negocio (dominio + aplicación) es independiente de Ionic, SQLite y plugins Capacitor; la infraestructura implementa puertos.

## Mapa de capas

| Rol | Ruta o glob | Notas |
| --- | --- | --- |
| Presentación | `src/presentation/**` | Páginas Ionic, navegación, formularios, stores Zustand de UI; sin reglas de negocio |
| Aplicación | `src/application/**` | Casos de uso, orquestación |
| Dominio | `src/domain/**` | Entidades, reglas, interfaces de repositorio y de notificaciones |
| Infraestructura | `src/infrastructure/**` | SQLite, cliente CIMA, adaptador Local Notifications |
| Shared | `src/shared/**` | Utilidades sin negocio |
| Platform | `src/platform/**` | Envoltorios finos sobre APIs Capacitor si hace falta aislar el plugin |
| Raíz de composición | `src/main.tsx` | Arranque Ionic React + proveedores (ajustar si el scaffold usa otra ruta) |
| Pruebas | `src/**/*.test.ts`, `src/**/*.spec.ts` | Vitest, junto al código probado |
| Proyectos nativos | `android/**` | Generado por Capacitor; permisos y manifiesto Android |

## Módulos

Organización solo por capa.

## Framework

| Ruta impuesta | Rol | Restricción |
| --- | --- | --- |
| `android/**` | Proyecto Gradle Capacitor | Permisos de notificación y alarmas exactas según documentación del plugin |
| `index.html`, `vite.config.ts` (raíz, al scaffold) | Vite | Build hacia `www` o `dist` según plantilla Ionic |
| `src/presentation/**` | Ionic React | Sin imports de infraestructura ni SQLite directos |

## Sistema de recordatorios

Funcionalidad **prioritaria**. La infraestructura expone un puerto (p. ej. programar, cancelar, aplazar); la aplicación orquesta; el dominio define identidades y reglas de duplicados.

### Requisitos de producto (arquitectura debe permitir)

- Notificaciones locales: diarias, varias tomas al día, días concretos de la semana, tratamientos temporales e indefinidos.
- Aplazamiento, cancelación y reprogramación.
- Uso con pantalla bloqueada, en segundo plano y con la app cerrada de forma normal (dentro de lo que el SO permita).
- Funcionamiento sin internet para la programación local.
- Gestión de permisos.
- Recuperación tras reinicio del dispositivo cuando la plataforma lo permita (listener de `@capacitor/app`, persistencia de schedule en SQLite).
- Cambios de fecha, hora y zona horaria (reconciliar schedules al volver al primer plano).
- Prevención de notificaciones duplicadas (ids estables en dominio/infraestructura).

### Metodología

1. **Prueba de concepto** en dispositivo Android real (permisos, una o dos programaciones, aplazamiento) **antes** del sistema completo.
2. No documentar ni prometer comportamiento que no se haya validado en PoC o en pruebas en dispositivo.

### Restricciones conocidas (Android)

- Android 13+: permiso de notificaciones (`checkPermissions` / `requestPermissions` del plugin).
- Alarmas exactas: desde Android 12 puede requerirse `SCHEDULE_EXACT_ALARM` en el manifiesto; el usuario puede desactivar alarmas exactas en ajustes — el plugin puede usar alarmas **no exactas** como fallback (`checkExactNotificationSetting`, `changeExactNotificationSetting`).
- Android 14+: `USE_EXACT_ALARM` solo si las alarmas exactas son centrales para la app (valorar con criterio de producto académico).
- Android 15+: espacio privado puede ocultar notificaciones hasta desbloquear; no es detectable desde la app.
- Optimización de batería y fabricantes pueden retrasar o agrupar avisos.

### Restricciones conocidas (iOS)

- Validación pendiente de la primera entrega; en general: permisos de notificación, límites en segundo plano y políticas del sistema distintas a Android. Tratar iOS como objetivo de adaptación, no como referencia de la PoC.

## Intensidad y organización

- **Intensidad:** completa en dominio y aplicación cuando haya reglas no triviales; presentación ligera donde baste.
- **Organización:** solo por capa bajo `src/`.
- **Nombres de archivo:** TypeScript; casos de uso con verbos de negocio.

## Estilo de los casos de uso

Funciones o clases fábrica; un estilo único en el proyecto (se fija en la tarea de scaffold).

## Vocabulario de operaciones

- **Verbo de lectura:** `find` (por defecto).

## Errores de dominio

- Catálogo bajo `src/domain/`; una forma de entrega en todo el proyecto (excepciones o `Result`; se fija al scaffold).

## Verificación de fronteras

- **Herramienta:** por definir (p. ej. dependency-cruiser o eslint-plugin-import con reglas de capas).
- **Comando:** por definir con CI.

## Excepciones y decisiones

| Fecha | Regla | Decisión | Motivo |
| --- | --- | --- | --- |
| 2026-12-05 | R-AGT-01 | Mapa provisional sin framework | Estado previo a decisión de stack |
| 2026-12-06 | — | Capacitor + Ionic React + Vite | Sustituye Electron; plazo bootcamp y stack del curso |
| 2026-12-06 | — | Primera entrega solo Android | Tiempo y foco en recordatorios validados |