# Matriz de validación — recordatorios locales en iPhone

Contraste manual en un iPhone físico. Cada fila de dispositivo nace pendiente. La suite automatizada no cierra estas filas. Los datos de la prueba son ficticios.

El aviso visible lleva el título `Recordatorio de pauta+` y el cuerpo `Abre la aplicación para consultar el detalle.` El texto visible no incluye nombre de producto, dosis, unidad ni estado de la toma. Abrir el aviso no registra la toma.

| ID | Contraste | Dispositivo | Resultado |
| --- | --- | --- | --- |
| IOS-PERM-01 | Permiso. Con consentimiento `privacy-v2` vigente, la app pide el permiso de notificaciones al activar recordatorios. Con el permiso concedido, la reconciliación programa avisos de las pautas activas. | - [ ] | Pendiente |
| IOS-ONCE-01 | Dosis única. Una pauta activa de una sola vez con hora futura deja un aviso para esa ocurrencia. El mismo horario no aparece dos veces. | - [ ] | Pendiente |
| IOS-REP-01 | Pauta repetida. Tras pasar la ocurrencia programada, la reconciliación siguiente programa la ocurrencia posterior y no deja el aviso ya vencido. | - [ ] | Pendiente |
| IOS-DENY-01 | Denegación. Si la persona deniega el permiso, Ajustes muestra el estado denegado, explica la denegación para iPhone y no indica la ruta de Ajustes de Android. No queda ningún aviso de pauta programado. | - [ ] | Pendiente |
| IOS-POST-01 | Aplazamiento. En una toma pendiente, los intervalos 5, 10, 15 y 30 minutos dejan un solo aviso en el instante aplazado. La hora prevista y el estado de la toma no cambian. El aviso de la ocurrencia original no se duplica. | - [ ] | Pendiente |
| IOS-CAN-01 | Cancelación. Retirar `privacy-v2` o borrar los datos locales cancela los avisos de pauta pendientes, también en el centro de notificaciones. | - [ ] | Pendiente |
| IOS-REOPEN-01 | Reapertura. Un aviso vigente sigue programado al cerrar la aplicación y volver a abrirla. | - [ ] | Pendiente |
| IOS-TEXT-01 | Texto del aviso. El título y el cuerpo son los de esta matriz. El dato de navegación es el token opaco. Abrir el aviso abre el día de la toma y no la marca realizada ni omitida. | - [ ] | Pendiente |
| IOS-OFFLINE-01 | Entrega sin red. Un aviso ya aceptado por el sistema llega a su hora con la aplicación cerrada, sin conexión y con el dispositivo bloqueado. | - [ ] | Pendiente |
