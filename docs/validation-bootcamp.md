# Validación bootcamp — pauta+

Documento de evidencia y procedimientos para la entrega del proyecto final del bootcamp (HealthTech). Complementa [README.md](../README.md) y [docs/ARCHITECTURE.md](ARCHITECTURE.md). **No sustituye** pruebas manuales en navegador ni en emulador Android cuando aún no se han ejecutado en esta sesión.

**Versión de app referenciada:** `1.0.0` (`package.json`, `android/app/build.gradle` tras TASK-02).

**Commit de referencia del APK debug entregable:** se actualiza al final de cada regeneración documentada en «Trazabilidad del APK». El binario **no** se versiona en git; anotar `versionName`, commit y fecha junto a la copia local del `app-debug.apk`.

---

## Evidencia automatizada (code-tester)

| Sesión | Commit / task | Comandos |
| --- | --- | --- |
| Inicial | `aedc5e6`, TASK-01 (ronda 0) | install, test, boundaries, audit, build, cap:sync, Gradle |
| Cierre | `73ef38c` (documentación), TASK-06 | `pnpm test`, `check:boundaries`, `build` re-ejecutados 2026-12-12 |
| Auditoría documental | `ab47625` | `pnpm test` (62/244), `check:boundaries`, `build`, `cap:sync`, `assembleDebug`; `allowBackup=false` 2026-12-13 |
| Corrección documentación compliance bootcamp | `da4775b` | 2026-12-14: `pnpm test` (62/244), `check:boundaries`, `build`, `node .agents/skills/setup-compliance/scripts/setup-compliance.mjs detect` (sin `cap:sync` ni Gradle en esa sesión) |
| Guardrails OCR y retiro UI probe (#38) | `f3583b8`+ | 2026-12-15: `pnpm test` (71/292), `check:boundaries`, `build`, `cap:sync`, `assembleDebug` |

Las filas de la tabla siguiente reflejan la evidencia acumulada; los recuentos de test/fronteras/build de la sesión 2026-12-14 coinciden con la auditoría documental salvo que se indique otra cosa en la fila.

| Comprobación | Comando / artefacto | Resultado |
| --- | --- | --- |
| Suite unitaria e integración (Vitest) | `pnpm test` | **71** archivos de prueba, **292** tests, **todas superadas** (última sesión 2026-12-15, guardrails OCR #38) |
| Fronteras entre capas | `pnpm run check:boundaries` | **Sin violaciones** (**176** módulos analizados) |
| Auditoría de dependencias | `pnpm audit` | **Sin vulnerabilidades** reportadas (salida limpia) |
| Build web | `pnpm run build` | **Correcto**; advertencias conocidas por chunk grande de **sql.js** (esperado en build con SQL.js para navegador) |
| Sincronización Capacitor | `pnpm run cap:sync` | **Correcto** |
| Build Android debug | `gradlew assembleDebug` (con `JAVA_HOME` del JBR de Android Studio) | **Correcto** |
| APK debug | `android/app/build/outputs/apk/debug/app-debug.apk` | Generado; tamaño **~70 992 480** bytes (~67,7 MiB) |

**Identificación del binario:** el APK debug **no** se versiona en git. Conservar copia local o adjuntar a la entrega fuera del repositorio. Al regenerar, anotar commit + `versionName` + fecha.

---

## Documentación de compliance (bootcamp)

Base orientativa generada con la skill `setup-compliance` del paquete delivery-workflow. **No certifica** cumplimiento normativo.

| Documento | Comprobación |
| --- | --- |
| [ai-act.md](ai-act.md) | Categoría propuesta y recorrido con líneas `Fuente:` |
| [dpia.md](dpia.md) | Coherencia con `CONSTITUTION.md` (§8); riesgos `DP-NN` donde aplica |
| [security.md](security.md) | Amenazas locales y nota de no aplicabilidad de prompt injection LLM al OCR |
| [system-card.md](system-card.md) | Capacitor 9 (`package.json`), ML Kit tercero, **sin Docker**; Langfuse no monitoriza el OCR; PostHog EU opcional, con consentimiento aparte y payload acotado |

Comando de estado: `node .agents/skills/setup-compliance/scripts/setup-compliance.mjs detect` (cuatro docs en `generado` o `editado` tras correcciones manuales).

**model-card / data-card:** no aplican (sin modelo ni datos de entrenamiento propios; ver `system-card.md` y `THIRD_PARTY.md`).

---

## Procedimiento: generar APK debug

Ejecutar en la **raíz del repositorio** (carpeta con `package.json`).

1. **Dependencias:** `pnpm install --frozen-lockfile`
2. **Build web:** `pnpm run build`
3. **Sincronizar Android:** `pnpm run cap:sync`
4. **JDK:** exportar `JAVA_HOME` al JBR incluido en Android Studio (ruta típica en Windows: `C:\Program Files\Android\Android Studio\jbr`)
5. **Gradle:** desde `android/`:
   - Windows: `.\gradlew.bat assembleDebug`
   - Linux/macOS: `./gradlew assembleDebug`
6. **Salida:** `android/app/build/outputs/apk/debug/app-debug.apk`

**No commitear** el APK ni artefactos bajo `android/app/build/`.

Atajo documentado en el proyecto: `pnpm run android:prepare` (build + cap:sync); después ejecutar Gradle como arriba.

---

## Instalación en dispositivo Android

### Instalación manual (archivo APK)

1. Copiar `app-debug.apk` al dispositivo (USB, correo, Drive, etc.).
2. En **Ajustes → Seguridad** (o **Apps**), permitir **instalar aplicaciones de orígenes desconocidos** para el gestor de archivos o navegador que uses.
3. Abrir el APK y confirmar la instalación.

### Instalación con ADB (opcional)

Con depuración USB activada y el dispositivo autorizado:

```text
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

**Verificado (2026-12-12, emulador `emulator-5554`):** `adb install -r` sobre `app-debug.apk` → `Success`. Tras alinear `versionName` a `1.0.0` y regenerar el APK, `dumpsys package plus.pauta.app` reporta `versionName=1.0.0`. Ruta de `adb`: `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`.

---

## Pruebas manuales durante el desarrollo (navegador)

Sesiones con **`pnpm run dev`** en **Chrome** (SQL.js/IndexedDB, sin APIs nativas). Datos ficticios. **No** son la campaña formal sobre el APK final; documentan lo contrastado iterando en UI antes del informe de entrega.

| Comprobación | Resultado documentado |
| --- | --- |
| Registro y rectificación de tomas; rechazo de horas futuras | Superada en sesiones manuales de desarrollo |
| Cambio de día en panel; apertura de toma de ayer desde panel de hoy | Superada en sesiones manuales de desarrollo |
| Alta/edición de pautas: doble clic en Guardar no duplicó pauta activa; pausa/reanudación; persistencia al recargar | Superada en la misma sesión de desarrollo (Chrome) |
| Persistencia del historial tras cerrar y volver a abrir el navegador | **No contrastada** de forma explícita en matriz (sigue pendiente) |

---

## Pruebas manuales sobre APK / emulador (campaña 2026-12-12)

Sesión formal documentada en **Chrome** (`http://127.0.0.1:5173/`) y **emulador Android** (`emulator-5554`) contra APK generado en el commit **`b5403ed`** (`versionName` 1.0.0). Datos ficticios. Lo no listado aquí permanece **Pendiente manual** en la matriz.

| Comprobación | Plataforma | Resultado |
| --- | --- | --- |
| Pantalla de consentimiento y botón «Acepto y quiero continuar» | Navegador | Superada: tras aceptar, entra en **Hoy** |
| Barra inferior fija (Hoy, Medicación, Vademécum, Historial, Ajustes) | Navegador | Superada: navegación entre secciones sin errores visibles |
| Identidad visual (logotipo «pauta+», paleta teal) | Navegador | Superada en cabecera y Medicación |
| Texto CIMA requiere conexión en Vademécum | Navegador | Superada: mensaje visible en pantalla |
| Instalación APK debug (`b5403ed`) | Emulador Android | Superada vía `adb install -r` |
| Arranque tras instalar | Emulador Android | Superada: `am start -n plus.pauta.app/.MainActivity` |
| Versión en dispositivo | Emulador Android | Superada: `versionName=1.0.0`, `applicationId` `plus.pauta.app` |

---

## Matriz de pruebas

Leyenda de **estado:**

- **Superada** — evidencia automatizada o manual documentada.
- **Fallida** — ejecutada y no cumple lo esperado (con incidencia).
- **Pendiente manual** — no ejecutada en esta campaña o solo cubierta por tests indirectos.

### Herramientas de calidad y entrega

| Funcionalidad | Plataforma | Esperado | Obtenido | Estado | Incidencias |
| --- | --- | --- | --- | --- | --- |
| Suite Vitest | Node (CI/local) | 0 fallos | 292/292 OK, 71 archivos | Superada | Sesión 2026-12-15 (#38) |
| Fronteras capas | Node | 0 violaciones | 161 módulos OK | Superada | — |
| `pnpm audit` | Node | Sin hallazgos críticos | Limpio | Superada | — |
| `pnpm run build` | Node | Build exitoso | OK con warnings sql.js chunk | Superada | Warning de tamaño de chunk sql.js; no bloquea APK |
| `cap:sync` | Node + android/ | Proyecto Android actualizado | OK | Superada | — |
| `assembleDebug` | Android Gradle | APK debug | OK | Superada | — |
| APK tamaño razonable | Android | APK generado | ~70 992 480 bytes | Superada | — |

### MVP funcional (checklist encargo)

| Funcionalidad | Plataforma | Esperado | Obtenido | Estado | Incidencias |
| --- | --- | --- | --- | --- | --- |
| Catálogo de medicamentos/suplementos | Navegador | CRUD local, datos ficticios | Tests de dominio/aplicación/repositorio | Superada (automatizado) | UI manual navegador: pendiente |
| Catálogo | Android | Igual que web + SQLite nativo | Misma base de tests; APK compila | Pendiente manual | Validar en emulador/dispositivo |
| Pautas (crear, editar, pausar, eliminar) | Navegador | Persistencia y reglas de negocio | Tests `reconcile`, pautas, intakes | Superada (automatizado) | Flujo completo UI: pendiente |
| Pautas | Android | Sincronía con recordatorios | Lógica en tests; nativo no en Vitest | Pendiente manual | Emulador |
| Panel diario e historial | Navegador | Marcar realizada/omitida, rectificar | Tests intakes/historial | Superada (automatizado) | Sesiones manuales README parciales; checklist formal pendiente |
| Panel diario | Android | Mismo comportamiento | — | Pendiente manual | — |
| Resumen visual | Navegador / Android | Porcentajes y desglose | Tests de agregación si aplican | Superada (automatizado donde hay tests) | UI manual pendiente |
| Exportar informe PDF | Navegador | Generación local, intervalo ≤366 días | Tests dominio/renderer | Superada (automatizado) | Descarga real en Chrome: pendiente manual |
| Exportar informe PDF | Android | Guardar/compartir local | — | Pendiente manual | — |
| Vademécum CIMA-AEMPS | Navegador (red) | Búsqueda y ficha; sin enviar pautas/historial | Tests cliente HTTP / parsing | Superada (automatizado) | Búsqueda real contra API: pendiente manual |
| Vademécum | Android | Igual con red | — | Pendiente manual | — |
| OCR envase (ML Kit) | Navegador | No disponible | Código y guards | Superada (automatizado: no disponible) | — |
| Guardrails OCR (texto, concurrencia, intentos) | Cliente | Límites documentados y probados en Vitest | `medicine-box-ocr-guardrails`, adaptador imagen, `build-medicine-box-label` | Superada (automatizado) | Límites nativos de fichero: código en plugin; evidencia manual opcional |
| OCR envase | Android | OCR en dispositivo, sin nube | — | Pendiente manual | Requiere emulador/dispositivo con cámara o galería |
| Recordatorios de pauta | Navegador | Sin notificaciones nativas | Tests reconciliación sin scheduler real | Superada (automatizado) | — |
| Recordatorios de pauta | Android emulador | Programación, texto genérico, offline | Gradle OK; lógica en tests | Pendiente manual | ARCHITECTURE: varios escenarios nativos aún sin evidencia explícita en emulador |
| Aplazamiento aviso (5–30 min) | Android | Sin cambiar hora prevista | Tests `postponeReminderOccurrence`, bridge Capacitor | Superada (automatizado) | Acciones en notificación real: pendiente manual |
| Consentimiento `privacy-v2` y panel tras aceptar | Navegador / Android | Bloqueo sin consentimiento; textos de finalidad | Tests consent + pantalla privacidad; manual 2026-12-12: aceptar → Hoy | Superada (automatizado + navegador) | Instalación limpia solo Android: pendiente |
| Borrado global datos | Navegador / Android | Elimina SQLite y referencias avisos | Tests aplicación/repositorio | Superada (automatizado) | Confirmación en UI: pendiente manual |

### Offline y almacenamiento local

| Funcionalidad | Plataforma | Esperado | Obtenido | Estado | Incidencias |
| --- | --- | --- | --- | --- | --- |
| SQLite / SQL.js solo en dispositivo | Navegador | IndexedDB + SQL.js, sin backend propio | Implementación + tests repositorio | Superada (automatizado) | Persistencia tras cerrar pestaña: pendiente manual explícita (README) |
| SQLite nativo | Android | Datos solo en dispositivo | APK incluye plugins SQLite | Pendiente manual | — |
| Catálogo, pautas, panel sin red | Navegador / Android | Operativa sin internet | Diseño y tests sin red en dominio | Superada (automatizado) | Modo avión en dispositivo: pendiente manual |
| Recordatorios sin red | Android | Alarmas locales | Tests reconciliación | Pendiente manual | Entrega offline en emulador |
| CIMA solo con red | Navegador / Android | Vademécum requiere conexión; resto offline | Tests y guards | Superada (automatizado) | — |
| Sin backend / sin sync nube | Todas | MVP local únicamente | Constitución + ausencia de cliente servidor en código | Superada (código + fronteras) | — |

### Privacidad y cumplimiento informativo (MVP local)

| Funcionalidad | Plataforma | Esperado | Obtenido | Estado | Incidencias |
| --- | --- | --- | --- | --- | --- |
| Texto: datos solo en este dispositivo | UI consentimiento | Visible en pantalla Privacidad | `PRIVACY_INTRO` en `privacy-content.ts`; tests render `PrivacyConsentScreen` | Superada (automatizado + copy) | — |
| Texto: tomas, estados e historial | UI | Explicación clara | `PRIVACY_INTAKES`; assert en test | Superada | — |
| Derechos consulta/edición/eliminación | UI | Explicación en modo info | `PRIVACY_RIGHTS`; assert en test | Superada | — |
| Notificaciones genéricas en pantalla de bloqueo | UI + producto | El usuario informado antes de consentir | `PRIVACY_REMINDERS` en `privacy-content.ts` (líneas 14–15); render en `PrivacyConsentScreen.tsx` | Superada (copy en código) | Test Vitest no asserta `PRIVACY_REMINDERS` literal; comportamiento real del aviso en lock screen: **pendiente manual** Android |
| Aviso lock screen sin nombre/dosis visibles | Android | Título genérico («Recordatorio de pauta+» según README) | Documentado en README y ARCHITECTURE; scheduler en infraestructura | Pendiente manual | Comprobar en emulador con pantalla bloqueada |
| CIMA: solo términos búsqueda públicos en payload de la app | Red | Sin pautas/historial en peticiones del cliente | Tests cliente CIMA | Superada (automatizado) | AEMPS puede registrar términos e IP en servidor |
| `allowBackup=false` (datos sanitarios locales) | Android manifiesto | Sin backup automático de datos de la app | `AndroidManifest.xml` tras auditoría 2026-12-13 | Superada (código) | Regenerar APK; no implica auditoría de tráfico ML Kit |
| PDF local con aviso sanitario | Navegador / Android | Generación en dispositivo | Tests informe | Superada (automatizado) | — |
| Retirada consentimiento y borrado | UI | Acciones en Ajustes | Tests aplicación | Superada (automatizado) | Pendiente manual en APK |
| Telemetría de escaneo (PostHog) | Android / cliente | Desactivada sin `scan-telemetry-v1`; payload acotado; sin envío si faltan `VITE_POSTHOG_KEY` o `VITE_POSTHOG_HOST` | Tests de consentimiento, sesión de escaneo, adaptador (`sanitizeCapture`, token, cola si `capture()` noop) | Superada (automatizado + manual) | Manual 2026-12-14: emulador Android WebView 109, consentimiento ON, host EU, eventos visibles en PostHog Live. Ejemplo `attempt_succeeded` recibido (métricas técnicas, sin texto OCR): `ocrDurationMs` 745, `flowDurationMs` 4489, `recognizedFieldCount` 2, `expectedFieldCount` 5, `fieldFillRate` 0.4, `captureSource` gallery, `attemptIndex` 1, `recognitionAvailable` true. Proyecto con «Discard client IP data»; cliente con `$geoip_disable: true`. Borrado local no elimina copias ya recibidas. Datos de bootcamp ficticios |
| Secretos en repositorio / APK | Repo | Sin credenciales versionadas | `.env` en `.gitignore`; `pnpm audit` limpio; revisión manual sin hallazgos en archivos versionados | Superada (automatizado + revisión) | APK no escaneado por secretos dedicado |
| Temporales escaneo e informes PDF | Android / web | Descartar temporales; no borrar fotos del usuario | Comportamiento en código/README; sin evidencia manual de filesystem | Pendiente manual | Comprobar en emulador si hace falta evidencia explícita |

Referencias de código (notificaciones y privacidad):

- `src/presentation/privacy/privacy-content.ts` — `PRIVACY_REMINDERS` describe aviso genérico en pantalla de bloqueo y detalle solo dentro de la app.
- `src/presentation/privacy/PrivacyConsentScreen.test.tsx` — comprueba textos de intro, tomas, derechos y etiquetas de consentimiento.
- `src/application/notifications/reconcile-schedule-reminders.test.ts` — reconciliación y permisos.
- `docs/ARCHITECTURE.md` — metodología de validación de recordatorios.

### Plataformas no cubiertas en esta evidencia

| Funcionalidad | Plataforma | Esperado | Obtenido | Estado | Incidencias |
| --- | --- | --- | --- | --- | --- |
| Cliente iOS | iOS físico/simulador | Fuera de alcance de esta entrega | No build ni pruebas | Fuera de alcance | Constitución y README |
| Dispositivo Android físico | Hardware | Validación sistemática recordatorios/OCR/modo avión | No ejecutada | Pendiente manual | Medios bootcamp |
| Navegador Chrome (flujos E2E) | Escritorio | Checklist usuario bootcamp | Consentimiento, shell, navegación 5 pestañas (2026-12-12) | Parcial | CRUD, PDF, CIMA en red: pendiente |
| Emulador Android (flujos E2E) | Emulador | Recordatorios, OCR, PDF share | Install + launch + versión 1.0.0 (2026-12-12) | Parcial | Recordatorios, OCR, PDF, modo avión: pendiente |

---

## Checklist resumen encargo usuario

| Área | Automatizado (tests / build) | Manual pendiente |
| --- | --- | --- |
| **MVP funcional** | Dominio, aplicación, gran parte de presentación e infraestructura vía 292 tests; APK debug compila | Navegador y emulador: flujos completos de catálogo, pautas, panel, CIMA, OCR, PDF, recordatorios |
| **Offline** | Repositorios locales, reconciliación, ausencia de backend | Modo avión en Android; persistencia navegador tras cierre |
| **Privacidad** | Consentimiento `privacy-v2`, consentimiento `scan-telemetry-v1`, borrado local, textos en `privacy-content.ts`, cliente CIMA acotado, payload de telemetría acotado | Lock screen real; instalación limpia solo Android; adb verificado en emulador; envío real a PostHog y supresión de eventos al cerrar el bootcamp |

---

## Limitaciones conocidas

1. **Pruebas manuales exhaustivas** del encargo (CRUD completo, recordatorios en background, OCR, PDF en Android, modo avión) siguen **pendientes o parciales**; la sesión 2026-12-12 cubre shell, navegación, instalación y versión (ver matriz).
2. **Dispositivo Android físico:** validación sistemática pendiente de medios (README).
3. **iOS:** fuera del alcance de esta entrega (no pendiente de validar en esta fase).
4. **`adb install`:** verificado en emulador el 2026-12-12; dispositivo físico sin contrastar.
5. **Recordatorios nativos:** Vitest no sustituye comprobación en emulador (ARCHITECTURE § Metodología de validación).
6. **ML Kit:** medidas DataTransport en manifiesto; sin auditoría de red que certifique cero telemetría.
8. **CIMA:** términos de búsqueda e IP pueden quedar en registros del servicio público.
9. **Build warnings** por tamaño de chunk **sql.js** en build web: conocidos; no impidieron `assembleDebug`.
10. **PostHog:** métricas técnicas opcionales del escaneo, con datos ficticios en el bootcamp. Los eventos del proyecto de prueba se suprimen al cerrar la evaluación. El borrado local no elimina copias ya recibidas. «Discard client IP data» es un ajuste del proyecto y no acredita anonimización completa (CL-01 en `docs/CONSTITUTION.md` y `docs/dpia.md`). Langfuse no interviene en el OCR.

---

## Trazabilidad del APK (regeneración)

Completar esta tabla cada vez que se genere un `app-debug.apk` de referencia para entrega:

| Fecha | Commit git | `versionName` | Comandos | Tamaño APK (bytes) | Notas |
| --- | --- | --- | --- | --- | --- |
| 2026-12-12 | `b5403ed` | 1.0.0 | install, test, build, cap:sync, `assembleDebug` | 70 992 480 | Campaña manual § 2026-12-12 |
| 2026-12-13 | `ab47625` | 1.0.0 | test, boundaries, build, cap:sync, `assembleDebug` | 70 996 010 | `allowBackup=false`; manifest fusionado verificado |

---

## Mantenimiento del documento

Tras cada merge relevante o regeneración del APK:

1. Actualizar **commit** y, si cambia, **`versionName`**.
2. Reejecutar TASK-01 (o equivalente) y refrescar la tabla de evidencia automatizada.
3. Sustituir **Pendiente manual** por **Superada** o **Fallida** solo con evidencia fechada (captura, nota de prueba con fecha en esta matriz).