# Matriz de validación — escaneo de códigos de barras

Casos mínimos para contrastar parseo de dominio y flujo Android. Los IDs enlazan con tests en `src/domain/scan/*.test.ts`, `src/application/scan/*.test.ts`, `src/infrastructure/scan/*.test.ts` y `src/presentation/scan/*.test.tsx`.

## Automatizado (dominio / cliente)

| ID | Entrada | CN / resultado esperado | Automatizado |
| --- | --- | --- | --- |
| BC-EAN-01 | EAN-13 NTIN `847000` + CN válido + checksum EAN | CN `728979` | `parse-medicine-box-barcodes.test.ts` |
| BC-EAN-02 | EAN-13 checksum incorrecto | Sin CN barcode | `parse-medicine-box-barcodes.test.ts` |
| BC-EAN-03 | EAN-13 comercial español `84…` sin prefijo NTIN `847000` | Sin CN barcode | `parse-medicine-box-barcodes.test.ts` |
| BC-DM-01 | Data Matrix GS1 `(01)` GTIN-14 `0847000…` + AIs `10`/`17`/`21` | CN NTIN; metadatos no expuestos | `parse-medicine-box-barcodes.test.ts` |
| BC-DM-02 | Data Matrix AI `(712)` código nacional 7 dígitos | CN 6 dígitos | `parse-medicine-box-barcodes.test.ts` |
| BC-DM-03 | Data Matrix concatenado con separador GS1 (ASCII 29) | CN NTIN; lote no interpretado como GTIN | `parse-medicine-box-barcodes.test.ts` |
| BC-MRG-01 | OCR sin CN + barcode NTIN válido | CN barcode | `merge-medicine-box-label-from-sources.test.ts`, `recognize-medicine-box.test.ts` |
| BC-MRG-02 | OCR CN A + barcode CN B (A≠B) | Conflicto; confirmación explícita antes de CIMA | `merge-medicine-box-label-from-sources.test.ts`, UI |
| BC-MRG-03 | Varios CN distintos entre barcodes | Ambigüedad; elección explícita | `merge-medicine-box-label-from-sources.test.ts` |
| BC-ADP-01 | Adaptador: OCR vacío + EAN NTIN | `recognized` con barras | `create-medicine-box-image-adapter.test.ts` |
| BC-OCR-01 | OCR válido sin barcode | Campos OCR como antes | `recognize-medicine-box.test.ts`, sesión |
| BC-OCR-02 | OCR con PC/GTIN `0847000…` impreso | CN derivado NTIN en formulario | `extract-national-code-from-ocr-pharma-identifier.test.ts` |

## Manual en Android (2026-12-22)

Registro de contrastes en dispositivo o emulador. **No** marcar como superado lo que no se haya completado.

| ID | Escenario | Resultado | Notas |
| --- | --- | --- | --- |
| BC-MAN-EAN-01 | EAN-13 farmacéutico (NTIN), cámara o galería | **Superado** | CN coherente con el envase. |
| BC-MAN-NTIN-01 | Extracción de CN desde NTIN en código de barras | **Superado** | Reglas dominio + lectura nativa. |
| BC-MAN-OCR-NTIN-01 | CN desde NTIN/GTIN **impreso** (OCR), fotos de envases reales | **Superado** | Sin sustituir validación de barcode directo. |
| BC-MAN-CIMA-01 | Búsqueda CIMA por CN y por nombre comercial | **Superado** | Tras revisión humana habitual. |
| BC-MAN-FERPLEX-01 | Ferplex: nombre mal interpretado por OCR | **Superado** | CIMA devuelve resultados tras **corregir manualmente** el nombre en revisión. |
| BC-MAN-01 | Cámara / galería emulador Pautaplus, medicamentos de laboratorio | **Pendiente** | Contraste sistemático en AVD; no bloquea cierre de #81. |
| BC-DM-04 | Decodificación **directa** Data Matrix (imagen completa y recorte `regionCropDataMatrix`) | **Pendiente** | Seguimiento: [#84](https://github.com/Esther-ps/Pauta-plus/issues/84). |
| BC-MAN-GTIN-01 | GTIN sin CN embebido (regla NTIN/712 no aplica) | **Trasladado** | Integración Nomenclátor: [#83](https://github.com/Esther-ps/Pauta-plus/issues/83). |

Suplementos y borrador OCR de envases no medicamento: issue abierta [#80](https://github.com/Esther-ps/Pauta-plus/issues/80).