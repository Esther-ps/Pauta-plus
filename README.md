# pauta+

**Tu medicación y suplementación, bajo control.**

Aplicación **mobile first** para organizar, registrar y hacer seguimiento de tomas de medicación y suplementación personal. Proyecto final del bootcamp de AI Engineering (HealthTech).

| | |
| --- | --- |
| **Versión** | 1.0.0 |
| **Estado** | Definición inicial del proyecto |
| **Repositorio** | [pauta-plus](https://github.com/Esther-ps/Pauta-plus) |

pauta+ centraliza medicamentos y suplementos, programa recordatorios y deja un historial de cumplimiento. Es una herramienta de **organización personal e información documental**: no diagnostica, no recomienda tratamientos ni interpreta datos de forma clínica.

## Visión

Convertir pauta+ en una herramienta cotidiana, sencilla y fiable para rutinas de medicación y suplementación, con autonomía del usuario y privacidad de la información.

## Alcance del MVP

El MVP cubre el ciclo básico: registrar productos, configurar pautas y horarios, panel diario de tomas, recordatorios y notificaciones, confirmar u omitir tomas, aplazar avisos, historial básico y persistencia local.

Quedan para una segunda fase: diario de síntomas, vademécum, estadísticas de cumplimiento y personalización ampliada. El detalle funcional y los límites del producto están en [docs/CONSTITUTION.md](docs/CONSTITUTION.md).

## Stack propuesto (pendiente de validación)

| Tecnología | Uso | Estado |
| --- | --- | --- |
| React | Interfaz | Propuesta |
| TypeScript | Lenguaje principal | Propuesta |
| Node.js | Herramientas de desarrollo | Propuesta |
| SQLite | Persistencia local | Propuesta |
| Zustand | Estado de la aplicación | Propuesta |
| Notificaciones locales | Recordatorios en dispositivo | Por validar |
| CIMA-AEMPS | Información documental de medicamentos (España) | Propuesta |

La distribución en **Android e iOS** es el objetivo de producto. La solución concreta (Electron, Capacitor, React Native con Expo u otra) se documentará en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) cuando se valide.

## Documentación

| Documento | Contenido |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Flujo de trabajo, delivery-workflow, simple mode |
| [docs/CONSTITUTION.md](docs/CONSTITUTION.md) | Objetivo, alcance, principios y datos personales |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Capas, módulos y decisiones técnicas |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Empezar (desarrollo)

1. Clona el repositorio e instala dependencias del flujo de agentes: `apm install` (requiere [APM](https://github.com/microsoft/apm) y Node 24+).
2. Copia `.env.example` a `.env` y configura `FORGE_TOKEN` para GitHub (véase [CONTRIBUTING.md](CONTRIBUTING.md)).
3. El código de la aplicación se irá añadiendo en `src/` según el mapa de capas; aún no hay proyecto npm configurado.

Para colaborar en tareas, sigue [CONTRIBUTING.md](CONTRIBUTING.md).