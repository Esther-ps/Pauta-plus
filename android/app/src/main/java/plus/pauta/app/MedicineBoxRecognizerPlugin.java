package plus.pauta.app;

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

@CapacitorPlugin(name = "MedicineBoxRecognizer")
public class MedicineBoxRecognizerPlugin extends Plugin {

    @PluginMethod
    public void recognize(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("Missing image path");
            return;
        }

        try {
            InputImage image = InputImage.fromFilePath(getContext(), android.net.Uri.fromFile(new File(path)));
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                .process(image)
                .addOnSuccessListener(text -> {
                    try {
                        JSObject result = new JSObject();
                        result.put("rawText", joinLines(text));
                        call.resolve(result);
                    } finally {
                        deleteQuietly(path);
                    }
                })
                .addOnFailureListener(error -> {
                    try {
                        call.reject("Recognition failed");
                    } finally {
                        deleteQuietly(path);
                    }
                });
        } catch (Exception error) {
            deleteQuietly(path);
            call.reject("Could not read the image");
        }
    }

    @PluginMethod
    public void discard(PluginCall call) {
        String path = call.getString("path");
        if (path != null) {
            deleteQuietly(path);
        }
        call.resolve();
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

    private static void deleteQuietly(String path) {
        try {
            new File(path).delete();
        } catch (Exception ignored) {
            // Best-effort cleanup of the temporary capture file.
        }
    }
}