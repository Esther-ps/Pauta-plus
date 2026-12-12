package plus.pauta.app;

import android.content.Context;
import android.content.Intent;
import com.capacitorjs.plugins.localnotifications.NotificationAction;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.getcapacitor.JSObject;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import org.json.JSONException;
import org.json.JSONObject;

final class ReminderPostponeActions {
    static final String ACTION_TYPE_ID = "pauta-reminder-postpone";
    private static final String NOTIFICATION_OBJ_INTENT_KEY = "LocalNotficationObject";
    private static final String ACTION_INTENT_KEY = "LocalNotificationUserAction";
    private static boolean registered;

    private ReminderPostponeActions() {}

    static synchronized void ensureRegistered(Context context) {
        if (registered) return;
        NotificationStorage storage = new NotificationStorage(context);
        Map<String, NotificationAction[]> groups = new HashMap<>();
        groups.put(ACTION_TYPE_ID, new NotificationAction[] {
            new NotificationAction("postpone_5", context.getString(R.string.postpone_5), false),
            new NotificationAction("postpone_10", context.getString(R.string.postpone_10), false),
            new NotificationAction("postpone_15", context.getString(R.string.postpone_15), false),
            new NotificationAction("postpone_30", context.getString(R.string.postpone_30), false),
        });
        storage.writeActionGroup(groups);
        registered = true;
    }

    static boolean tryHandle(Context context, Intent intent) {
        if (intent == null) return false;
        String actionId = intent.getStringExtra(ACTION_INTENT_KEY);
        Integer minutes = parseInterval(actionId);
        if (minutes == null) return false;
        String notificationJson = intent.getStringExtra(NOTIFICATION_OBJ_INTENT_KEY);
        if (notificationJson == null) return false;
        try {
            JSONObject notification = new JSONObject(notificationJson);
            JSONObject extra = notification.optJSONObject("extra");
            if (extra == null) return false;
            String token = extra.optString("scheduleReminderToken", "");
            Optional<ReminderPostponementsDb.Occurrence> occurrence =
                ReminderPostponementsDb.findOccurrenceByToken(context, token);
            if (occurrence.isEmpty()) return false;

            ReminderPostponementsDb.Occurrence key = occurrence.get();
            if (!ReminderPostponementsDb.isEligibleForPostponement(
                context, key.scheduleId, key.plannedDate, key.plannedTime)) {
                return false;
            }
            String postponedUntil = ReminderPostponementsDb.computePostponedUntil(
                context, key.scheduleId, key.plannedDate, key.plannedTime, minutes);
            if (!ReminderPostponementsDb.savePostponement(
                context, key.scheduleId, key.plannedDate, key.plannedTime, postponedUntil)) {
                return false;
            }
            PostponedReminderAlarms.schedule(
                context, key.scheduleId, key.plannedDate, key.plannedTime, postponedUntil);
            ScheduleReminderAlarms.refreshSlotAfterPostponement(context, key.scheduleId, key.plannedTime);
            return true;
        } catch (JSONException | IOException error) {
            return false;
        }
    }

    private static Integer parseInterval(String actionId) {
        if (actionId == null || !actionId.startsWith("postpone_")) return null;
        try {
            return Integer.parseInt(actionId.substring("postpone_".length()));
        } catch (NumberFormatException error) {
            return null;
        }
    }

    static JSObject notificationWithPostponeActions(JSObject base) {
        base.put("actionTypeId", ACTION_TYPE_ID);
        return base;
    }
}