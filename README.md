# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación. Público principal: personas de **30–50 años** que gestionan sus propias rutinas de forma autónoma.

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | MVP funcional y acabado visual terminados; cliente ejecutable (navegador y Android) |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

Herramienta de **organización personal e información documental**: no diagnostica ni recomienda tratamientos. Normas y datos personales: [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Alcance en esta entrega

| | |
| --- | --- |
| **Implementado (cliente)** | Catálogo, pautas (incl. tipos crónico, temporal, única, a demanda y cíclico), panel **Hoy**, historial, resumen, PDF local, consentimiento y borrado, vademécum CIMA-AEMPS, recordatorios Android con aplazamiento, lectura de envase en Android (OCR y códigos EAN-13 / Data Matrix con ML Kit on-device), observabilidad opcional del escaneo en PostHog (UE): métricas técnicas y, en builds internos, evaluación visual con doble consentimiento. Comprobación automatizada: [COMMANDS.md](docs/COMMANDS.md). |
| **Validación pendiente** | Decodificación directa **Data Matrix** en Android físico ([#84](https://github.com/Esther-ps/Pauta-plus/issues/84)); **GTIN sin CN** embebido ([#83](https://github.com/Esther-ps/Pauta-plus/issues/83)); matriz emulador Pautaplus (BC-MAN-01); recordatorios en background y modo avión. EAN-13 farmacéutico, NTIN/OCR, CIMA y casos superados en [barcode-scan-matrix.md](docs/validation/barcode-scan-matrix.md). Suplementos: [#80](https://github.com/Esther-ps/Pauta-plus/issues/80). |
| **Publicación pendiente** | **Google Play** (AAB release firmado, ficha, política de privacidad, Data safety). Distinto del APK de instalación directa o de la demo. Detalle: [system-card.md](docs/system-card.md). |
| **Fuera de alcance** | Cliente iOS en esta entrega; backend, nube, auth; diario de síntomas; escritorio. |

> **Aviso:** los datos de medicación se guardan **solo en este dispositivo** (SQLite). **Desinstalar** la aplicación puede **borrar** esa información. El **informe PDF** desde Historial sirve para consulta o archivo personal; **no** restaura la base de datos ni sustituye una copia de seguridad reimportable.

Uso paso a paso, plataformas y pruebas manuales: [docs/USAGE.md](docs/USAGE.md). Arquitectura y stack: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requisitos

| Herramienta | Notas |
| --- | --- |
| **Node.js 24+** | `engines` en `package.json`. |
| **pnpm 12.15.0** | Misma major que `packageManager`. |
| [Git for Windows](https://git-scm.com/download/win) | Bash para scripts del flujo en Windows. |
| [Android Studio](https://developer.android.com/studio) | SDK, licencias y **AVD** Android 13+ para build y notificaciones. |

Opcional (forge y agentes): APM, GitHub CLI y `FORGE_TOKEN` en `.env` — [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## Arranque

Ejecuta los comandos en la **raíz del repositorio**.

### 1. Clonar e instalar

```powershell
git clone https://github.com/Esther-ps/Pauta-plus.git
cd Pauta-plus
pnpm install --frozen-lockfile
```

### 2. Variables de entorno (opcional)

```powershell
copy .env.example .env
```

`FORGE_TOKEN` en `.env` si usas delivery-workflow. No subas `.env`.

`VITE_POSTHOG_KEY` y `VITE_POSTHOG_HOST` van comentadas en `.env.example`. En Android y con consentimiento `scan-telemetry-v2`, permiten **métricas técnicas** del escaneo hacia PostHog EU. El **canal público** (`plus.pauta.app`, build `production`) **no** envía imágenes de evaluación. Las imágenes (`scan_evaluation_image`) solo pueden salir en el **canal interno** de mantenimiento (`build:scan-evaluation`, manifiesto `internal_evaluation`, Gradle alineado; véase [COMMANDS.md](docs/COMMANDS.md)), con ambos consentimientos de escaneo y PostHog configurado. La variable `VITE_SCAN_EVALUATION_IMAGES` **no** habilita el envío por sí sola: sin canal interno el cliente bloquea las imágenes aunque el flag esté en el manifiesto. Sin clave o host no hay telemetría PostHog; el escaneo local sigue igual.

### 3. Navegador

```powershell
pnpm run dev
```

Abre la URL de la terminal (p. ej. `http://localhost:5173`). Notificaciones locales: ejecuta en Android.

### 4. Android

```powershell
pnpm run build
pnpm run cap:sync
pnpm exec cap open android
```

En Android Studio abre solo la carpeta **`android/`**, sincroniza Gradle, inicia un AVD Android 13+ y Run ▶ **app**. Si la UI no se actualiza tras un `git pull`: `pnpm run android:prepare`.

Build desde consola (opcional):

```powershell
cd android
.\gradlew.bat assembleDebug
```

Más comandos (`test`, `audit`, comprobación completa): [docs/COMMANDS.md](docs/COMMANDS.md).

## Android: disponibilidad e instalación

El cliente **completo** (SQLite, recordatorios, escaneo de envase con ML Kit) está pensado para **Android**. El navegador sirve para desarrollo y pruebas funcionales sin reconocimiento de envase.

| Origen | Uso |
| --- | --- |
| [Release v1.0.0-demo](https://github.com/Esther-ps/Pauta-plus/releases/tag/v1.0.0-demo) | APK de **demostración** adjunta; instalación directa; datos ficticios; no es build de Play |
| Build local debug | `pnpm run build`, `cap:sync`, Gradle `assembleDebug` → `app-debug.apk` ([COMMANDS.md](docs/COMMANDS.md#build-android-desde-consola)); no se versiona en git |
| Google Play (pendiente) | **AAB** release firmado; distinto del APK debug o de la demo |

Instala un APK copiando el fichero o con `adb install` (detalle en [COMMANDS.md](docs/COMMANDS.md#build-android-desde-consola)).

## Cuando algo falla

| Síntoma | Qué hacer |
| --- | --- |
| `vite:command-lock` en `pnpm run dev` | Cierra otra instancia de Vite o `pnpm run dev -- --bypass-lock`. |
| `cap sync` sin web nueva | `pnpm run android:prepare` antes de Run en Android Studio. |
| Pantalla en blanco en Android | `android:prepare`; si persiste, desinstala la app en el emulador e instala de nuevo. |
| Pérdida de medicación tras desinstalar | Los datos viven en SQLite del dispositivo; **desinstalar borra la app y sus datos**. Exporta un PDF si necesitas archivo personal; no restaura la base. |
| Gradle / JDK | JBR de Android Studio como `JAVA_HOME`; abre **`android/`**, no la raíz. |
| `node` / `pnpm` no encontrados | Node 24+; `corepack enable` y `corepack prepare pnpm@12.15.0 --activate`. |
| Más síntomas y pruebas de recordatorios | [docs/USAGE.md](docs/USAGE.md) |

## Documentación

| Documento | Contenido |
| --- | --- |
| [docs/USAGE.md](docs/USAGE.md) | Flujos de uso, plataformas y pruebas manuales |
| [docs/COMMANDS.md](docs/COMMANDS.md) | Scripts pnpm, Capacitor, Android y comprobación local |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | SDD, delivery-workflow y simple mode |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Stack aprobado, límites sanitarios, RGPD |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Capas, SQLite, CIMA, ML Kit, telemetría opcional del escaneo, recordatorios |
| [docs/STYLE.md](docs/STYLE.md) | Tema daisyUI `pauta` |
| [docs/ai-act.md](docs/ai-act.md) | Clasificación orientativa AI Act |
| [docs/dpia.md](docs/dpia.md) | Evaluación de impacto en protección de datos (orientativa) |
| [docs/security.md](docs/security.md) | Modelo de amenazas y mitigaciones |
| [docs/system-card.md](docs/system-card.md) | Ficha del sistema, despliegue y límites |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes |
| [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md) | CIMA-AEMPS, ML Kit, PostHog y licencia del código |
| [LICENSE](LICENSE) / [NOTICE](NOTICE) | Apache-2.0 del código propio |

## Desarrollo con agentes

- Normas resumidas: [AGENTS.md](AGENTS.md).
- Orquestador **delivery-workflow** (`apm.yml`): issue → spec/plan/tasks → PR. Detalle en [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).
- Integración **`staging`** → **`main`** (simple mode en `.delivery-workflow.yml`).
- Antes de integrar: [docs/COMMANDS.md](docs/COMMANDS.md) (`pnpm test`, `check:boundaries`, `build`, etc.).