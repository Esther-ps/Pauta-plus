# Mapa de capas

Estas rutas son la referencia válida para ubicar archivos. El mapa es **provisional** hasta validar el stack móvil (Electron, Capacitor, React Native con Expo u otra alternativa documentada).

Este fichero recoge decisiones estables y transversales. Los detalles de cada tarea (ficheros, operaciones, pasos) van en el plan de su issue.

## Contexto técnico

- **Objetivo de plataforma:** Android e iOS (mobile first).
- **Persistencia inicial:** almacenamiento local (propuesta SQLite); sin servidor de aplicación en el MVP.
- **Stack en evaluación:** React, TypeScript, Zustand; notificaciones locales y empaquetado móvil por confirmar.
- **Árbol de código:** una sola aplicación cliente bajo `src/` organizada por capas (sin módulos de dominio separados por ahora).

## Mapa de capas

| Rol | Ruta o glob | Notas |
| --- | --- | --- |
| Presentación | `src/presentation/**` | UI, navegación, formularios; sin reglas de negocio |
| Aplicación | `src/application/**` | Casos de uso, orquestación, transacciones |
| Dominio | `src/domain/**` | Entidades, reglas, puertos de dominio |
| Infraestructura | `src/infrastructure/**` | Persistencia, notificaciones, APIs externas |
| Shared | `src/shared/**` | Utilidades sin negocio; sin imports de otras capas |
| Platform | `src/platform/**` | Adaptadores al SO (notificaciones, almacenamiento nativo) |
| Raíz de composición | Por decidir | Punto de ensamblado de dependencias (p. ej. `src/main.ts` o equivalente del framework) |
| Pruebas | Por decidir | Convención del stack elegido (p. ej. junto a código o `tests/`) |

Las carpetas bajo `src/` existen como **placeholder** hasta la primera implementación.

## Módulos

Organización solo por capa (un dominio: medicación y suplementación del usuario).

## Framework

| Ruta impuesta | Rol | Restricción |
| --- | --- | --- |
| Por decidir | Por decidir | Se rellena tras validar Electron / Capacitor / Expo / RN |

## Intensidad y organización

- **Intensidad:** proyecto único: completa (cuando exista dominio no trivial).
- **Organización:** solo por capa bajo `src/`.
- **Nombres de archivo:** convención del stack (TypeScript); casos de uso con verbos de negocio.
- **Unidades por archivo:** un caso de uso por unidad cuando la variante lo permita.

## Estilo de los casos de uso

Por decidir (clases o funciones fábrica); un estilo único en todo el proyecto.

## Vocabulario de operaciones

- **Verbo de lectura:** `find` (por defecto hasta fijar otro en una tarea).

## Errores de dominio

- **Entrega:** por decidir (excepciones o valores de error según lenguaje).
- **Catálogo:** por módulo de dominio bajo `src/domain/`.
- **Fuera del dominio:** traducción en presentación e infraestructura; sin filtrar detalles internos al usuario.

## Verificación de fronteras

- **Herramienta:** por decidir (análisis de dependencias del ecosistema TypeScript/JavaScript).
- **Comando:** por decidir (se documentará con CI).

## Excepciones y decisiones

| Fecha | Regla | Decisión | Motivo |
| --- | --- | --- | --- |
| 2026-12-05 | R-AGT-01 | Mapa provisional sin framework | Stack móvil aún no validado |