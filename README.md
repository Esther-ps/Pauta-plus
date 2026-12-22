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
| **Implementado (cliente)** | Catálogo, pautas (incl. tipos crónico, temporal, única, a demanda y cíclico), panel **Hoy**, historial, resumen, PDF local, consentimiento y borrado, vademécum CIMA-AEMPS, recordatorios Android con aplazamiento, OCR de envase (ML Kit) en Android, observabilidad opcional del escaneo en PostHog (UE): métricas técnicas y, en builds internos, evaluación visual con doble consentimiento. Comprobación automatizada: [COMMANDS.md](docs/COMMANDS.md). |
| **Validación pendiente** | Contraste sistemático en **dispositivo Android físico** (recordatorios en background, modo avión, OCR). Matriz de validación nativa OCR/CIMA en curso en el forge (sin cerrar en esta versión). |
| **Publicación pendiente** | Requisitos de **Google Play** (APK/AAB firmado en release, ficha de tienda, política de privacidad enlazada, formulario Data safety, pruebas en dispositivos objetivo). Detalle operativo: [system-card.md](docs/system-card.md). |
| **Fuera de alcance** | Cliente iOS en esta entrega; backend, nube, auth; diario de síntomas; escritorio. |

> **Aviso:** los datos de medicación se guardan **solo en este dispositivo**. **Desinstalar** la aplicación puede **borrar** esa información. Haz copias de seguridad personales si las necesitas (p. ej. informe PDF desde Historial).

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

`VITE_POSTHOG_KEY` y `VITE_POSTHOG_HOST` van comentadas en `.env.example`. Sirven para la observabilidad del escaneo en Android (métricas técnicas; consentimiento aparte; host EU, por ejemplo `https://eu.i.posthog.com`). `VITE_SCAN_EVALUATION_IMAGES` habilita en el build el envío opcional de fotografías de prueba del intento (`scan_evaluation_image`), con un tercer consentimiento y con las métricas ya activas. Si faltan clave o host, no hay envío a PostHog y el escaneo sigue igual.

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

## Android: disponibilidad e instalación con APK

El cliente **completo** (SQLite, recordatorios, OCR con ML Kit) está pensado para **Android**. El navegador sirve para desarrollo y pruebas funcionales sin reconocimiento de envase.

Para obtener un **APK debug** en tu máquina, sigue el flujo documentado en [docs/COMMANDS.md](docs/COMMANDS.md#build-android-desde-consola): `pnpm run build`, `pnpm run cap:sync`, Gradle `assembleDebug` y salida en `android/app/build/outputs/apk/debug/app-debug.apk`. El binario **no** se versiona en git.

Instala el APK en un dispositivo o emulador copiando el fichero o con `adb install` (detalle en [docs/COMMANDS.md](docs/COMMANDS.md#build-android-desde-consola) y uso en [docs/USAGE.md](docs/USAGE.md#plataformas)). No hay enlace de descarga publicado en este repositorio.

## Cuando algo falla

| Síntoma | Qué hacer |
| --- | --- |
| `vite:command-lock` en `pnpm run dev` | Cierra otra instancia de Vite o `pnpm run dev -- --bypass-lock`. |
| `cap sync` sin web nueva | `pnpm run android:prepare` antes de Run en Android Studio. |
| Pantalla en blanco en Android | `android:prepare`; si persiste, desinstala la app en el emulador e instala de nuevo. |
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