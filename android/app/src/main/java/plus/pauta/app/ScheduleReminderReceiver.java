package plus.pauta.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

public class ScheduleReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        try {
            if (ScheduleReminderAlarms.ACTION_FIRE.equals(intent.getAction())) {
                ScheduleReminderAlarms.fire(context, intent);
            } else if (PostponedReminderAlarms.ACTION_FIRE.equals(intent.getAction())) {
                PostponedReminderAlarms.fire(context, intent);
            } else {
                ScheduleReminderAlarms.restore(context);
            }
        } catch (Exception error) {
            Log.w("ScheduleReminders", "Could not reconcile a local reminder");
        }
    }
}
