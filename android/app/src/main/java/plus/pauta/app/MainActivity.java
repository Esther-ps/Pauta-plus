package plus.pauta.app;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ScheduleRemindersPlugin.class);
        registerPlugin(MedicineBoxRecognizerPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        ReminderPostponeActions.tryHandle(this, getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        ReminderPostponeActions.tryHandle(this, intent);
        super.onNewIntent(intent);
        setIntent(intent);
    }
}
