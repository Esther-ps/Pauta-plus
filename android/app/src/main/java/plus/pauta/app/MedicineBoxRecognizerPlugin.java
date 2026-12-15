package plus.pauta.app;

import android.graphics.BitmapFactory;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "MedicineBoxRecognizer")
public class MedicineBoxRecognizerPlugin extends Plugin {

    private static final long MAX_IMAGE_BYTES = 12L * 1024 * 1024;
    private static final int MAX_IMAGE_DIMENSION_PX = 4096;
    private final AtomicBoolean recognitionInFlight = new AtomicBoolean(false);

    @PluginMethod
    public void recognize(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("Missing image path");
            return;
        }

        File workFile;
        try {
            workFile = prepareWorkFile(path);
        } catch (IOException error) {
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

        final File fileToDelete = workFile;
        try {
            InputImage image = InputImage.fromFilePath(getContext(), android.net.Uri.fromFile(workFile));
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                .process(image)
                .addOnSuccessListener(text -> {
                    try {
                        JSObject result = new JSObject();
                        result.put("rawText", joinLines(text));
                        call.resolve(result);
                    } finally {
                        recognitionInFlight.set(false);
                        deleteIfAppTemporary(fileToDelete);
                    }
                })
                .addOnFailureListener(error -> {
                    try {
                        call.reject("Recognition failed");
                    } finally {
                        recognitionInFlight.set(false);
                        deleteIfAppTemporary(fileToDelete);
                    }
                });
        } catch (Exception error) {
            recognitionInFlight.set(false);
            deleteIfAppTemporary(fileToDelete);
            call.reject("Could not read the image");
        }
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
        File dir = new File(getContext().getCacheDir(), "medicine-box-scan");
        if (!dir.exists() && !dir.mkdirs()) {
            throw new IOException("Could not create scan cache directory");
        }
        File dest = new File(dir, "work-" + System.currentTimeMillis() + ".jpg");
        try (FileInputStream in = new FileInputStream(source); FileOutputStream out = new FileOutputStream(dest)) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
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