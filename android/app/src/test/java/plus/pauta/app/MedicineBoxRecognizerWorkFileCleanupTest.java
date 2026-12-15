package plus.pauta.app;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.io.File;
import org.junit.Test;

public class MedicineBoxRecognizerWorkFileCleanupTest {

    @Test
    public void mlKitWorkCopyIsRemovedAfterRecognitionWhenDistinctFromGalleryOriginal() {
        File galleryOriginal = new File("/storage/emulated/0/DCIM/photo.jpg");
        File cacheCopy = new File("/data/user/0/plus.pauta.app/cache/medicine-box-scan/work-1.jpg");
        assertTrue(MedicineBoxRecognizerPlugin.isMlKitWorkCopyDistinctFromSource(cacheCopy, galleryOriginal));
    }

    @Test
    public void cameraCaptureFileIsNotTreatedAsDisposableMlKitCopy() {
        File capture = new File("/data/user/0/plus.pauta.app/cache/medicine-box-capture.jpg");
        assertFalse(MedicineBoxRecognizerPlugin.isMlKitWorkCopyDistinctFromSource(capture, capture));
    }
}