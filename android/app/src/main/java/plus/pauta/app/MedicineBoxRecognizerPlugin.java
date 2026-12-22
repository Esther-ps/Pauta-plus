package plus.pauta.app;

import android.graphics.BitmapFactory;
import android.net.Uri;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.barcode.BarcodeScanner;
import com.google.mlkit.vision.barcode.BarcodeScannerOptions;
import com.google.mlkit.vision.barcode.BarcodeScanning;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "MedicineBoxRecognizer")
public class MedicineBoxRecognizerPlugin extends Plugin {

    private static final long MAX_IMAGE_BYTES = 12L * 1024 * 1024;
    private static final int MAX_IMAGE_DIMENSION_PX = 4096;
    private final AtomicBoolean recognitionInFlight = new AtomicBoolean(false);
    private final AtomicBoolean recognitionCancelled = new AtomicBoolean(false);
    private TextRecognizer textRecognizer;
    private BarcodeScanner barcodeScanner;

    @Override
    public void load() {
        textRecognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        BarcodeScannerOptions barcodeOptions = new BarcodeScannerOptions.Builder()
            .setBarcodeFormats(Barcode.FORMAT_EAN_13, Barcode.FORMAT_DATA_MATRIX)
            .build();
        barcodeScanner = BarcodeScanning.getClient(barcodeOptions);
    }

    @Override
    protected void handleOnDestroy() {
        if (barcodeScanner != null) {
            barcodeScanner.close();
            barcodeScanner = null;
        }
        if (textRecognizer != null) {
            textRecognizer.close();
            textRecognizer = null;
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void recognize(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("Missing image path");
            return;
        }

        if (textRecognizer == null || barcodeScanner == null) {
            call.reject("Recognition failed");
            return;
        }

        File sourceFile = resolveFile(path);
        File workFile;
        try {
            workFile = prepareWorkFile(path);
        } catch (IOException error) {
            if (isImageTooLargeError(error)) {
                call.reject("Image too large");
                return;
            }
            call.reject("Could not read the image");
            return;
        }

        if (workFile == null) {
            call.reject("Could not read the image");
            return;
        }

        if (!isImageWithinLimits(workFile)) {
            deleteIfAppTemporary(workFile);
            call.reject("Image too large");
            return;
        }

        if (!recognitionInFlight.compareAndSet(false, true)) {
            deleteIfAppTemporary(workFile);
            call.reject("Recognition already in progress");
            return;
        }

        recognitionCancelled.set(false);
        final File workFileForMlKit = workFile;
        final File originalFile = sourceFile;
        try {
            InputImage image = InputImage.fromFilePath(getContext(), android.net.Uri.fromFile(workFile));
            MedicineBoxBarcodeRegionScanner regionScanner = new MedicineBoxBarcodeRegionScanner(barcodeScanner);
            regionScanner
                .scanWithRegionFallback(getContext(), workFile, recognitionCancelled::get)
                .addOnSuccessListener(
                    bundle -> {
                        if (recognitionCancelled.get()) {
                            finishRecognition(workFileForMlKit, originalFile);
                            call.reject("Recognition cancelled");
                            return;
                        }
                        runTextRecognition(
                            call,
                            image,
                            bundle.barcodes,
                            bundle.diag,
                            workFileForMlKit,
                            originalFile
                        );
                    }
                )
                .addOnFailureListener(
                    error -> {
                        if (recognitionCancelled.get()) {
                            finishRecognition(workFileForMlKit, originalFile);
                            call.reject("Recognition cancelled");
                            return;
                        }
                        runTextRecognition(
                            call,
                            image,
                            Collections.emptyList(),
                            new MedicineBoxBarcodeRegionScanner.Diag(),
                            workFileForMlKit,
                            originalFile
                        );
                    }
                );
        } catch (Exception error) {
            finishRecognition(workFileForMlKit, originalFile);
            call.reject("Could not read the image");
        }
    }

    private void runTextRecognition(
        PluginCall call,
        InputImage image,
        List<Barcode> barcodes,
        MedicineBoxBarcodeRegionScanner.Diag barcodeDiag,
        File workFileForMlKit,
        File originalFile
    ) {
        textRecognizer
            .process(image)
            .addOnSuccessListener(text -> {
                try {
                    if (recognitionCancelled.get()) {
                        call.reject("Recognition cancelled");
                        return;
                    }
                    JSObject result = new JSObject();
                    result.put("rawText", joinLines(text));
                    result.put("barcodes", barcodesToJson(barcodes));
                    result.put("barcodeDiag", barcodeDiagToJson(barcodeDiag));
                    call.resolve(result);
                } finally {
                    finishRecognition(workFileForMlKit, originalFile);
                }
            })
            .addOnFailureListener(error -> {
                try {
                    if (recognitionCancelled.get()) {
                        call.reject("Recognition cancelled");
                        return;
                    }
                    if (barcodes != null && !barcodes.isEmpty()) {
                        JSObject result = new JSObject();
                        result.put("rawText", "");
                        result.put("barcodes", barcodesToJson(barcodes));
                        result.put("barcodeDiag", barcodeDiagToJson(barcodeDiag));
                        call.resolve(result);
                        return;
                    }
                    call.reject("Recognition failed");
                } finally {
                    finishRecognition(workFileForMlKit, originalFile);
                }
            });
    }

    private static JSArray barcodesToJson(List<Barcode> barcodes) {
        JSArray array = new JSArray();
        if (barcodes == null) {
            return array;
        }
        for (Barcode barcode : barcodes) {
            String format = mapBarcodeFormat(barcode.getFormat());
            if (format == null) {
                continue;
            }
            String rawValue = barcode.getRawValue();
            if (rawValue == null || rawValue.isEmpty()) {
                rawValue = barcode.getDisplayValue();
            }
            if (rawValue == null || rawValue.isEmpty()) {
                continue;
            }
            JSObject item = new JSObject();
            item.put("format", format);
            item.put("rawValue", rawValue);
            array.put(item);
        }
        return array;
    }

    private static JSObject barcodeDiagToJson(MedicineBoxBarcodeRegionScanner.Diag diag) {
        JSObject json = new JSObject();
        if (diag == null) {
            json.put("fullFrameDataMatrix", false);
            json.put("regionCropAttempted", false);
            json.put("regionCropDataMatrix", false);
            json.put("ean13Count", 0);
            json.put("dataMatrixCount", 0);
            json.put("regionScansFailed", 0);
            return json;
        }
        json.put("fullFrameDataMatrix", diag.fullFrameDataMatrix);
        json.put("regionCropAttempted", diag.regionCropAttempted);
        json.put("regionCropDataMatrix", diag.regionCropDataMatrix);
        json.put("ean13Count", diag.ean13Count);
        json.put("dataMatrixCount", diag.dataMatrixCount);
        json.put("regionScansFailed", diag.regionScansFailed);
        return json;
    }

  private static String mapBarcodeFormat(int format) {
        if (format == Barcode.FORMAT_EAN_13) {
            return "ean_13";
        }
        if (format == Barcode.FORMAT_DATA_MATRIX) {
            return "data_matrix";
        }
        return null;
    }

    @PluginMethod
    public void cancelActiveRecognition(PluginCall call) {
        recognitionCancelled.set(true);
        call.resolve();
    }

    /**
     * Clears the in-flight lock. Removes an internal ML Kit work copy when it is not the original
     * path (gallery). Camera captures under app storage stay until JS {@link #discard}.
     */
    private void finishRecognition(File workFile, File originalFile) {
        recognitionInFlight.set(false);
        if (isMlKitWorkCopyDistinctFromSource(workFile, originalFile)) {
            deleteIfAppTemporary(workFile);
        }
    }

    static boolean isMlKitWorkCopyDistinctFromSource(File workFile, File originalFile) {
        if (workFile == null || originalFile == null) {
            return false;
        }
        try {
            return !workFile.getCanonicalPath().equals(originalFile.getCanonicalPath());
        } catch (IOException ignored) {
            return !workFile.equals(originalFile);
        }
    }

    private static boolean isImageTooLargeError(IOException error) {
        return error.getMessage() != null && error.getMessage().contains("Image too large");
    }

    private boolean isImageWithinLimits(File file) {
        long length = file.length();
        if (length <= 0 || length > MAX_IMAGE_BYTES) {
            return false;
        }
        BitmapFactory.Options bounds = new BitmapFactory.Options();
        bounds.inJustDecodeBounds = true;
        BitmapFactory.decodeFile(file.getAbsolutePath(), bounds);
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) {
            return false;
        }
        return bounds.outWidth <= MAX_IMAGE_DIMENSION_PX && bounds.outHeight <= MAX_IMAGE_DIMENSION_PX;
    }

    @PluginMethod
    public void discard(PluginCall call) {
        String path = call.getString("path");
        if (path != null) {
            File file = resolveFile(path);
            deleteIfAppTemporary(file);
        }
        call.resolve();
    }

    /**
     * Returns a file under app cache/files for ML Kit. Gallery originals outside app storage are
     * copied into cache; only that copy is ever deleted.
     */
    private File prepareWorkFile(String path) throws IOException {
        File source = resolveFile(path);
        if (source == null || !source.isFile()) {
            return null;
        }
        if (isUnderAppStorage(source)) {
            return source;
        }
        return copyToAppScanCache(source);
    }

    private File copyToAppScanCache(File source) throws IOException {
        long sourceLength = source.length();
        if (sourceLength <= 0 || sourceLength > MAX_IMAGE_BYTES) {
            throw new IOException("Image too large");
        }

        File dir = new File(getContext().getCacheDir(), "medicine-box-scan");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Could not create scan cache directory");
        }
        File dest = new File(dir, "work-" + System.currentTimeMillis() + ".jpg");
        boolean committed = false;
        try (FileInputStream in = new FileInputStream(source); FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buffer = new byte[8192];
            int read;
            long total = 0;
            while ((read = in.read(buffer)) != -1) {
                total += read;
                if (total > MAX_IMAGE_BYTES) {
                    throw new IOException("Image too large");
                }
                out.write(buffer, 0, read);
            }
            committed = true;
        } finally {
            if (!committed && dest.exists()) {
                dest.delete();
            }
        }
        return dest;
    }

    private File resolveFile(String path) {
        if (path.startsWith("file://")) {
            Uri uri = Uri.parse(path);
            if ("file".equals(uri.getScheme()) && uri.getPath() != null) {
                return new File(uri.getPath());
            }
        }
        return new File(path);
    }

    private boolean isUnderAppStorage(File file) {
        try {
            String canonical = file.getCanonicalPath();
            String cache = getContext().getCacheDir().getCanonicalPath();
            String files = getContext().getFilesDir().getCanonicalPath();
            return isPathUnder(canonical, cache) || isPathUnder(canonical, files);
        } catch (IOException ignored) {
            return false;
        }
    }

    private static boolean isPathUnder(String path, String root) {
        return path.equals(root) || path.startsWith(root + File.separator);
    }

    private void deleteIfAppTemporary(File file) {
        if (file == null || !isUnderAppStorage(file)) {
            return;
        }
        try {
            file.delete();
        } catch (Exception ignored) {
            // Best-effort cleanup of app-owned temporary files only.
        }
    }

    private static String joinLines(Text text) {
        StringBuilder builder = new StringBuilder();
        for (Text.TextBlock block : text.getTextBlocks()) {
            for (Text.Line line : block.getLines()) {
                if (builder.length() > 0) {
                    builder.append('\n');
                }
                builder.append(line.getText());
            }
        }
        return builder.toString();
    }
}