# Uso de pauta+

Guía de uso de la aplicación: flujos en el cliente, plataformas y pruebas manuales. Arranque del proyecto: [README.md](../README.md). Detalle técnico: [ARCHITECTURE.md](ARCHITECTURE.md). Límites sanitarios y datos personales: [CONSTITUTION.md](CONSTITUTION.md).

## Plataformas

- **Mobile first:** diseño orientado al móvil; cliente empaquetado con Capacitor.
- **Primera entrega:** Android; iOS como evolución.
- Entornos de prueba habituales: navegador y emulador Android. Dispositivo físico e iOS pendientes de medios.
- **Escritorio:** fuera de alcance.

## Estado del MVP (v1.0.0)

| Estado | Funcionalidad |
| --- | --- |
| **Implementado** | Catálogo y pautas; panel diario, historial y resumen; informe PDF del historial (local, vista previa, descarga en navegador, guardar o compartir en Android); consentimiento y borrado local; vademécum CIMA-AEMPS; recordatorios en Android con aplazamiento (5, 10, 15 y 30 min) desde aviso y panel; OCR del envase con Google ML Kit en Android (sin IA en la nube en ese paso). |
| **Pendiente** | Validación exhaustiva en dispositivo físico Android; cliente iOS. |
| **Descartado en esta fase** | Backend propio, nube y auth externa; diario de síntomas; app de escritorio. |

Validación bootcamp (matriz, evidencia automatizada, APK debug): [validation-bootcamp.md](validation-bootcamp.md).

## Privacidad y datos locales

Tras el consentimiento (`privacy-v2`), la app abre el **Panel diario**. Los registros viven en SQLite en el dispositivo. Desde **Ajustes** puedes consultar la finalidad, retirar el consentimiento o borrar todos los datos (productos, pautas, historial, avisos y constancia de consentimiento). Usa datos ficticios en desarrollo.

Si aceptaste una versión anterior del consentimiento, se conservan productos y pautas y se pide renovar antes de activar el seguimiento.

> **Aviso:** pauta+ organiza información personal; no diagnostica ni recomienda tratamientos. Ver [CONSTITUTION.md](CONSTITUTION.md).

## Consultar y registrar tomas

1. En **Panel diario**, consulta las tomas de hoy por hora. Cada tarjeta muestra producto, dosis, unidad y hora prevista. La barra de progreso cuenta realizadas sobre todas las previstas del día (incluidas futuras). Al volver al primer plano se actualizan tomas y resúmenes; si pasó la medianoche mientras veías hoy, muestra el nuevo día. Cambia la fecha o pulsa **Inicio** para productos, pautas y ajustes.
2. **Marcar realizada** o **Marcar omitida**. Al confirmar una realizada, se guarda la hora real junto a la prevista. En **Rectificar registro** puedes cambiar estado, quitar una marca incorrecta o guardar otra fecha y hora reales (no futuras). La hora prevista no cambia.
3. En **Historial**, elige intervalo de fechas, filtra por producto si quieres y pulsa **Filtrar historial**. Pausar, editar o eliminar una pauta conserva tomas ya vencidas o marcadas; las pendientes posteriores al cambio se ajustan a la pauta vigente (igual al cambiar o desactivar el producto).
4. Con el intervalo filtrado, **Exportar informe PDF** (máximo **366 días civiles**): vista previa, generación solo en dispositivo, aviso de datos sanitarios y descarga en navegador o guardar/compartir en Android. No sustituye la portabilidad RGPD ni envía datos a profesionales.
5. En **Resumen visual**, consulta día, semana (lunes–domingo) y mes. El porcentaje usa realizadas, omitidas y las que llegaron a su hora sin registro; las futuras pendientes no entran. El total de pendientes incluye días anteriores sin registrar.

En **Chrome** (SQL.js/IndexedDB, sin APIs nativas) se comprobaron en desarrollo registro, rectificación, rechazo de horas futuras y cambio de día. Persistencia del historial tras cerrar el navegador: pendiente de contrastar en el plan de pruebas.

## Registrar y gestionar una pauta

1. En Inicio, **Medicamentos y suplementos** o **Vademécum CIMA-AEMPS** (búsqueda por nombre, principio activo o código nacional; ficha oficial antes de confirmar). En Android, catálogo y vademécum pueden leer la caja. El vademécum requiere red; el alta manual no depende de CIMA.
2. **Pautas → Añadir pauta**: producto activo, dosis, unidad y horarios (la app no recomienda dosis).
3. Pauta puntual: fecha de la toma. Diaria o por días de semana: fecha de inicio; fin opcional.

Desde **Pautas**: consultar, editar, pausar, reanudar y eliminar. Desactivar un producto deja sus pautas; eliminar el producto elimina sus pautas. Eliminar una pauta conserva el producto.

## Escanear el envase en Android

En catálogo y vademécum, la app Android lee texto de la caja **en el dispositivo** con **Google ML Kit** (`text-recognition` 16.0.1): cámara o galería. Revisas el borrador, puedes buscar en CIMA (con red) y confirmas. Sin red, el registro manual conserva campos revisados. La imagen temporal se descarta al terminar o cancelar. No disponible en navegador ni iOS. La pauta se crea después en **Pautas**.

## Consultar CIMA-AEMPS

1. Inicio → **Vademécum CIMA-AEMPS**.
2. Modo de búsqueda, término y buscar (conexión solo en esta pantalla; catálogo, pautas y SQLite local funcionan sin red).
3. Ficha documental (presentaciones, prescripción, prospecto y ficha técnica). Solo información documental atribuida a CIMA-AEMPS.
4. **Añadir al catálogo personal**: revisar campos, elegir presentación, confirmar (sin duplicados ni pautas automáticas).

La consulta en red envía solo términos o identificadores públicos del medicamento, no pautas ni historial.

## Recordatorios en Android

En **Ajustes → Recordatorios**, **Permitir notificaciones** y, si Android lo ofrece, alarmas exactas para horarios fiables.

La app programa horarios de pautas activas sin conexión. La notificación muestra «Recordatorio de pauta+». Al tocarla con consentimiento activo, abre la toma de la fecha y hora del aviso (o panel con aviso genérico si no puede identificarla).

Editar, pausar o eliminar pautas o productos, o retirar consentimiento o borrar datos, cancela avisos correspondientes. Reanudar una pauta vigente reprograma horarios. Revisión al abrir y al volver al primer plano; tras reinicio, Android puede restaurar avisos cuando el sistema lo permita.

**Posponer** (5, 10, 15 o 30 min) desde la notificación o **Posponer aviso** en el panel: no cambia la hora prevista de la pauta ni el estado de la toma. Un nuevo aplazamiento sustituye al anterior. Se cancela al marcar realizada/omitida o si la pauta, producto o consentimiento dejan de ser válidos. Sin red. En navegador no hay avisos nativos.

## Probar recordatorios en el emulador

1. Consentimiento en la app y permiso en **Ajustes → Recordatorios**; alarmas exactas si las ofrece Android.
2. Sin Wi‑Fi ni datos en el emulador: producto ficticio y pauta puntual para hoy, unos minutos después.
3. App en segundo plano y pantalla bloqueada; a la hora prevista, un aviso genérico; al tocarlo, comprueba nombre, dosis y unidad.
4. Repite editando hora, pausando antes de un horario futuro y reanudando tras reiniciar el emulador.

**Notificación de prueba:** en Inicio, «Programar notificación de prueba» (aviso técnico unos segundos después) y «Cancelar notificación de prueba».

## Stack (resumen)

Capacitor, React, TypeScript, Vite, Tailwind + daisyUI (tema `pauta`), Zustand, SQLite nativo / SQL.js, notificaciones y cámara en Android, ML Kit OCR local, API CIMA-AEMPS, Vitest y dependency-cruiser. Versiones y capas: [ARCHITECTURE.md](ARCHITECTURE.md) y [STYLE.md](STYLE.md).