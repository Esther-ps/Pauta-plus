# Matriz de validación — escaneo de códigos de barras

Casos mínimos para contrastar parseo de dominio y flujo Android. Los IDs enlazan con tests en `src/domain/scan/*.test.ts`.

| ID | Entrada | CN / resultado esperado | Automatizado |
| --- | --- | --- | --- |
| BC-EAN-01 | EAN-13 español `84…` válido con CN `728979` en dígitos 7–12 del GTIN-13 | CN `728979` | `parse-medicine-box-barcodes.test.ts` |
| BC-EAN-02 | EAN-13 checksum incorrecto | Sin CN barcode | `parse-medicine-box-barcodes.test.ts` |
| BC-DM-01 | Data Matrix GS1 `(01)` + GTIN-14 con AIs `10`/`17`/`21` | CN derivado; AIs restringidos ignorados | `parse-medicine-box-barcodes.test.ts` |
| BC-MRG-01 | OCR sin CN + barcode válido | CN barcode | `merge-medicine-box-label-from-sources.test.ts` |
| BC-MRG-02 | OCR CN A + barcode CN B (A≠B) | Conflicto; campo muestra OCR | `merge-medicine-box-label-from-sources.test.ts` |
| BC-MAN-01 | Cámara / galería emulador Pautaplus | Misma CN que fixture BC-EAN-01 | Manual pendiente |