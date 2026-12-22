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

    static final class Diag {
        boolean fullFrameDataMatrix;
        boolean regionCropAttempted;
        boolean regionCropDataMatrix;
        int ean13Count;
        int dataMatrixCount;
    }

    private final BarcodeScanner scanner;

    MedicineBoxBarcodeRegionScanner(BarcodeScanner scanner) {
        this.scanner = scanner;
    }

    Task<ScanBundle> scanWithRegionFallback(Context context, File imageFile) {
        Bitmap bitmap = BitmapFactory.decodeFile(imageFile.getAbsolutePath());
        if (bitmap == null) {
            return scanner
                .process(InputImage.fromFilePath(context, Uri.fromFile(imageFile)))
                .continueWith(task -> bundleFrom(task.getResult(), new Diag()));
        }

        return scanner
            .process(InputImage.fromBitmap(bitmap, 0))
            .continueWithTask(fullTask -> {
                List<Barcode> fullFrame = fullTask.isSuccessful() && fullTask.getResult() != null
                    ? fullTask.getResult()
                    : Collections.emptyList();
                Diag diag = new Diag();
                diag.fullFrameDataMatrix = containsDataMatrix(fullFrame);
                diag.ean13Count = countFormat(fullFrame, Barcode.FORMAT_EAN_13);
                diag.dataMatrixCount = countFormat(fullFrame, Barcode.FORMAT_DATA_MATRIX);

                if (diag.fullFrameDataMatrix) {
                    bitmap.recycle();
                    return Tasks.forResult(bundleFrom(fullFrame, diag));
                }

                diag.regionCropAttempted = true;
                List<Task<List<Barcode>>> cropTasks = new ArrayList<>();
                cropTasks.add(scanner.process(InputImage.fromBitmap(cropCenter(bitmap, 0.7f), 0)));

                int width = bitmap.getWidth();
                int height = bitmap.getHeight();
                for (CropRect crop : quadrantCrops(width, height, 0.52f)) {
                    Bitmap region = Bitmap.createBitmap(bitmap, crop.left, crop.top, crop.width, crop.height);
                    cropTasks.add(scanner.process(InputImage.fromBitmap(region, 0)));
                }

                return Tasks.whenAllSuccess(cropTasks).continueWith(cropResult -> {
                    bitmap.recycle();
                    List<Barcode> merged = new ArrayList<>(fullFrame);
                    if (cropResult.isSuccessful() && cropResult.getResult() != null) {
                        for (Object part : cropResult.getResult()) {
                            @SuppressWarnings("unchecked")
                            List<Barcode> list = (List<Barcode>) part;
                            merged = mergeBarcodes(merged, list);
                        }
                    }
                    diag.regionCropDataMatrix = containsDataMatrix(merged) && !diag.fullFrameDataMatrix;
                    diag.ean13Count = countFormat(merged, Barcode.FORMAT_EAN_13);
                    diag.dataMatrixCount = countFormat(merged, Barcode.FORMAT_DATA_MATRIX);
                    return bundleFrom(merged, diag);
                });
            });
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

    private static Bitmap cropCenter(Bitmap bitmap, float fraction) {
        int width = bitmap.getWidth();
        int height = bitmap.getHeight();
        int cropW = Math.max(1, Math.round(width * fraction));
        int cropH = Math.max(1, Math.round(height * fraction));
        int left = Math.max(0, (width - cropW) / 2);
        int top = Math.max(0, (height - cropH) / 2);
        return Bitmap.createBitmap(bitmap, left, top, cropW, cropH);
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