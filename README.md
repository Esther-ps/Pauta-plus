# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación. Público principal: personas de **30–50 años** que gestionan sus propias rutinas de forma autónoma.

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | MVP funcional y acabado visual terminados; un solo repositorio con navegador, Android y el proyecto iOS |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

Herramienta de **organización personal e información documental**: no diagnostica ni recomienda tratamientos. Normas y datos personales: [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Alcance en esta entrega

| | |
| --- | --- |
| **Implementado (cliente)** | Catálogo, pautas (incl. tipos crónico, temporal, única, a demanda y cíclico), panel **Hoy**, historial, resumen, PDF local, consentimiento y borrado, vademécum CIMA-AEMPS, recordatorios Android con aplazamiento, lectura de envase en Android (OCR y códigos EAN-13 / Data Matrix con ML Kit on-device) y en iOS (Vision en el dispositivo), observabilidad opcional del escaneo en PostHog (UE): métricas técnicas en Android e iOS y, en el build interno de Android, evaluación visual con doble consentimiento. Comprobación automatizada: [COMMANDS.md](docs/COMMANDS.md). |
| **Validación pendiente** | Decodificación directa **Data Matrix** en Android físico; **GTIN sin CN** embebido; matriz emulador Pautaplus (BC-MAN-01); recordatorios en background y modo avión. EAN-13 farmacéutico, NTIN/OCR, CIMA y casos superados en [barcode-scan-matrix.md](docs/validation/barcode-scan-matrix.md). Suplementos. En iPhone, el 2027-01-02, el Data Matrix NTIN y CIMA constan en [ios-medicine-box-vision-matrix.md](docs/validation/ios-medicine-box-vision-matrix.md); telemetría y el resto de esa matriz siguen pendientes. |
| **Publicación pendiente** | **Google Play** (AAB release firmado, ficha, política de privacidad, Data safety). Distinto del APK de instalación directa o de la demo. Detalle: [system-card.md](docs/system-card.md). |
| **Cliente iOS (esta fase)** | Mismo repositorio (`@capacitor/ios` 9.1.1, identificador `plus.pauta.app`): arranque, SQLite local, flujos compartidos, recordatorios locales de pauta, con aplazamiento, y reconocimiento local del envase con Vision, con datos ficticios. El PDF nativo sigue en Android. Sin publicación en App Store. La validación en iPhone físico del reconocimiento queda pendiente. |
| **Fuera de alcance** | Backend, nube, auth; diario de síntomas; escritorio. |

> **Aviso:** los datos de medicación se guardan **solo en este dispositivo** (SQLite). **Desinstalar** la aplicación puede **borrar** esa información. En iOS la base queda fuera de la copia automática. El **informe PDF** desde Historial sirve para consulta o archivo personal; no hay copia restaurable de SQLite.

Uso paso a paso, plataformas y pruebas manuales: [docs/USAGE.md](docs/USAGE.md). Arquitectura y stack: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requisitos

| Herramienta | Notas |
| --- | --- |
| **Node.js 24+** | `engines` en `package.json`. |
| **pnpm 12.15.0** | Misma major que `packageManager`. |
| [Git for Windows](https://git-scm.com/download/win) | Bash para scripts del flujo en Windows. |
| [Android Studio](https://developer.android.com/studio) | SDK, licencias y **AVD** Android 13+ para build y notificaciones. |
| **macOS, Xcode y CocoaPods** | Preparar, abrir y ejecutar el proyecto iOS. Windows instala, prueba, compila la web y sincroniza Android. |

Opcional (forge y agentes): APM, GitHub CLI y `FORGE_TOKEN` en `.env` — [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## Arranque

Ejecuta los comandos en la **raíz del repositorio**. En **Windows** el arranque es instalar, ejecutar `pnpm test`, compilar la web (`pnpm run build`) y sincronizar Android (`pnpm run cap:sync` sigue siendo `cap sync android`). Abrir y ejecutar iOS es otro paso: **macOS, Xcode y CocoaPods**.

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

`VITE_POSTHOG_KEY` y `VITE_POSTHOG_HOST` van comentadas en `.env.example`. En Android y en iOS, con consentimiento `scan-telemetry-v2`, permiten **métricas técnicas** del escaneo hacia PostHog EU. El **canal público** (`plus.pauta.app`, build `production`) **no** envía imágenes de evaluación. Las imágenes (`scan_evaluation_image`) solo pueden salir en el **canal interno** de mantenimiento (`build:scan-evaluation`, manifiesto `internal_evaluation`, Gradle alineado; véase [COMMANDS.md](docs/COMMANDS.md)), con ambos consentimientos de escaneo y PostHog configurado. La variable `VITE_SCAN_EVALUATION_IMAGES` **no** habilita el envío por sí sola: sin canal interno el cliente bloquea las imágenes aunque el flag esté en el manifiesto. Sin clave o host no hay telemetría PostHog; el escaneo local sigue igual.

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

### 5. iOS (macOS y Xcode)

`@capacitor/ios` 9.1.1. Identificador `plus.pauta.app`. Usa datos ficticios. `pnpm run ios:prepare` compila la web y ejecuta `cap:sync:ios`. El Mac necesita Xcode y CocoaPods: ese sync instala los pods de `ios/`. Después se abre el proyecto en Xcode (`pnpm exec cap open ios`). El cliente iOS programa recordatorios locales de pauta, permite aplazarlos y reconoce el envase en el dispositivo con Vision. El PDF nativo sigue en Android. Abrir el proyecto sigue exigiendo macOS, Xcode y CocoaPods. La validación en iPhone físico del reconocimiento queda pendiente.

Más comandos (`test`, `audit`, comprobación completa): [docs/COMMANDS.md](docs/COMMANDS.md).

## Android: disponibilidad e instalación

El cliente **completo** en Android incluye SQLite, recordatorios con aplazamiento, escaneo de envase con ML Kit y PDF nativo. El proyecto iOS del mismo repositorio programa recordatorios locales de pauta, con aplazamiento, y reconoce el envase con Vision, además del arranque, la SQLite local y los flujos compartidos. El PDF nativo sigue en Android. El navegador sirve para desarrollo y pruebas funcionales sin reconocimiento de envase.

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
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Capas, SQLite, CIMA, ML Kit, Vision en iOS, telemetría opcional del escaneo, recordatorios |
| [docs/STYLE.md](docs/STYLE.md) | Tema daisyUI `pauta` |
| [docs/ai-act.md](docs/ai-act.md) | Clasificación orientativa AI Act |
| [docs/dpia.md](docs/dpia.md) | Evaluación de impacto en protección de datos (orientativa) |
| [docs/security.md](docs/security.md) | Modelo de amenazas y mitigaciones |
| [docs/system-card.md](docs/system-card.md) | Ficha del sistema, despliegue y límites |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes |
| [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md) | CIMA-AEMPS, ML Kit, Vision en iOS, PostHog y licencia del código |
| [LICENSE](LICENSE) / [NOTICE](NOTICE) | Apache-2.0 del código propio |

## Desarrollo con agentes

- Normas resumidas: [AGENTS.md](AGENTS.md).
- Orquestador **delivery-workflow** (`apm.yml`): issue → spec/plan/tasks → PR. Detalle en [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).
- Integración **`staging`** → **`main`** (simple mode en `.delivery-workflow.yml`).
- Antes de integrar: [docs/COMMANDS.md](docs/COMMANDS.md) (`pnpm test`, `check:boundaries`, `build`, etc.).