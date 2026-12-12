# Validación bootcamp — pauta+

Documento de evidencia y procedimientos para la entrega del proyecto final del bootcamp (HealthTech). Complementa [README.md](../README.md) y [docs/ARCHITECTURE.md](ARCHITECTURE.md). **No sustituye** pruebas manuales en navegador ni en emulador Android cuando aún no se han ejecutado en esta sesión.

**Versión de app referenciada:** `1.0.0` (`package.json`, `android/app/build.gradle` tras TASK-02).

**Commit de referencia para regenerar el APK:** `b5403ed` (`test: add bootcamp validation report and align android version`, incluye `versionName` `1.0.0` e informe). Tras commits posteriores al binario, **regenerar el APK** y actualizar esta línea con el nuevo hash (el informe puede avanzar en commits distintos).

---

## Evidencia automatizada (code-tester)

| Sesión | Commit / task | Comandos |
| --- | --- | --- |
| Inicial | `aedc5e6`, TASK-01 (ronda 0) | install, test, boundaries, audit, build, cap:sync, Gradle |
| Cierre | `73ef38c` (documentación), TASK-06 | `pnpm test`, `check:boundaries`, `build` re-ejecutados 2026-12-12 |

Las filas de la tabla siguiente reflejan la evidencia acumulada; los recuentos de test/fronteras/build coinciden en ambas sesiones.

| Comprobación | Comando / artefacto | Resultado |
| --- | --- | --- |
| Suite unitaria e integración (Vitest) | `pnpm test` | **62** archivos de prueba, **244** tests, **todas superadas** |
| Fronteras entre capas | `pnpm run check:boundaries` | **Sin violaciones** (**161** módulos analizados) |
| Auditoría de dependencias | `pnpm audit` | **Sin vulnerabilidades** reportadas (salida limpia) |
| Build web | `pnpm run build` | **Correcto**; advertencias conocidas por chunk grande de **sql.js** (esperado en build con SQL.js para navegador) |
| Sincronización Capacitor | `pnpm run cap:sync` | **Correcto** |
| Build Android debug | `gradlew assembleDebug` (con `JAVA_HOME` del JBR de Android Studio) | **Correcto** |
| APK debug | `android/app/build/outputs/apk/debug/app-debug.apk` | Generado; tamaño **~70 992 480** bytes (~67,7 MiB) |

**Identificación del binario:** el APK debug **no** se versiona en git. Conservar copia local o adjuntar a la entrega fuera del repositorio. Al regenerar, anotar commit + `versionName` + fecha.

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

## Pruebas manuales ejecutadas (2026-12-12)

Sesión en **Chrome** (`pnpm run dev`, `http://127.0.0.1:5173/`) y **emulador Android** (`emulator-5554`). Datos ficticios. No sustituyen el checklist completo del encargo; lo no probado aquí sigue en **Pendiente manual** en la matriz.

| Comprobación | Plataforma | Resultado |
| --- | --- | --- |
| Pantalla de consentimiento y botón «Acepto y quiero continuar» | Navegador | Superada: tras aceptar, entra en panel **Hoy** |
| Barra inferior fija (Hoy, Medicación, Vademécum, Historial, Ajustes) | Navegador | Superada: navegación entre secciones sin errores visibles |
| Identidad visual (logotipo «pauta+», paleta teal) | Navegador | Superada en cabecera y Medicación |
| Texto CIMA requiere conexión en Vademécum | Navegador | Superada: mensaje visible en pantalla |
| Instalación APK debug | Emulador Android | Superada vía `adb install -r` |
| Arranque de la app tras instalar | Emulador Android | Superada: `am start -n plus.pauta.app/.MainActivity` sin error de instalación |
| Versión de producto en dispositivo | Emulador Android | Superada: `versionName=1.0.0`, `applicationId` `plus.pauta.app` |

---

## Matriz de pruebas

Leyenda de **estado:**

- **Superada** — evidencia automatizada o manual documentada.
- **Fallida** — ejecutada y no cumple lo esperado (con incidencia).
- **Pendiente manual** — no ejecutada en esta campaña o solo cubierta por tests indirectos.

### Herramientas de calidad y entrega

| Funcionalidad | Plataforma | Esperado | Obtenido | Estado | Incidencias |
| --- | --- | --- | --- | --- | --- |
| Suite Vitest | Node (CI/local) | 0 fallos | 244/244 OK, 62 archivos | Superada | — |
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
| CIMA: solo términos búsqueda públicos | Red | Sin pautas/historial en peticiones | Tests cliente CIMA | Superada (automatizado) | — |
| PDF local con aviso sanitario | Navegador / Android | Generación en dispositivo | Tests informe | Superada (automatizado) | — |
| Retirada consentimiento y borrado | UI | Acciones en Ajustes | Tests aplicación | Superada (automatizado) | Pendiente manual en APK |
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
| Cliente iOS | iOS físico/simulador | Fuera alcance MVP bootcamp | No build ni pruebas | Pendiente manual / fuera alcance | Constitución y README |
| Dispositivo Android físico | Hardware | Validación sistemática | No ejecutada en TASK-01 | Pendiente manual | Medios bootcamp |
| Navegador Chrome (flujos E2E) | Escritorio | Checklist usuario bootcamp | Consentimiento, shell, navegación 5 pestañas (2026-12-12) | Parcial | CRUD, PDF, CIMA en red: pendiente |
| Emulador Android (flujos E2E) | Emulador | Recordatorios, OCR, PDF share | Install + launch + versión 1.0.0 (2026-12-12) | Parcial | Recordatorios, OCR, PDF, modo avión: pendiente |

---

## Checklist resumen encargo usuario

| Área | Automatizado (tests / build) | Manual pendiente |
| --- | --- | --- |
| **MVP funcional** | Dominio, aplicación, gran parte de presentación e infraestructura vía 244 tests; APK debug compila | Navegador y emulador: flujos completos de catálogo, pautas, panel, CIMA, OCR, PDF, recordatorios |
| **Offline** | Repositorios locales, reconciliación, ausencia de backend | Modo avión en Android; persistencia navegador tras cierre |
| **Privacidad** | Consentimiento, borrado, textos en `privacy-content.ts`, cliente CIMA acotado | Lock screen real; instalación limpia solo Android; adb verificado en emulador |

---

## Limitaciones conocidas

1. **Pruebas manuales exhaustivas** del encargo (CRUD completo, recordatorios en background, OCR, PDF en Android, modo avión) siguen **pendientes o parciales**; la sesión 2026-12-12 cubre shell, navegación, instalación y versión (ver matriz).
2. **Dispositivo Android físico:** validación sistemática pendiente de medios (README).
3. **iOS:** fuera del alcance de esta entrega intermedia.
4. **`adb install`:** verificado en emulador el 2026-12-12; dispositivo físico sin contrastar.
5. **Recordatorios nativos:** Vitest no sustituye comprobación en emulador (ARCHITECTURE § Metodología de validación).
6. **Notificación de prueba** desde Inicio: auxiliar para permisos; no sustituye avisos ligados a pautas.
7. **Build warnings** por tamaño de chunk **sql.js** en build web: conocidos; no impidieron `assembleDebug`.

---

## Mantenimiento del documento

Tras cada merge relevante o regeneración del APK:

1. Actualizar **commit** y, si cambia, **`versionName`**.
2. Reejecutar TASK-01 (o equivalente) y refrescar la tabla de evidencia automatizada.
3. Sustituir **Pendiente manual** por **Superada** o **Fallida** solo con evidencia fechada (captura, nota de prueba con fecha en esta matriz).