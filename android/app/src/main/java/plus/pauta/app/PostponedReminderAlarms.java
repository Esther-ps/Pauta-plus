package plus.pauta.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.AtomicFile;
import com.capacitorjs.plugins.localnotifications.LocalNotification;
import com.capacitorjs.plugins.localnotifications.LocalNotificationManager;
import com.capacitorjs.plugins.localnotifications.NotificationStorage;
import com.getcapacitor.CapConfig;
import com.getcapacitor.JSObject;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class PostponedReminderAlarms {
    static final String ACTION_FIRE = "plus.pauta.app.POSTPONED_REMINDER";

    private record Postponed(
        int id, String scheduleId, String plannedDate, String plannedTime, String postponedUntil
    ) {}

    private PostponedReminderAlarms() {}

    static synchronized JSONArray list(Context context) throws IOException, JSONException {
        restore(context, read(context));
        JSONArray result = new JSONArray();
        Instant now = Instant.now();
        for (Postponed reminder : read(context)) {
            if (Instant.parse(reminder.postponedUntil).isAfter(now)) {
                result.put(toJson(reminder));
            }
        }
        return result;
    }

    static synchronized void schedule(
        Context context, String scheduleId, String plannedDate, String plannedTime, String postponedUntil
    ) throws IOException, JSONException {
        List<Postponed> reminders = read(context);
        Postponed existing = find(reminders, scheduleId, plannedDate, plannedTime);
        JSONObject next = toJson(existing == null ? null : existing.id, scheduleId, plannedDate, plannedTime, postponedUntil);
        if (existing != null && next.toString().equals(toJson(existing).toString())) return;

        if (existing != null) {
            disarm(context, existing.id);
            clearVisible(context, existing.id);
            reminders.remove(existing);
        }
        int id = existing == null ? allocateId(reminders) : existing.id;
        Postponed reminder = new Postponed(id, scheduleId, plannedDate, plannedTime, postponedUntil);
        reminders.add(reminder);
        write(context, reminders);
        arm(context, reminder);
    }

    static synchronized void cancel(Context context, String scheduleId, String plannedDate, String plannedTime)
        throws IOException, JSONException {
        List<Postponed> reminders = read(context);
        Postponed reminder = find(reminders, scheduleId, plannedDate, plannedTime);
        if (reminder == null) return;
        disarm(context, reminder.id);
        clearVisible(context, reminder.id);
        reminders.remove(reminder);
        write(context, reminders);
        ReminderPostponementsDb.deletePostponement(context, scheduleId, plannedDate, plannedTime);
        ScheduleReminderAlarms.refreshSlotAfterPostponement(context, scheduleId, plannedTime);
    }

    static synchronized void restore(Context context) throws IOException, JSONException {
        restore(context, read(context));
    }

    static synchronized void fire(Context context, Intent intent) throws IOException, JSONException, ParseException {
        List<Postponed> reminders = read(context);
        int id = intent.getIntExtra("id", 0);
        Postponed reminder = reminders.stream().filter(item -> item.id == id).findFirst().orElse(null);
        if (reminder == null) return;

        Instant now = Instant.now();
        Instant due = Instant.ofEpochMilli(intent.getLongExtra("at", 0));
        Instant until = Instant.parse(reminder.postponedUntil);
        if (due.isAfter(now) || !due.equals(until)) {
            arm(context, reminder);
            return;
        }

        String openToken = UUID.randomUUID().toString();
        if (!ScheduleReminderAlarms.persistOpeningForOccurrence(
            context, openToken, reminder.scheduleId, reminder.plannedDate, reminder.plannedTime)) {
            arm(context, reminder);
            return;
        }

        reminders.remove(reminder);
        write(context, reminders);
        disarm(context, reminder.id);
        ScheduleReminderAlarms.onPostponedOccurrenceFinished(
            context, reminder.scheduleId, reminder.plannedDate, reminder.plannedTime);
        post(context, reminder, openToken);
    }

    private static void restore(Context context, List<Postponed> reminders) throws IOException, JSONException {
        Instant now = Instant.now();
        for (Postponed reminder : reminders) {
            if (Instant.parse(reminder.postponedUntil).isAfter(now)) {
                arm(context, reminder);
            }
        }
        removeFinished(context, reminders, now);
    }

    private static void removeFinished(Context context, List<Postponed> reminders, Instant now)
        throws IOException, JSONException {
        boolean changed = false;
        Iterator<Postponed> iterator = reminders.iterator();
        while (iterator.hasNext()) {
            Postponed reminder = iterator.next();
            if (Instant.parse(reminder.postponedUntil).isAfter(now)) continue;
            disarm(context, reminder.id);
            clearVisible(context, reminder.id);
            iterator.remove();
            changed = true;
        }
        if (changed) write(context, reminders);
    }

    private static void post(Context context, Postponed reminder, String openToken) throws ParseException {
        ReminderPostponeActions.ensureRegistered(context);
        NotificationStorage storage = new NotificationStorage(context);
        LocalNotificationManager manager =
            new LocalNotificationManager(storage, null, context, CapConfig.loadDefault(context));
        manager.createNotificationChannel();
        JSObject extra = new JSObject().put("scheduleReminderToken", openToken);
        JSObject notification = ReminderPostponeActions.notificationWithPostponeActions(new JSObject()
            .put("id", reminder.id)
            .put("title", context.getString(R.string.reminder_title))
            .put("body", context.getString(R.string.reminder_body))
            .put("extra", extra));
        manager.schedule(null, Collections.singletonList(LocalNotification.Companion.buildNotificationFromJSObject(notification)));
    }

    private static Postponed find(List<Postponed> reminders, String scheduleId, String plannedDate, String plannedTime) {
        return reminders.stream()
            .filter(item -> item.scheduleId.equals(scheduleId)
                && item.plannedDate.equals(plannedDate)
                && item.plannedTime.equals(plannedTime))
            .findFirst()
            .orElse(null);
    }

    private static int allocateId(List<Postponed> reminders) {
        Set<Integer> ids = new HashSet<>();
        for (Postponed reminder : reminders) ids.add(reminder.id);
        int id = -10_000;
        while (ids.contains(id)) id--;
        return id;
    }

    private static void arm(Context context, Postponed reminder) {
        Instant at = Instant.parse(reminder.postponedUntil);
        if (!at.isAfter(Instant.now())) {
            disarm(context, reminder.id);
            return;
        }
        long triggerAt = at.toEpochMilli();
        Intent intent = alarmIntent(context)
            .putExtra("id", reminder.id)
            .putExtra("scheduleId", reminder.scheduleId)
            .putExtra("plannedDate", reminder.plannedDate)
            .putExtra("plannedTime", reminder.plannedTime)
            .putExtra("at", triggerAt);
        PendingIntent operation = PendingIntent.getBroadcast(
            context, reminder.id, intent, PendingIntent.FLAG_CANCEL_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (ScheduleReminderAlarms.canUseExactAlarms(context)) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, operation);
                return;
            } catch (SecurityException error) {
                // Access can be revoked between checking and setting the alarm.
            }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAt, operation);
    }

    private static Intent alarmIntent(Context context) {
        return new Intent(context, ScheduleReminderReceiver.class).setAction(ACTION_FIRE);
    }

    private static void disarm(Context context, int id) {
        PendingIntent pending = PendingIntent.getBroadcast(
            context, id, alarmIntent(context), PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pending != null) {
            context.getSystemService(AlarmManager.class).cancel(pending);
            pending.cancel();
        }
    }

    private static void clearVisible(Context context, int id) {
        context.getSystemService(android.app.NotificationManager.class).cancel(id);
    }

    private static AtomicFile storage(Context context) {
        return new AtomicFile(new File(context.getNoBackupFilesDir(), "postponed-reminders.json"));
    }

    private static List<Postponed> read(Context context) throws IOException, JSONException {
        List<Postponed> reminders = new ArrayList<>();
        JSONArray saved;
        try {
            saved = new JSONArray(new String(storage(context).readFully(), StandardCharsets.UTF_8));
        } catch (FileNotFoundException error) {
            return reminders;
        }
        for (int index = 0; index < saved.length(); index++) {
            JSONObject row = saved.getJSONObject(index);
            reminders.add(fromJson(row));
        }
        return reminders;
    }

    private static void write(Context context, List<Postponed> reminders) throws IOException, JSONException {
        JSONArray saved = new JSONArray();
        for (Postponed reminder : reminders) saved.put(toJson(reminder));
        AtomicFile file = storage(context);
        FileOutputStream stream = file.startWrite();
        try {
            stream.write(saved.toString().getBytes(StandardCharsets.UTF_8));
            file.finishWrite(stream);
        } catch (IOException error) {
            file.failWrite(stream);
            throw error;
        }
    }

    private static JSONObject toJson(Postponed reminder) throws JSONException {
        return toJson(reminder.id, reminder.scheduleId, reminder.plannedDate, reminder.plannedTime, reminder.postponedUntil);
    }

    private static JSONObject toJson(
        Integer id, String scheduleId, String plannedDate, String plannedTime, String postponedUntil
    ) throws JSONException {
        JSONObject row = new JSONObject()
            .put("scheduleId", scheduleId)
            .put("plannedDate", plannedDate)
            .put("plannedTime", plannedTime)
            .put("postponedUntil", postponedUntil);
        if (id != null) row.put("id", id);
        return row;
    }

    private static Postponed fromJson(JSONObject row) throws JSONException {
        return new Postponed(
            row.getInt("id"),
            row.getString("scheduleId"),
            row.getString("plannedDate"),
            row.getString("plannedTime"),
            row.getString("postponedUntil"));
    }
}