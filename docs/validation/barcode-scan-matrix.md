# Matriz de validación — escaneo de códigos de barras

Casos mínimos para contrastar parseo de dominio y flujo Android. Los IDs enlazan con tests en `src/domain/scan/*.test.ts`, `src/application/scan/*.test.ts`, `src/infrastructure/scan/*.test.ts` y `src/presentation/scan/*.test.tsx`.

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
| BC-DM-04 | Data Matrix en esquina (recorte nativo) | CN tras reescaneo por región | Manual pendiente + diag `regionCropDataMatrix` |
| BC-MAN-01 | Cámara / galería emulador Pautaplus | CN coherente con NTIN de laboratorio | Manual pendiente |