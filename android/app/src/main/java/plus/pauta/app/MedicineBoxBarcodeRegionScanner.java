package plus.pauta.app;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import com.google.android.gms.tasks.Task;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.barcode.BarcodeScanner;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.common.InputImage;
import java.io.File;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ML Kit exige que el Data Matrix intersecte el centro del bitmap analizado.
 * Repite el escaneo en recortes centrados y por cuadrantes sin tocar el OCR de la imagen completa.
 */
final class MedicineBoxBarcodeRegionScanner {

    @FunctionalInterface
    interface RecognitionCancelledCheck {
        boolean isRecognitionCancelled();
    }

    static final class Diag {
        boolean fullFrameDataMatrix;
        boolean regionCropAttempted;
        boolean regionCropDataMatrix;
        int ean13Count;
        int dataMatrixCount;
        int regionScansFailed;
    }

    private final BarcodeScanner scanner;

    MedicineBoxBarcodeRegionScanner(BarcodeScanner scanner) {
        this.scanner = scanner;
    }

    Task<ScanBundle> scanWithRegionFallback(
        Context context,
        File imageFile,
        RecognitionCancelledCheck cancelled
    ) {
        RecognitionCancelledCheck cancel = cancelled == null ? () -> false : cancelled;
        Bitmap bitmap = BitmapFactory.decodeFile(imageFile.getAbsolutePath());
        if (bitmap == null) {
            return scanFromFilePath(context, imageFile, new Diag(), cancel);
        }
        return scanFromDecodedBitmap(bitmap, cancel);
    }

    private Task<ScanBundle> scanFromFilePath(
        Context context,
        File imageFile,
        Diag diag,
        RecognitionCancelledCheck cancelled
    ) {
        final InputImage image;
        try {
            image = InputImage.fromFilePath(context, Uri.fromFile(imageFile));
        } catch (IOException error) {
            return Tasks.forResult(bundleFrom(Collections.emptyList(), diag));
        }
        return safeScan(image)
            .continueWith(
                task -> {
                    List<Barcode> barcodes = barcodesFromTask(task);
                    fillCounts(diag, barcodes);
                    diag.fullFrameDataMatrix = containsDataMatrix(barcodes);
                    return bundleFrom(barcodes, diag);
                }
            );
    }

    private Task<ScanBundle> scanFromDecodedBitmap(Bitmap bitmap, RecognitionCancelledCheck cancelled) {
        return safeScan(InputImage.fromBitmap(bitmap, 0))
            .continueWithTask(
                fullTask -> {
                    List<Barcode> fullFrame = barcodesFromTask(fullTask);
                    Diag diag = new Diag();
                    diag.fullFrameDataMatrix = containsDataMatrix(fullFrame);
                    fillCounts(diag, fullFrame);

                    if (cancelled.isRecognitionCancelled() || diag.fullFrameDataMatrix) {
                        bitmap.recycle();
                        return Tasks.forResult(bundleFrom(fullFrame, diag));
                    }

                    diag.regionCropAttempted = true;
                    List<CropRect> crops = new ArrayList<>();
                    crops.add(centerCropRect(bitmap.getWidth(), bitmap.getHeight(), 0.7f));
                    crops.addAll(quadrantCrops(bitmap.getWidth(), bitmap.getHeight(), 0.52f));

                    return scanRegionsSequentially(bitmap, fullFrame, diag, cancelled, crops, 0);
                }
            );
    }

    private Task<ScanBundle> scanRegionsSequentially(
        Bitmap source,
        List<Barcode> accumulated,
        Diag diag,
        RecognitionCancelledCheck cancelled,
        List<CropRect> crops,
        int index
    ) {
        if (cancelled.isRecognitionCancelled()) {
            source.recycle();
            return Tasks.forResult(finalizeBundle(accumulated, diag));
        }
        if (containsDataMatrix(accumulated)) {
            source.recycle();
            return Tasks.forResult(finalizeBundle(accumulated, diag));
        }
        if (index >= crops.size()) {
            source.recycle();
            return Tasks.forResult(finalizeBundle(accumulated, diag));
        }

        CropRect crop = crops.get(index);
        Bitmap region;
        try {
            region =
                Bitmap.createBitmap(source, crop.left, crop.top, crop.width, crop.height);
        } catch (IllegalArgumentException error) {
            diag.regionScansFailed += 1;
            return scanRegionsSequentially(source, accumulated, diag, cancelled, crops, index + 1);
        }

        return safeScan(InputImage.fromBitmap(region, 0))
            .continueWithTask(
                regionTask -> {
                    region.recycle();
                    List<Barcode> merged = accumulated;
                    if (regionTask.isSuccessful() && regionTask.getResult() != null) {
                        merged = mergeBarcodes(accumulated, regionTask.getResult());
                    } else {
                        diag.regionScansFailed += 1;
                    }
                    return scanRegionsSequentially(source, merged, diag, cancelled, crops, index + 1);
                }
            );
    }

    private ScanBundle finalizeBundle(List<Barcode> barcodes, Diag diag) {
        diag.regionCropDataMatrix = containsDataMatrix(barcodes) && !diag.fullFrameDataMatrix;
        fillCounts(diag, barcodes);
        return bundleFrom(barcodes, diag);
    }

    private Task<List<Barcode>> safeScan(InputImage image) {
        return scanner
            .process(image)
            .continueWith(
                task -> {
                    if (task.isSuccessful() && task.getResult() != null) {
                        return task.getResult();
                    }
                    return Collections.emptyList();
                }
            );
    }

    private static List<Barcode> barcodesFromTask(Task<List<Barcode>> task) {
        if (task.isSuccessful() && task.getResult() != null) {
            return task.getResult();
        }
        return Collections.emptyList();
    }

    private static void fillCounts(Diag diag, List<Barcode> barcodes) {
        diag.ean13Count = countFormat(barcodes, Barcode.FORMAT_EAN_13);
        diag.dataMatrixCount = countFormat(barcodes, Barcode.FORMAT_DATA_MATRIX);
    }

    static final class ScanBundle {
        final List<Barcode> barcodes;
        final Diag diag;

        ScanBundle(List<Barcode> barcodes, Diag diag) {
            this.barcodes = barcodes;
            this.diag = diag;
        }
    }

    private static ScanBundle bundleFrom(List<Barcode> barcodes, Diag diag) {
        List<Barcode> list = barcodes == null ? Collections.emptyList() : barcodes;
        return new ScanBundle(list, diag);
    }

    private static boolean containsDataMatrix(List<Barcode> barcodes) {
        for (Barcode barcode : barcodes) {
            if (barcode.getFormat() == Barcode.FORMAT_DATA_MATRIX) {
                return true;
            }
        }
        return false;
    }

    private static int countFormat(List<Barcode> barcodes, int format) {
        int count = 0;
        for (Barcode barcode : barcodes) {
            if (barcode.getFormat() == format) {
                count += 1;
            }
        }
        return count;
    }

    private static List<Barcode> mergeBarcodes(List<Barcode> left, List<Barcode> right) {
        Map<String, Barcode> merged = new LinkedHashMap<>();
        appendUnique(merged, left);
        appendUnique(merged, right);
        return new ArrayList<>(merged.values());
    }

    private static void appendUnique(Map<String, Barcode> merged, List<Barcode> barcodes) {
        if (barcodes == null) {
            return;
        }
        for (Barcode barcode : barcodes) {
            String raw = barcode.getRawValue();
            if (raw == null || raw.isEmpty()) {
                raw = barcode.getDisplayValue();
            }
            if (raw == null || raw.isEmpty()) {
                continue;
            }
            String key = barcode.getFormat() + ":" + raw;
            merged.putIfAbsent(key, barcode);
        }
    }

    private static CropRect centerCropRect(int width, int height, float fraction) {
        int cropW = Math.max(1, Math.round(width * fraction));
        int cropH = Math.max(1, Math.round(height * fraction));
        int left = Math.max(0, (width - cropW) / 2);
        int top = Math.max(0, (height - cropH) / 2);
        return new CropRect(left, top, cropW, cropH);
    }

    private static final class CropRect {
        final int left;
        final int top;
        final int width;
        final int height;

        CropRect(int left, int top, int width, int height) {
            this.left = left;
            this.top = top;
            this.width = width;
            this.height = height;
        }
    }

    private static List<CropRect> quadrantCrops(int width, int height, float fraction) {
        int cropW = Math.max(1, Math.round(width * fraction));
        int cropH = Math.max(1, Math.round(height * fraction));
        List<CropRect> regions = new ArrayList<>(4);
        regions.add(new CropRect(0, 0, cropW, cropH));
        regions.add(new CropRect(Math.max(0, width - cropW), 0, cropW, cropH));
        regions.add(new CropRect(0, Math.max(0, height - cropH), cropW, cropH));
        regions.add(new CropRect(Math.max(0, width - cropW), Math.max(0, height - cropH), cropW, cropH));
        return regions;
    }
}