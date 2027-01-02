# Comandos del cliente

Gestor oficial: **pnpm** (no uses `npm install`, `npm ci` ni `npx cap` en el cliente). Versión en `packageManager` de `package.json` (`pnpm@12.15.0`). Instalaciones reproducibles con `pnpm-lock.yaml` y `.npmrc` (`package-manager-strict=true`).

Ejecuta estos comandos en la **raíz del repositorio** (carpeta con `package.json`), no dentro de `android/` ni `src/`.

## Herramientas de desarrollo (fuera del cliente)

| Recurso | Descripción |
| --- | --- |
| [tools/ocr-viewer/README.md](../tools/ocr-viewer/README.md) | Visor estático para JPEG de evaluación OCR (`evaluationImageDataUrl`); no entra en `pnpm run build` ni en Capacitor |

## Scripts de `package.json`

| Comando | Descripción |
| --- | --- |
| `pnpm install --frozen-lockfile` | Instala dependencias (CI y clon limpio) |
| `pnpm install` | Instala dependencias en desarrollo |
| `pnpm run dev` | Servidor Vite en el navegador |
| `pnpm run build` | `tsc -b` + bundle de producción en `dist/` |
| `pnpm test` | Vitest (unitarios y de capas en `src/`) |
| `pnpm run check:boundaries` | dependency-cruiser (reglas en `.dependency-cruiser.cjs`) |
| `pnpm audit` | Auditoría de vulnerabilidades conocidas |
| `pnpm run cap:sync` | Copia `dist/` a `android/` (`cap sync android`) y actualiza plugins Capacitor |
| `pnpm run cap:sync:ios` | `cap sync ios`. Exige macOS, Xcode y CocoaPods. CI no lo ejecuta |
| `pnpm run ios:prepare` | `build` + `cap:sync:ios`. Exige macOS, Xcode y CocoaPods antes de abrir `ios/` |
| `pnpm run ios:prepare:scan-diag` | Build iOS con diagnóstico local de Data Matrix y sin fotografías de evaluación. Exige macOS, Xcode y CocoaPods |
| `pnpm run android:prepare` | `build` + `cap:sync` (antes de Run en Android Studio) |
| `pnpm run android:assemble:debug` | `android:prepare` + Gradle `assembleDebug` (APK pública `plus.pauta.app`) |
| `pnpm run build:scan-evaluation` | Bundle Vite modo `scan-evaluation` (`.env.scan-evaluation`; escribe `dist/release-build-manifest.json`) |
| `pnpm run android:assemble:scan-evaluation` | `build:scan-evaluation` + `cap:sync` + Gradle con `PAUTA_INTERNAL_SCAN_EVAL=true` (APK `plus.pauta.app.scaneval`) |

### Alineación web ↔ Android (evaluación OCR)

Cada `vite build` genera `release-build-manifest.json` en `dist/` (canal y flag de imágenes). Tras `cap:sync` queda en `android/app/src/main/assets/public/`. La tarea Gradle **`validatePautaReleaseChannel`** (antes de `preBuild`) **falla** si:

- el manifiesto es `internal_evaluation` y Gradle no lleva `PAUTA_INTERNAL_SCAN_EVAL=true` (evita evaluación bajo `plus.pauta.app`);
- el manifiesto es `production` y Gradle lleva `PAUTA_INTERNAL_SCAN_EVAL=true`;
- el canal interno no declara `scanEvaluationImagesRequested: true`.

Comprobación automatizada en TypeScript: `release-build-alignment.test.ts`.

### Compilación interna de evaluación OCR (Android)

Solo mantenimiento o pruebas con **fotografías ficticias**, conservando los consentimientos `scan-telemetry-v2` y `scan-evaluation-image-v1`. El flag `VITE_SCAN_EVALUATION_IMAGES` del modo `scan-evaluation` declara la intención en el manifiesto; **sin** canal `internal_evaluation` y Gradle alineado el cliente **no** envía imágenes. No sustituye la validación nativa pendiente de OCR y CIMA en dispositivo.

1. PostHog EU en `.env` (como en builds normales).
2. **`pnpm run android:assemble:scan-evaluation`** (o los pasos sueltos: `build:scan-evaluation`, `cap:sync`, `PAUTA_INTERNAL_SCAN_EVAL=true` + `assembleDebug`). El script interno fija el sufijo Gradle; la APK **no** es publicable como `plus.pauta.app`.
3. Release pública: **`pnpm run android:assemble:debug`** (canal `production` en el manifiesto).

El `FileProvider` (`android/app/src/main/res/xml/file_paths.xml`) expone solo rutas usadas por `@capacitor/camera@9` (`Pictures/` en almacenamiento de la app y `cacheDir`) y por `@capacitor/share@9` / informes PDF (`cache/pauta-plus/`).

### TypeScript

`pnpm run build` usa referencias de proyecto (`tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.vitest.json`). Solo comprobación de tipos, sin bundle: `pnpm exec tsc -b`. Los tests que importan `node:fs` requieren `@types/node` (en `devDependencies`).

### Plugins nativos

Tras `pnpm add <paquete>`: `pnpm run build` y `pnpm run cap:sync`. Override de seguridad `tar@8.0.2` en `pnpm-workspace.yaml` (CLI de Capacitor).

## Capacitor (CLI vía pnpm)

No hay script `pnpm open android`. Usa el ejecutable del proyecto:

| Comando | Descripción |
| --- | --- |
| `pnpm exec cap open android` | Abre `android/` en Android Studio |
| `pnpm exec cap run android` | `sync` + build + despliegue en emulador o dispositivo |

`pnpm run cap:sync` equivale a `pnpm exec cap sync android` y **requiere** un `pnpm run build` previo con `dist/` actualizado.

`pnpm run cap:sync:ios` equivale a `pnpm exec cap sync ios`. `pnpm run ios:prepare` hace antes el build web. Los dos exigen **macOS, Xcode y CocoaPods**: `cap sync ios` instala los pods de `ios/`. (`@capacitor/ios` 9.1.1, identificador `plus.pauta.app`). En Windows se instala, se prueba y se compila la web, y el sync que corresponde es `cap:sync` de Android. **GitHub Actions no ejecuta** `cap:sync:ios`. Para abrir el proyecto: `pnpm exec cap open ios`.

### Diagnóstico local de Data Matrix en iOS

Contraste de `IOS-VIS-DM-01` en un iPhone. El panel de revisión y la consola `[pauta+ scan-eval]` quedan en el dispositivo. `.env.ios-scan-diag` fija `VITE_SCAN_EVALUATION_DIAG=true`, `VITE_SCAN_EVALUATION_IMAGES=false` y el canal `internal_evaluation`, porque un `vite build` de canal `production` apaga el panel. iOS no encola `scan_evaluation_image`. PostHog sigue limitado a las métricas ya cerradas: el adaptador descarta el payload GS1, el código nacional y la imagen. El 2027-01-02 un Data Matrix NTIN propuso el código nacional en iPhone. Este modo sigue sirviendo para ver las banderas locales. La telemetría de esa fila no está contrastada.

En macOS, desde la raíz:

```bash
pnpm run ios:prepare:scan-diag
pnpm exec cap open ios
```

`pnpm run build:scan-evaluation` no sirve para este contraste: ese modo pide las fotografías. Este bundle no se ensambla con `android:assemble:scan-evaluation`. Si `.env.local` define `VITE_SCAN_EVALUATION_IMAGES=true`, ese valor pisa el del modo; quítalo antes de compilar.

Tras cambiar la marca nativa, regenera recursos Android (PowerShell, desde la raíz). El script de splash regenera el isotipo del icono nativo:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-android-launcher-png.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-android-splash-composite.ps1
```

## Build Android desde consola

Con JDK del Android Studio (`JAVA_HOME` apuntando al JBR) y SDK configurados, **desde la raíz del repositorio**:

```powershell
pnpm install --frozen-lockfile
pnpm run build
pnpm run cap:sync
cd android
.\gradlew.bat assembleDebug
```

**Salida:** `android/app/build/outputs/apk/debug/app-debug.apk`. No commitees artefactos bajo `android/app/build/`.

**Instalación (APK debug):** copia el fichero al dispositivo y ábrelo con permiso de orígenes desconocidos. Con depuración USB activa, ejecuta `adb install` **desde la raíz del repositorio** (no desde `android/`), porque la ruta del APK es relativa a esa raíz:

```powershell
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Atajo previo al Gradle: `pnpm run android:prepare` equivale a `build` + `cap:sync`.

## Comprobación local completa

Un comando por línea (PowerShell o Bash). En PowerShell antiguo no encadenes con `&&`; usa `;` o líneas separadas.

```powershell
pnpm install --frozen-lockfile
pnpm audit
pnpm test
pnpm run check:boundaries
pnpm run build
pnpm run cap:sync
```

### Qué aporta cada paso (batería acordada)

| Comando | Ámbito |
| --- | --- |
| `pnpm test` | Dominio, aplicación, adaptadores de infraestructura (incl. guardrails OCR, PostHog acotado, consentimientos) con Vitest |
| `pnpm run check:boundaries` | dependency-cruiser sobre `src/`; dominio sin imports de presentación, React ni Capacitor |
| `pnpm run build` | Tipos TypeScript y bundle de producción web hacia `dist/` |
| `pnpm audit` | Vulnerabilidades conocidas en dependencias npm del cliente |
| `pnpm run cap:sync` | Copia del build web al proyecto Android antes de Gradle o Android Studio |
| `pnpm run cap:sync:ios` | Copia del build web al proyecto iOS e instalación de pods; macOS con Xcode y CocoaPods; fuera de CI |

Una salida sin error en test, fronteras y build indica que el cliente web cumple la comprobación automatizada previa al empaquetado Android. **GitHub Actions** ([CONTRIBUTING.md](CONTRIBUTING.md#integración-continua-github-actions)) ejecuta `pnpm test`, `check:boundaries`, `pnpm run build` y auditorías npm; **no** ejecuta `cap:sync`, `cap:sync:ios` ni Gradle. Los pasos `cap:sync`, `assembleDebug` o release y el contraste de recordatorios, OCR y modo avión en emulador o dispositivo son **locales** (véase [ARCHITECTURE.md](ARCHITECTURE.md)). No fijes en documentación matrices fechadas ni recuentos históricos de una sesión: la constitución (§10.6) reserva esa evidencia puntual fuera del control de versiones del código.

Flujo delivery-workflow y APM: [CONTRIBUTING.md](CONTRIBUTING.md) (`apm install`, forge, variables en `.env`).

## APM y agentes

Desde la raíz del repositorio:

| Comando | Descripción |
| --- | --- |
| `apm install` | Skills del paquete (incluye delivery-workflow) |
| `apm update` | Actualiza skills según `apm.yml` |

Comprobación de entorno (rama, modo simple, token, Node 24+): skill `check-status`.