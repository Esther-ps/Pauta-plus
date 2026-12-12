package plus.pauta.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ScheduleReminders")
public class ScheduleRemindersPlugin extends Plugin {
    @PluginMethod
    public void isDisplayEnabled(PluginCall call) {
        NotificationManager manager = getContext().getSystemService(NotificationManager.class);
        NotificationChannel channel = manager.getNotificationChannel(LocalNotificationManager.DEFAULT_NOTIFICATION_CHANNEL_ID);
        boolean enabled = manager.areNotificationsEnabled() &&
            (channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE);
        call.resolve(new JSObject().put("enabled", enabled));
    }

    @PluginMethod
    public void listReminders(PluginCall call) {
        try {
            call.resolve(new JSObject().put("reminders", ScheduleReminderAlarms.list(getContext())));
        } catch (Exception error) {
            call.reject("Could not read local reminders");
        }
    }

    @PluginMethod
    public void scheduleReminder(PluginCall call) {
        try {
            ScheduleReminderAlarms.schedule(getContext(), new ReminderCalendar(call.getData()));
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not schedule the local reminder");
        }
    }

    @PluginMethod
    public void cancelReminder(PluginCall call) {
        try {
            ScheduleReminderAlarms.cancel(getContext(), call.getString("scheduleId"), call.getString("time"));
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not cancel the local reminder");
        }
    }

    @PluginMethod
    public void listPostponedReminders(PluginCall call) {
        try {
            call.resolve(new JSObject().put("reminders", PostponedReminderAlarms.list(getContext())));
        } catch (Exception error) {
            call.reject("Could not read postponed reminders");
        }
    }

    @PluginMethod
    public void schedulePostponedReminder(PluginCall call) {
        try {
            PostponedReminderAlarms.schedule(
                getContext(),
                call.getString("scheduleId"),
                call.getString("plannedDate"),
                call.getString("plannedTime"),
                call.getString("postponedUntil"));
            String time = call.getString("plannedTime");
            ScheduleReminderAlarms.refreshSlotAfterPostponement(getContext(), call.getString("scheduleId"), time);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not schedule the postponed reminder");
        }
    }

    @PluginMethod
    public void cancelPostponedReminder(PluginCall call) {
        try {
            String scheduleId = call.getString("scheduleId");
            String plannedTime = call.getString("plannedTime");
            PostponedReminderAlarms.cancel(
                getContext(),
                scheduleId,
                call.getString("plannedDate"),
                plannedTime);
            call.resolve();
        } catch (Exception error) {
            call.reject("Could not cancel the postponed reminder");
        }
    }
}
