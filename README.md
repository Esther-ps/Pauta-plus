# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación personal. Proyecto final del bootcamp de AI Engineering (HealthTech).

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | Cliente inicial ejecutable (navegador y Android) |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

pauta+ reúne los medicamentos, suplementos y pautas que registra cada persona. Está pensada principalmente para personas de entre **30 y 50 años** que gestionan de forma autónoma sus rutinas. Un único rol funcional: **usuario particular autónomo**.

Es una herramienta de **organización personal e información documental**: no diagnostica, no recomienda tratamientos ni interpreta datos de forma clínica. Los límites sanitarios y las obligaciones del proyecto están en [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Visión

Convertir pauta+ en una herramienta cotidiana, sencilla y fiable para rutinas de medicación y suplementación, con autonomía del usuario y privacidad de la información.

## Plataformas

- **Mobile first:** diseño orientado al móvil; cliente empaquetado con Capacitor (detalle en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)).
- **Primera entrega:** cliente orientado a **Android**; **iOS** contemplado como evolución.
- Los entornos previstos para las pruebas son el navegador y el emulador Android. La validación en un dispositivo físico Android y en iOS queda pendiente de medios.
- **Escritorio:** no forma parte del alcance del producto.

## Alcance del MVP

El cliente incluye el catálogo de medicamentos y suplementos, las pautas, los recordatorios locales en Android, el seguimiento de tomas, la **exportación local en PDF** del historial en un intervalo elegido, la consulta documental **CIMA-AEMPS** en el vademécum y, en Android, la lectura del envase para proponer el alta. Tras dar el consentimiento (`privacy-v2`), la aplicación abre el **Panel diario**.

### Estado en esta entrega (revisión intermedia)

| Estado | Funcionalidad |
| --- | --- |
| **Implementado** | Catálogo y pautas; panel diario, historial y resumen; **informe PDF** del historial (generación local, vista previa, descarga en navegador y guardar o compartir en Android); consentimiento y borrado local; vademécum **CIMA-AEMPS**; recordatorios de pauta en Android, con **aplazamiento por toma** (5, 10, 15 y 30 minutos) desde el aviso y el panel; reconocimiento de texto del envase con **Google ML Kit** en Android (sin servicio de IA en la nube para ese paso). |
| **Pendiente** | Validación manual exhaustiva en dispositivo físico Android (recordatorios, OCR, modo avión); cliente **iOS**. |
| **Descartado en esta fase** | Backend propio, sincronización en la nube y autenticación externa; diario de síntomas y registro de efectos secundarios; app de escritorio. |

Detalle técnico de CIMA, ML Kit, SQLite y avisos: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Privacidad y límites sanitarios: [docs/CONSTITUTION.md](docs/CONSTITUTION.md). Validación bootcamp (matriz de pruebas, evidencia automatizada, APK debug): [docs/validation-bootcamp.md](docs/validation-bootcamp.md).

### Consultar y registrar tomas

1. En **Panel diario**, consulta las tomas de hoy por orden de hora. Cada tarjeta muestra producto, dosis, unidad y hora prevista. La barra de progreso cuenta las realizadas sobre todas las previstas del día, incluidas las futuras. Al volver al primer plano, el panel actualiza las tomas y los resúmenes. Si estabas viendo hoy y ha pasado la medianoche, muestra el nuevo día. Puedes cambiar la fecha o pulsar **Inicio** para ir a productos, pautas y ajustes.
2. Pulsa **Marcar realizada** o **Marcar omitida**. Al confirmar una realizada, se guarda la hora de confirmación como hora real junto a la hora prevista; el panel y el historial muestran ambas. En **Rectificar registro** puedes cambiar el estado, quitar una marca incorrecta o guardar otra fecha y hora reales, siempre que no sean futuras. La hora prevista permanece intacta.
3. En **Historial**, elige las fechas inicial y final, selecciona un producto si quieres acotar la búsqueda y pulsa **Filtrar historial**. Si pausas, editas o eliminas una pauta, el historial conserva las tomas que ya vencieron y las que ya marcaste. Las pendientes posteriores al momento del cambio se ajustan a la pauta vigente. Esta regla también se aplica al cambiar o desactivar el producto.
4. En el mismo **Historial**, con el intervalo ya filtrado, puedes abrir **Exportar informe PDF**: el intervalo del informe no puede superar **366 días civiles**. La app muestra una vista previa alineada con el PDF, genera el informe **solo en el dispositivo** (sin red) y, tras un aviso de que el archivo contiene información sanitaria, permite **descargarlo** en el navegador o **guardarlo y compartirlo** en Android. No sustituye el derecho de portabilidad del RGPD ni envía datos a profesionales sanitarios.
5. En **Resumen visual**, consulta el día elegido, su semana de lunes a domingo y el mes natural. El porcentaje divide las realizadas entre las realizadas, las omitidas y las que han llegado a su hora sin registro. Las futuras pendientes quedan fuera del cálculo. El total de pendientes incluye las de días anteriores sin registrar. El desglose indica cuántas son. Solo una omisión marcada por la persona figura como omitida.

En desarrollo en **Chrome** (SQL.js/IndexedDB, sin APIs nativas) se comprobaron en sesiones manuales el registro, la rectificación, el rechazo de horas futuras, el cambio de día y la apertura de una toma de ayer desde el panel de hoy. La persistencia del historial tras cerrar y volver a abrir el navegador sigue pendiente de contrastar de forma explícita en el plan de pruebas.

### Registrar y gestionar una pauta

1. En Inicio, abre **Medicamentos y suplementos** y registra el producto si aún no está en el catálogo. También puedes abrir **Vademécum CIMA-AEMPS**, buscar por nombre comercial, principio activo o código nacional y, tras revisar la ficha oficial, confirmar el alta en el catálogo. En Android, el catálogo y el vademécum pueden leer la caja (apartado siguiente). El vademécum necesita internet; el registro manual sigue disponible y no depende de CIMA.
2. Vuelve a Inicio y abre **Pautas → Añadir pauta**. Selecciona un producto activo e introduce la dosis, la unidad y uno o varios horarios. La aplicación registra los valores que escribes sin recomendar dosis ni tratamientos.
3. Para una pauta puntual, elige la fecha de la toma. Para una pauta diaria o de días concretos de la semana, indica la fecha de inicio. Puedes dejarla sin fecha de fin o indicar el último día, incluido.

Desde **Pautas** puedes consultar, editar, pausar, reanudar y eliminar las pautas guardadas. Si desactivas un producto, sus pautas siguen disponibles. Si eliminas el producto, también se eliminan sus pautas. Eliminar una pauta conserva el producto.

En **Chrome**, en comprobaciones manuales de desarrollo, un doble clic en Guardar no duplicó la pauta activa; el guardado con teclado, la pausa y la reanudación se probaron en la misma sesión y los datos persistieron al recargar la página.

### Escanear el envase en Android

En **Medicamentos y suplementos** y en **Vademécum CIMA-AEMPS**, la app **Android** lee el texto de la caja **en el dispositivo** con **Google ML Kit** (`text-recognition` 16.0.1, modelo en el APK): foto con cámara o imagen de galería. No hay llamada a un servicio de reconocimiento en la nube en este flujo. Revisas el borrador, puedes buscar coincidencias en CIMA (con red) y confirmas el alta. Sin red, si no hay ficha o no eliges una ficha de CIMA, el registro manual conserva los campos que hayas revisado. La imagen temporal se descarta al repetir, cancelar, terminar el reconocimiento o cerrar el flujo. En el **navegador** y en **iOS** el reconocimiento no está disponible. El alta deja el producto en el catálogo; la pauta se crea después en **Pautas**.

### Consultar CIMA-AEMPS en el vademécum

1. En Inicio, abre **Vademécum CIMA-AEMPS**.
2. Elige el modo de búsqueda, escribe el término y pulsa buscar. Mientras usas el vademécum hace falta conexión; el catálogo, las pautas, el panel diario y SQLite local siguen funcionando sin red.
3. Abre un resultado para ver la ficha documental (presentaciones comercializadas, condiciones de prescripción, imagen si existe, enlaces a prospecto y ficha técnica). La información es solo documental y se atribuye a CIMA-AEMPS; la app no diagnostica ni recomienda tratamientos.
4. Pulsa **Añadir al catálogo personal**, revisa los campos precargados, elige la presentación si hay varias y confirma. El alta no crea pautas. Si ese medicamento ya está vinculado en el catálogo, la app rechaza el duplicado.

La consulta en red solo envía términos de búsqueda o identificadores públicos del medicamento; no incluye pautas, historial ni otros datos personales del dispositivo. CIMA-AEMPS es la fuente pública oficial y no actúa como encargado del tratamiento en este flujo.

### Recibir un recordatorio en Android

En **Ajustes → Recordatorios**, pulsa **Permitir notificaciones**. Si Android las tiene bloqueadas, actívalas en los ajustes del sistema para pauta+. El permiso para mostrar avisos y el acceso a alarmas exactas son independientes. Sin acceso a alarmas exactas, Android puede entregar el aviso después de la hora elegida.

pauta+ programa en el dispositivo los horarios de cada pauta activa, según su frecuencia y sus fechas, incluso sin conexión. La notificación muestra «Recordatorio de pauta+», también en la pantalla de bloqueo. Al tocarla con el consentimiento activo, el panel abre la toma correspondiente a la fecha y hora del aviso. Si la aplicación ya no puede identificarla, muestra el panel con un aviso genérico. Abrir la notificación deja el registro en tus manos.

Al editar la pauta se actualizan sus avisos. Pausarla o eliminarla, desactivar o eliminar su producto, retirar el consentimiento o borrar los datos locales cancela los recordatorios correspondientes. Al reanudar una pauta vigente de un producto activo se vuelven a programar sus próximos horarios. pauta+ revisa los avisos al abrirse y al volver al primer plano. Tras reiniciar el dispositivo, Android puede restaurarlos cuando el sistema permita ejecutar la aplicación.

En **Android**, puedes **posponer** el aviso de una toma pendiente **sin cambiar la hora prevista de la pauta** ni el estado de la toma. Elige **5, 10, 15 o 30 minutos** desde las acciones de la notificación o, en el **Panel diario**, con **Posponer aviso**. La tarjeta indica hasta qué hora queda aplazado el aviso; un nuevo aplazamiento sustituye el anterior. Al marcar la toma como realizada u omitida, o si la pauta, el producto o el consentimiento dejan de ser válidos, se cancela el aviso aplazado. El aplazamiento se guarda en el dispositivo, funciona sin conexión y se reconcilia al abrir la app o tras reiniciar el dispositivo. En el navegador de desarrollo no hay avisos nativos ni aplazamiento.

## Stack tecnológico

Stack acordado para el bootcamp (~10 días): **Capacitor** en lugar del planteamiento inicial con Electron; **Tailwind CSS** y **daisyUI** para la UI (sustituyen Ionic React), reutilizando el diseño visto en el curso.

| Tecnología | Uso |
| --- | --- |
| **pnpm** | Gestor del cliente (`packageManager`, `pnpm-lock.yaml`) |
| Capacitor | Runtime móvil y APIs nativas (`android/`) |
| React + TypeScript | Interfaz y capas bajo `src/` |
| Vite | Servidor de desarrollo y build web (`dist/`) |
| Tailwind CSS + daisyUI | Estilos; tema **`pauta`** ([docs/STYLE.md](docs/STYLE.md)) |
| Zustand | Estado de UI (p. ej. pantalla de prueba de notificaciones) |
| `@capacitor-community/sqlite` y SQL.js | SQLite nativo en Android. En el navegador, SQL.js guarda la base en IndexedDB. |
| @capacitor/local-notifications | Presentación de avisos locales en Android. El calendario de las pautas usa alarmas nativas. |
| @capacitor/camera | Foto del envase en Android. En el navegador no hay reconocimiento. |
| Google ML Kit Text Recognition 16.0.1 | OCR local del envase en Android; modelo latino en el APK; no sustituye CIMA ni recomienda tratamientos |
| CIMA-AEMPS (API REST oficial) | Vademécum: búsqueda y ficha documental; requiere red en esa pantalla |
| Vitest + dependency-cruiser | Pruebas y fronteras entre capas |
| Android Studio | Emulador y build nativo |
| Git / GitHub | Forge e integración (`staging` → `main`) |

La finalidad vigente incluye el registro de tomas, su hora real y las estadísticas. Si habías aceptado la versión anterior, la aplicación conserva tus productos y pautas y te pide renovar el consentimiento antes de activar el seguimiento. También puedes abrir **Ajustes** desde la pantalla de renovación para retirar el consentimiento o borrar los datos. Los registros se guardan en SQLite en el dispositivo. Desde **Ajustes** puedes consultar la finalidad, retirar el consentimiento o confirmar el borrado global. Este último elimina productos, pautas, historial de tomas, versiones usadas para reconstruir horarios, referencias de avisos y constancia de consentimiento. Usa datos ficticios en desarrollo y pruebas.

Versiones exactas en `pnpm-lock.yaml`. Al añadir dependencias del stack, validar compatibilidad (Capacitor, Vite, Tailwind, daisyUI, plugins nativos).

Quedan **fuera** del alcance inicial: NestJS, PostgreSQL, Docker, Auth0, backend propio e Ionic.

## Comandos

Gestor oficial: **pnpm** (no uses `npm install`, `npm ci` ni `npx cap` en el cliente). Versión fijada en el campo `packageManager` de `package.json` (`pnpm@12.15.0`). Instalaciones reproducibles con `pnpm-lock.yaml` y `.npmrc` (`package-manager-strict=true`).

Ejecuta todos los comandos de esta sección en la **raíz del repositorio** (la carpeta que contiene `package.json`), no dentro de `android/` ni `src/`.

### Scripts de `package.json`

| Comando | Descripción |
| --- | --- |
| `pnpm install --frozen-lockfile` | Instala dependencias (CI y clon limpio) |
| `pnpm install` | Instala dependencias en desarrollo |
| `pnpm run dev` | Servidor Vite en el navegador |
| `pnpm run build` | `tsc -b` + bundle de producción en `dist/` |
| `pnpm test` | Vitest (unitarios y de capas en `src/`) |
| `pnpm run check:boundaries` | dependency-cruiser (reglas en `.dependency-cruiser.cjs`) |
| `pnpm audit` | Auditoría de vulnerabilidades conocidas |
| `pnpm run cap:sync` | Copia `dist/` a `android/` y actualiza plugins Capacitor |

**Build TypeScript:** `pnpm run build` usa referencias de proyecto (`tsconfig.app.json`, `tsconfig.node.json`, `tsconfig.vitest.json`). Solo comprobación de tipos, sin bundle: `pnpm exec tsc -b`. Los tests que importan `node:fs` requieren `@types/node` (ya declarado en `devDependencies`).

**Plugins nativos (SQLite y otros):** `pnpm add <paquete>` y después `pnpm run build` + `pnpm run cap:sync`. Override de seguridad `tar@8.0.2` en `pnpm-workspace.yaml` (dependencia del CLI de Capacitor).

### Capacitor (CLI vía pnpm)

No hay script `pnpm open android`. Usa el ejecutable del proyecto:

| Comando | Descripción |
| --- | --- |
| `pnpm exec cap open android` | Abre la carpeta `android/` en Android Studio |
| `pnpm exec cap run android` | `sync` + build + despliegue en emulador o dispositivo (requiere SDK y AVD) |

`pnpm run cap:sync` equivale a `pnpm exec cap sync android` y **requiere** un `pnpm run build` previo con `dist/` actualizado.

### Comprobación local completa

Un comando por línea (válido en PowerShell y en Bash). En PowerShell antiguo no encadenes con `&&`; usa `;` o líneas separadas.

```powershell
pnpm install --frozen-lockfile
pnpm audit
pnpm test
pnpm run check:boundaries
pnpm run build
pnpm run cap:sync
```

Flujo delivery-workflow y APM: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) (`apm install`, forge, variables en `.env`).

## Requisitos

| Herramienta | Notas |
| --- | --- |
| **Node.js 24+** | Runtime de desarrollo; `engines` en `package.json`. |
| **pnpm** | Misma major que `packageManager` (`pnpm@12.15.0`). |
| [Git for Windows](https://git-scm.com/download/win) | Bash para scripts del flujo en Windows. |
| [Android Studio](https://developer.android.com/studio) | SDK, licencias y **AVD** Android 13+ para build y notificaciones nativas. |

Opcional para agentes y forge: [APM](https://github.com/microsoft/apm), [GitHub CLI](https://cli.github.com) y variables en `.env` — detalle en [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).

## Arranque

### 1. Clonar e instalar dependencias

```powershell
git clone https://github.com/Esther-ps/Pauta-plus.git
cd Pauta-plus
pnpm install --frozen-lockfile
```

### 2. Variables de entorno (opcional)

```powershell
copy .env.example .env
```

Define `FORGE_TOKEN` en `.env` si usas delivery-workflow con el forge. No subas `.env` al repositorio.

### 3. Navegador

```powershell
pnpm run dev
```

Abre la URL de la terminal (p. ej. `http://localhost:5173`). En el navegador puedes gestionar productos, pautas y tomas. Para recibir notificaciones locales, ejecuta la aplicación en Android.

### 4. Android (build nativo)

Tras un build web exitoso:

```powershell
pnpm run build
pnpm run cap:sync
pnpm exec cap open android
```

En Android Studio, ejecuta la app en el emulador (pasos detallados abajo). También puedes compilar desde consola con JDK y SDK configurados:

```powershell
cd android
.\gradlew.bat assembleDebug
```

### 5. Android Studio (emulador)

1. Abre la carpeta **`android/`** con Android Studio (no el repositorio entero).
2. Espera a que Gradle sincronice. Si falta el SDK, Android Studio lo descargará; **`android/local.properties`** apunta a tu SDK y **no se versiona** (se genera en tu máquina).
3. Crea o inicia un emulador (Device Manager) con Android 13+ recomendado para probar permisos de notificación.
4. Run ▶ sobre la configuración **app**.

#### Comprobar un recordatorio de pauta

La versión Android con seguimiento de tomas compiló con `.\gradlew.bat assembleDebug --offline --no-daemon` desde `android/`. La apertura de la toma desde una notificación en el emulador queda pendiente de comprobación.

1. Concede el consentimiento en la aplicación y el permiso en **Ajustes → Recordatorios**. Si Android ofrece el acceso a alarmas exactas, actívalo para hacer la prueba a una hora concreta.
2. Desactiva el Wi-Fi y los datos móviles del emulador. Registra un producto ficticio y crea una pauta puntual para hoy, unos minutos después de la hora local del emulador.
3. Envía la aplicación al fondo y bloquea la pantalla. A la hora prevista, comprueba que aparece un solo aviso genérico. Tócalo, desbloquea el dispositivo y comprueba el nombre, la dosis y la unidad en la aplicación.
4. Repite con otro horario, edita la hora y comprueba que solo llegue el aviso actualizado. Pausa la pauta antes de un horario futuro y comprueba que ese aviso se cancela. Para comprobar la recuperación, reanuda una pauta con un horario futuro, reinicia el emulador y desbloquéalo antes de esa hora.

**Notificación de prueba (auxiliar):** en Inicio, «Programar notificación de prueba» programa un aviso técnico con título `pauta+` unos segundos después; sirve para comprobar permisos aparte de los recordatorios de pauta. «Cancelar notificación de prueba» retira la programación si aún no se ha disparado.

## Cuando algo falla

| Síntoma | Qué hacer |
| --- | --- |
| `vite:command-lock` al ejecutar `pnpm run dev` | Cierra la otra instancia de Vite (p. ej. terminal con `dev` en marcha) o arranca con `pnpm run dev -- --bypass-lock`. |
| `cap sync` sin assets nuevos | Ejecuta `pnpm run android:prepare` (o `pnpm run build` y luego `pnpm run cap:sync`) antes de Run en Android Studio. Los assets web **no** están en git. |
| Android en blanco o «Cargando…» eterno | Tras cada `git pull` con cambios de UI: `pnpm run android:prepare` y vuelve a ejecutar la app. Si persiste, desinstala `pauta+` en el emulador e instala de nuevo. |
| Gradle / JDK en Android Studio | Usa el JBR del propio Android Studio como `JAVA_HOME` si `assembleDebug` falla en terminal. Abre la carpeta **`android/`**, no la raíz del repo. |
| `Unknown command` / `pnpm open` | Usa solo los comandos de las tablas; Capacitor va con `pnpm exec cap …`. |
| `node` / `pnpm` no encontrados | Instala Node 24+ y activa pnpm con `corepack enable` y `corepack prepare pnpm@12.15.0 --activate`. |
| Gradle / SDK en Android Studio | Acepta licencias del SDK; `android/local.properties` se genera en tu máquina y no se versiona. |
| Emulador lento o sin arrancar | Crea un AVD Android 13+; habilita HAXM/WHPX si el asistente lo pide. |
| Dispositivo físico / iOS | Pendiente de medios; no garantizado en esta fase del proyecto. |

## Documentación

| Documento | Contenido |
| --- | --- |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | SDD, delivery-workflow, simple mode y entorno local |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Normas del proyecto, stack aprobado, límites sanitarios y datos personales |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Mapa de capas, recordatorios técnicos y decisiones de implementación |
| [docs/STYLE.md](docs/STYLE.md) | Tema daisyUI `pauta`, paleta e identidad visual |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |
| [LICENSE](LICENSE) | Apache License 2.0 |
| [NOTICE](NOTICE) | Copyright del proyecto |

## Desarrollo con agentes

- Normas y comandos resumidos: [AGENTS.md](AGENTS.md).
- Orquestador **delivery-workflow** (paquete en `apm.yml`): issue → spec/plan/tasks → implementación → PR; flujo detallado en [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md).
- Rama de integración **`staging`** → **`main`** (simple mode en `.delivery-workflow.yml`).
- Comprobación local antes de integrar: tabla [Comandos](#comandos) (`pnpm test`, `pnpm run check:boundaries`, `pnpm run build`, etc.).
