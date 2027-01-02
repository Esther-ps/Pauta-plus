# Matriz de validación — reconocimiento de envase en iPhone

Contraste manual en un iPhone físico, con datos ficticios. La suite automatizada no cierra estas filas. Una fila queda superada solo con el contraste que describe. Ninguna fila consta superada.

El reconocimiento es local, con Vision en el dispositivo: texto de la imagen completa y códigos EAN-13 y Data Matrix. La persona revisa el borrador, busca en CIMA con red y confirma el alta. Esa consulta sale en la revisión, antes del alta. El catálogo no recibe el producto antes de la confirmación. Las fotos de prueba no salen del iPhone.

| ID | Contraste | Dispositivo | Resultado |
| --- | --- | --- | --- |
| IOS-VIS-CAM-01 | Permiso de cámara. Al fotografiar el envase, el sistema pide el permiso de cámara. Concedido, la captura sigue y el texto queda para revisión. | - [ ] | Pendiente |
| IOS-VIS-GAL-01 | Permiso de galería. Al elegir una foto de prueba, el sistema pide el permiso de galería. Concedido, el reconocimiento sigue sobre esa imagen. | - [ ] | Pendiente |
| IOS-VIS-LIM-01 | Acceso limitado a la galería. Con la selección limitada de Fotos, el selector abre solo esas fotos, el reconocimiento usa la copia temporal y el descarte no borra el directorio ni la foto original. | - [ ] | Pendiente |
| IOS-VIS-DENY-01 | Denegación. Si se deniega la cámara o la galería, no hay lectura del envase y el catálogo no recibe un alta de ese intento. | - [ ] | Pendiente |
| IOS-VIS-OCR-01 | Foto con texto. Una foto de envase de prueba muestra en la revisión el texto leído para corregirlo antes de guardar. | - [ ] | Pendiente |
| IOS-VIS-EAN-01 | EAN-13 NTIN. Un código de prueba con prefijo farmacéutico propone el código nacional en el borrador, sujeto a la misma revisión. | - [ ] | Pendiente |
| IOS-VIS-DM-01 | Data Matrix del fotograma completo, sin recorte. Tres capturas en iPhone detectan el símbolo, lo decodifican e interpretan el GS1. El código nacional no sale del Data Matrix. | - [ ] | Detección y decodificación contrastadas; extracción de CN pendiente |
| IOS-VIS-CN-01 | CN impreso. El código nacional visible en el envase de prueba llega al borrador para revisión. | - [ ] | Pendiente |
| IOS-VIS-CIMA-01 | CIMA en la revisión. Con red, la búsqueda CIMA sale en la revisión del borrador, antes del alta. | - [ ] | Pendiente |
| IOS-VIS-SAVE-01 | Alta. El catálogo no recibe el producto antes de confirmar. | - [ ] | Pendiente |
| IOS-VIS-OFF-01 | Sin red. El reconocimiento local sigue. CIMA queda incompleta y el alta, si se confirma, no depende de la ficha. | - [ ] | Pendiente |
| IOS-VIS-TEL-01 | Estadísticas retiradas. Con `scan-telemetry-v2` retirado no sale ninguna observación del intento. | - [ ] | Pendiente |
| IOS-VIS-TEL-02 | Estadísticas concedidas. Con `scan-telemetry-v2` concedido, la observación no lleva texto leído, código nacional ni nombre de medicamento. | - [ ] | Pendiente |
| IOS-VIS-IMG-01 | Fotos de prueba. Ajustes no ofrece el envío de fotos de evaluación y el iPhone no envía `scan_evaluation_image`. | - [ ] | Pendiente |

Tres capturas en iPhone contrastan la detección, la decodificación y la interpretación GS1 de IOS-VIS-DM-01. La extracción del código nacional desde el Data Matrix sigue pendiente. El patrón encaja con un GTIN que no cumple la regla NTIN `0847000` ni el AI `712`: la correspondencia de un GTIN comercial con el CN queda en el Nomenclátor offline, sin conversión heurística. El diagnóstico local (`pnpm run ios:prepare:scan-diag`, [COMMANDS.md](../COMMANDS.md#diagnóstico-local-de-data-matrix-en-ios)) añade banderas de AI 01, AI 712, prefijo NTIN, dígito de control, separador GS y un motivo cerrado de descarte. No muestra ni envía valores, lote, serie, caducidad ni fotografías. La extracción del CN no cambia.
