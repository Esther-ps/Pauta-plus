# Constitución

## Objetivo

pauta+ ayuda a personas adultas que toman medicación o suplementos de forma habitual o temporal a **organizar sus rutinas**, **recibir recordatorios**, **registrar tomas** y **consultar un historial**, reduciendo olvidos y confusiones sobre lo ya tomado.

Éxito: el usuario completa en el MVP el ciclo registrar producto → configurar pauta → recibir aviso → registrar toma u omisión → consultar historial, con datos persistidos en el dispositivo.

## Alcance

### Entra en el producto

- Gestión de medicamentos y suplementos (alta, edición, desactivación).
- Pautas con cantidades, horarios, frecuencia y duración introducidos por el usuario.
- Panel diario de tomas (pendientes, completadas).
- Recordatorios y notificaciones locales (con las limitaciones de cada sistema operativo).
- Estados de toma: pendiente, realizada, omitida, no registrada; aplazamiento de avisos independiente del estado.
- Historial básico de tomas y persistencia local.
- Un único rol: usuario autónomo que gestiona su propia información.
- Enfoque mobile first y accesibilidad como objetivos de diseño.

### MVP (primera entrega)

Registro de productos, pautas, panel diario, recordatorios, confirmación u omisión de tomas, aplazamiento, historial básico y persistencia.

La primera build entregable apunta a **Android** (mobile first). **iOS** se contempla en arquitectura pero no es obligatorio en la primera entrega. No hay versión de **escritorio**.

### Segunda fase (fuera del MVP, dentro del proyecto)

Diario de síntomas y observaciones, vademécum documental (fuentes oficiales), estadísticas de cumplimiento y personalización ampliada.

### Queda fuera

- Diagnóstico, recomendación de medicamentos o suplementos, cálculo o modificación de dosis prescritas.
- Interpretación clínica de síntomas, interacciones farmacológicas o instrucciones sobre compensar olvidos.
- Perfiles de profesional sanitario, administrador o cuidador en el MVP.
- Garantía de recepción de todos los recordatorios (depende del dispositivo, permisos y SO).
- Servidor propio de datos de usuario en la fase inicial (modelo local; consultas externas solo donde se documenten, p. ej. vademécum).
- Versión de escritorio de la aplicación.
- Backend con NestJS, PostgreSQL, Docker, Auth0 u otros servicios externos no imprescindibles para el MVP local.

### Público principal

Hombres y mujeres de 30 a 50 años con vida activa y uso habitual del móvil; el acceso no se restringe por edad a otros adultos.

## Principios

- **Mobile first:** la experiencia prioriza el móvil y las capacidades nativas (notificaciones, segundo plano).
- **Organización, no clínica:** la app no sustituye el criterio sanitario; las pautas las introduce el usuario según indicaciones recibidas.
- **Confirmación explícita:** abrir o descartar una notificación no registra una toma; solo una acción explícita del usuario la marca como realizada.
- **Privacidad y minimización:** recoger solo lo necesario; no commitear secretos; datos ficticios en desarrollo y demos.
- **SDD:** especificación y plan en la issue antes de implementar; el alcance de cada tarea acotado y comprobable.
- **Capas y mantenibilidad:** respetar `docs/ARCHITECTURE.md`; dominio sin frameworks ni E/S directa; negocio independiente de Ionic, SQLite y plugins nativos.
- **Stack acordado:** Capacitor, Ionic React, Vite, TypeScript, Zustand, SQLite local, notificaciones con plugin oficial de Capacitor; validar versiones al crear el manifiesto del proyecto.
- **Simplicidad:** arquitectura adecuada al tamaño del proyecto y al plazo (~10 días); sin sobreingeniería.
- **Recordatorios verificados:** prueba de concepto en Android real antes del sistema completo; no garantizar comportamientos no validados (véase restricciones de plataforma en `docs/ARCHITECTURE.md`).
- **Calidad incremental:** pruebas donde el proyecto las defina; revisión antes de integrar en la rama principal.
- **Documentación viva:** la documentación versionada refleja decisiones estables; no citar issues ni pull requests en comentarios del código ni en docs.
- **IA como herramienta de desarrollo:** los agentes respetan esta constitución, la arquitectura y las restricciones sanitarias; no amplían alcance ni tecnologías sin decisión humana.

## Datos personales

- **Rol en el tratamiento:** responsable del tratamiento (proyecto académico / titular del desarrollo hasta que exista entidad publicadora distinta).
- **Interesados:** usuarios adultos que utilizan la aplicación para gestionar su propia medicación o suplementación; en el MVP no se contemplan menores de 14 años como interesados previstos.
- **Categorías especiales:** sí — datos relacionados con salud (medicación, suplementación, y en fases posteriores síntomas u observaciones asociadas).
- **Estado de la DPIA:** pendiente (sin despliegue público masivo en esta fase del bootcamp; reevaluar antes de un lanzamiento a usuarios reales).