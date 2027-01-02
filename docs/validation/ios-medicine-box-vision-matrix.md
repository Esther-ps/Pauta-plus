# Matriz de validación — reconocimiento de envase en iPhone

Contraste manual en un iPhone físico, con datos ficticios. La suite automatizada no cierra estas filas. Una fila queda superada solo con el contraste que describe. El 2027-01-02 constan el Data Matrix NTIN y la consulta CIMA. Siguen pendientes la telemetría, el permiso de cámara, la galería, el acceso limitado, la denegación, el texto OCR, el EAN-13, el CN impreso, el alta, el modo avión y las fotos de evaluación.

El reconocimiento es local, con Vision en el dispositivo: texto de la imagen completa y códigos EAN-13 y Data Matrix. La persona revisa el borrador, busca en CIMA con red y confirma el alta. Esa consulta sale en la revisión, antes del alta. El catálogo no recibe el producto antes de la confirmación. Las fotos de prueba no salen del iPhone.

| ID | Contraste | Dispositivo | Resultado |
| --- | --- | --- | --- |
| IOS-VIS-CAM-01 | Permiso de cámara. Al fotografiar el envase, el sistema pide el permiso de cámara. Concedido, la captura sigue y el texto queda para revisión. | - [ ] | Pendiente |
| IOS-VIS-GAL-01 | Permiso de galería. Al elegir una foto de prueba, el sistema pide el permiso de galería. Concedido, el reconocimiento sigue sobre esa imagen. | - [ ] | Pendiente |
| IOS-VIS-LIM-01 | Acceso limitado a la galería. Con la selección limitada de Fotos, el selector abre solo esas fotos, el reconocimiento usa la copia temporal y el descarte no borra el directorio ni la foto original. | - [ ] | Pendiente |
| IOS-VIS-DENY-01 | Denegación. Si se deniega la cámara o la galería, no hay lectura del envase y el catálogo no recibe un alta de ese intento. | - [ ] | Pendiente |
| IOS-VIS-OCR-01 | Foto con texto. Una foto de envase de prueba muestra en la revisión el texto leído para corregirlo antes de guardar. | - [ ] | Pendiente |
| IOS-VIS-EAN-01 | EAN-13 NTIN. Un código de prueba con prefijo farmacéutico propone el código nacional en el borrador, sujeto a la misma revisión. | - [ ] | Pendiente |
| IOS-VIS-DM-01 | Data Matrix NTIN del fotograma completo, sin recorte. El símbolo se detecta, se decodifica, el GS1 se interpreta y propone el código nacional. El 2027-01-02 la extracción fue correcta tras corregir el dígito de control. | - [x] | Superada |
| IOS-VIS-CN-01 | CN impreso. El código nacional visible en el envase de prueba llega al borrador para revisión. | - [ ] | Pendiente |
| IOS-VIS-CIMA-01 | CIMA en la revisión. Con red, la búsqueda CIMA sale en la revisión del borrador, antes del alta. El 2027-01-02 la consulta y el autocompletado fueron satisfactorios. | - [x] | Superada |
| IOS-VIS-SAVE-01 | Alta. El catálogo no recibe el producto antes de confirmar. | - [ ] | Pendiente |
| IOS-VIS-OFF-01 | Sin red. El reconocimiento local sigue. CIMA queda incompleta y el alta, si se confirma, no depende de la ficha. | - [ ] | Pendiente |
| IOS-VIS-TEL-01 | Estadísticas retiradas. Con `scan-telemetry-v2` retirado no sale ninguna observación del intento. | - [ ] | Pendiente |
| IOS-VIS-TEL-02 | Estadísticas concedidas. Con `scan-telemetry-v2` concedido, la observación no lleva texto leído, código nacional ni nombre de medicamento. | - [ ] | Pendiente |
| IOS-VIS-IMG-01 | Fotos de prueba. Ajustes no ofrece el envío de fotos de evaluación y el iPhone no envía `scan_evaluation_image`. | - [ ] | Pendiente |

El fallo inicial del Data Matrix NTIN dejaba el código nacional vacío. Las capturas traían AI 01, prefijo `0847000` y separador GS, y el diagnóstico marcaba `ntin_check_digit_invalid`. `spanishNationalCodeCheckDigit` sumaba solo los seis dígitos del CN y omitía la ponderación 27 del prefijo `847000`. La corrección incluye esa suma. El 2027-01-02, en iPhone, el mismo tipo de NTIN propuso el código nacional y CIMA consultó y autocompletó el borrador. La telemetría no se contrastó. La regresión física de Android sigue pendiente, igual que un GTIN comercial sin NTIN ni AI 712: esa correspondencia queda en el Nomenclátor, sin conversión heurística.
