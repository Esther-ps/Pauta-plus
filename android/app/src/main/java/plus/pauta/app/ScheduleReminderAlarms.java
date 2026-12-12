package plus.pauta.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.os.Build;
import android.service.notification.StatusBarNotification;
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
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class ScheduleReminderAlarms {
    static final String ACTION_FIRE = "plus.pauta.app.SCHEDULE_REMINDER";
    // Keep in sync with PRIVACY_PURPOSE_VERSION in the TypeScript client.
    private static final String PRIVACY_PURPOSE_VERSION = "privacy-v2";
    private static Boolean armedExact;

    private enum OpeningPersistOutcome { SAVED, NO_CONSENT, FAILED }

    // Negative Android IDs keep these reminders separate from the plugin's diagnostic notice.
    private record Reminder(int id, ReminderCalendar calendar, LocalDate lastDelivered) {}

    private ScheduleReminderAlarms() {}

    static synchronized JSONArray list(Context context) throws IOException, JSONException {
        List<Reminder> reminders = read(context);
        if (armedExact == null || armedExact != canUseExactAlarms(context)) {
            rearm(context, reminders);
        } else {
            removeFinished(context, reminders, Instant.now(), ZoneId.systemDefault());
        }
        JSONArray result = new JSONArray();
        for (Reminder reminder : reminders) result.put(reminder.calendar.toJson());
        return result;
    }

    static synchronized void schedule(Context context, ReminderCalendar calendar) throws IOException, JSONException {
        List<Reminder> reminders = read(context);
        Reminder existing = findSlot(reminders, calendar.scheduleId, calendar.time.toString());
        Instant now = Instant.now();
        ZoneId zone = ZoneId.systemDefault();
        LocalDate lastDelivered = existing == null ? null : existing.lastDelivered;
        if (existing != null && calendar.toJson().toString().equals(existing.calendar.toJson().toString())) return;
        if (calendar.nextAfter(now, zone, lastDelivered) == null) {
            if (existing != null) cancel(context, calendar.scheduleId, calendar.time.toString());
            return;
        }
        int id = existing == null ? allocateId(reminders) : existing.id;
        Reminder reminder = new Reminder(id, calendar, lastDelivered);
        reminders.remove(existing);
        reminders.add(reminder);

        write(context, reminders);
        if (existing != null) clearVisible(context, existing.id);
        if (existing != null) deleteOpenings(context, calendar.scheduleId, calendar.time.toString());
        try {
            arm(context, reminder, now, zone);
        } catch (RuntimeException error) {
            armedExact = null;
            throw error;
        }
    }

    static synchronized void cancel(Context context, String scheduleId, String time) throws IOException, JSONException {
        List<Reminder> reminders = read(context);
        Reminder reminder = findSlot(reminders, scheduleId, time);
        if (reminder != null) {
            disarm(context, reminder.id);
            clearVisible(context, reminder.id);
            reminders.remove(reminder);
            write(context, reminders);
            deleteOpenings(context, scheduleId, time);
        }
    }

    static synchronized void restore(Context context) throws IOException, JSONException {
        rearm(context, read(context));
        PostponedReminderAlarms.restore(context);
    }

    static synchronized void refreshSlotAfterPostponement(Context context, String scheduleId, String time)
        throws IOException, JSONException {
        List<Reminder> reminders = read(context);
        Reminder reminder = findSlot(reminders, scheduleId, time);
        if (reminder == null) return;
        arm(context, reminder, Instant.now(), ZoneId.systemDefault());
    }

    static synchronized void onPostponedOccurrenceFinished(
        Context context, String scheduleId, String plannedDate, String plannedTime
    ) throws IOException, JSONException {
        ReminderPostponementsDb.deletePostponement(context, scheduleId, plannedDate, plannedTime);
        List<Reminder> reminders = read(context);
        Reminder reminder = findSlot(reminders, scheduleId, plannedTime);
        if (reminder == null) return;
        LocalDate delivered = LocalDate.parse(plannedDate);
        Reminder updated = reminder;
        if (reminder.lastDelivered == null || delivered.isAfter(reminder.lastDelivered)) {
            updated = new Reminder(reminder.id, reminder.calendar, delivered);
            reminders.set(reminders.indexOf(reminder), updated);
            write(context, reminders);
        }
        arm(context, updated, Instant.now(), ZoneId.systemDefault());
    }

    static boolean canUseExactAlarms(Context context) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
            context.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }

    static boolean persistOpeningForOccurrence(
        Context context, String token, String scheduleId, String date, String time
    ) {
        return persistOpening(context, token, scheduleId, date, time) == OpeningPersistOutcome.SAVED;
    }

    static synchronized void fire(Context context, Intent intent) throws IOException, JSONException, ParseException {
        List<Reminder> reminders = read(context);
        int id = intent.getIntExtra("id", 0);
        Reminder reminder = reminders.stream().filter(item -> item.id == id).findFirst().orElse(null);
        if (reminder == null ||
            !reminder.calendar.matchesSlot(intent.getStringExtra("scheduleId"), intent.getStringExtra("time"))) {
            return;
        }

        ZoneId zone = ZoneId.systemDefault();
        Instant now = Instant.now();
        Instant due = Instant.ofEpochMilli(intent.getLongExtra("at", 0));
        LocalDate day = now.atZone(zone).toLocalDate();
        boolean alreadyDelivered = reminder.lastDelivered != null && !day.isAfter(reminder.lastDelivered);
        if (due.isAfter(now) || alreadyDelivered || !due.equals(reminder.calendar.occurrenceOn(day, zone))) {
            arm(context, reminder, now, zone);
            return;
        }

        String openToken = UUID.randomUUID().toString();
        OpeningPersistOutcome opening = persistOpening(
            context, openToken, reminder.calendar.scheduleId, day.toString(), reminder.calendar.time.toString());
        if (opening != OpeningPersistOutcome.SAVED) {
            // Missing consent or a transient SQLite failure must not drop future alarms.
            try {
                arm(context, reminder, now, zone);
            } catch (RuntimeException error) {
                armedExact = null;
                throw error;
            }
            return;
        }

        Reminder delivered = new Reminder(id, reminder.calendar, day);
        reminders.set(reminders.indexOf(reminder), delivered);
        write(context, reminders);
        try {
            arm(context, delivered, now, zone);
        } catch (RuntimeException error) {
            armedExact = null;
            throw error;
        } finally {
            post(context, delivered, openToken);
        }
    }

    private static void post(Context context, Reminder reminder, String openToken) throws ParseException {
        ReminderPostponeActions.ensureRegistered(context);
        NotificationStorage storage = new NotificationStorage(context);
        LocalNotificationManager manager = new LocalNotificationManager(storage, null, context, CapConfig.loadDefault(context));
        manager.createNotificationChannel();
        // The extra is opaque. The occurrence key remains in app-private storage.
        JSObject extra = new JSObject().put("scheduleReminderToken", openToken);
        JSObject notification = ReminderPostponeActions.notificationWithPostponeActions(new JSObject()
            .put("id", reminder.id)
            .put("title", context.getString(R.string.reminder_title))
            .put("body", context.getString(R.string.reminder_body))
            .put("extra", extra));
        manager.schedule(null, Collections.singletonList(LocalNotification.Companion.buildNotificationFromJSObject(notification)));
    }

    private static OpeningPersistOutcome persistOpening(
        Context context, String token, String scheduleId, String date, String time
    ) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return OpeningPersistOutcome.FAILED;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(databaseFile.getPath(), null, SQLiteDatabase.OPEN_READWRITE)) {
            database.beginTransaction();
            try {
                try (Cursor cursor = database.rawQuery(
                    "SELECT 1 FROM consent_state WHERE single_key = 1 AND withdrawn_at IS NULL AND purpose_version = ?",
                    new String[]{PRIVACY_PURPOSE_VERSION}
                )) {
                    if (!cursor.moveToFirst()) return OpeningPersistOutcome.NO_CONSENT;
                }
                database.delete("reminder_openings", "schedule_id = ? AND planned_time = ?", new String[]{scheduleId, time});
                ContentValues row = new ContentValues();
                row.put("token", token);
                row.put("schedule_id", scheduleId);
                row.put("planned_date", date);
                row.put("planned_time", time);
                if (database.insertWithOnConflict("reminder_openings", null, row, SQLiteDatabase.CONFLICT_REPLACE) < 0) {
                    return OpeningPersistOutcome.FAILED;
                }
                database.setTransactionSuccessful();
                return OpeningPersistOutcome.SAVED;
            } finally {
                database.endTransaction();
            }
        } catch (RuntimeException error) {
            return OpeningPersistOutcome.FAILED;
        }
    }

    private static void deleteOpenings(Context context, String scheduleId, String time) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(databaseFile.getPath(), null, SQLiteDatabase.OPEN_READWRITE)) {
            database.delete("reminder_openings", "schedule_id = ? AND planned_time = ?", new String[]{scheduleId, time});
        } catch (RuntimeException ignored) {
            // A missing mapping makes the app fall back to its neutral daily panel.
        }
    }

    private static void rearm(Context context, List<Reminder> reminders) throws IOException, JSONException {
        armedExact = null;
        Instant now = Instant.now();
        ZoneId zone = ZoneId.systemDefault();
        for (Reminder reminder : reminders) arm(context, reminder, now, zone);
        removeFinished(context, reminders, now, zone);
        armedExact = canUseExactAlarms(context);
    }

    private static void removeFinished(Context context, List<Reminder> reminders, Instant now, ZoneId zone)
        throws IOException, JSONException {
        Set<Integer> visible = new HashSet<>();
        for (StatusBarNotification notification : context.getSystemService(NotificationManager.class).getActiveNotifications()) {
            visible.add(notification.getId());
        }
        boolean changed = false;
        Iterator<Reminder> iterator = reminders.iterator();
        while (iterator.hasNext()) {
            Reminder reminder = iterator.next();
            if (visible.contains(reminder.id) || reminder.calendar.nextAfter(now, zone, reminder.lastDelivered) != null ||
                operation(context, reminder.id, PendingIntent.FLAG_NO_CREATE) != null) continue;
            deleteOpenings(context, reminder.calendar.scheduleId, reminder.calendar.time.toString());
            iterator.remove();
            changed = true;
        }
        if (changed) write(context, reminders);
    }

    private static Reminder findSlot(List<Reminder> reminders, String scheduleId, String time) {
        return reminders.stream().filter(item -> item.calendar.matchesSlot(scheduleId, time)).findFirst().orElse(null);
    }

    private static int allocateId(List<Reminder> reminders) {
        Set<Integer> ids = new HashSet<>();
        for (Reminder reminder : reminders) ids.add(reminder.id);
        int id = -2;
        while (ids.contains(id)) id--;
        return id;
    }

    private static void arm(Context context, Reminder reminder, Instant now, ZoneId zone) {
        Instant next = reminder.calendar.nextAfter(now, zone, reminder.lastDelivered);
        if (next == null) {
            disarm(context, reminder.id);
            return;
        }
        LocalDate day = next.atZone(zone).toLocalDate();
        Instant postponed = ReminderPostponementsDb.activePostponedUntilAt(
            context,
            reminder.calendar.scheduleId,
            day.toString(),
            reminder.calendar.time.toString(),
            now);
        if (postponed != null) {
            disarm(context, reminder.id);
            return;
        }
        long at = next.toEpochMilli();
        Intent intent = alarmIntent(context)
            .putExtra("id", reminder.id)
            .putExtra("scheduleId", reminder.calendar.scheduleId)
            .putExtra("time", reminder.calendar.time.toString())
            .putExtra("at", at);
        PendingIntent operation = PendingIntent.getBroadcast(
            context, reminder.id, intent, PendingIntent.FLAG_CANCEL_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        if (canUseExactAlarms(context)) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, operation);
                return;
            } catch (SecurityException error) {
                // Access can be revoked between checking and setting the alarm.
            }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, operation);
    }

    private static Intent alarmIntent(Context context) {
        return new Intent(context, ScheduleReminderReceiver.class).setAction(ACTION_FIRE);
    }

    private static PendingIntent operation(Context context, int id, int flags) {
        return PendingIntent.getBroadcast(context, id, alarmIntent(context), flags | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void disarm(Context context, int id) {
        PendingIntent pending = operation(context, id, PendingIntent.FLAG_NO_CREATE);
        if (pending != null) {
            context.getSystemService(AlarmManager.class).cancel(pending);
            pending.cancel();
        }
    }

    private static void clearVisible(Context context, int id) {
        context.getSystemService(NotificationManager.class).cancel(id);
    }

    private static AtomicFile storage(Context context) {
        return new AtomicFile(new File(context.getNoBackupFilesDir(), "schedule-reminders.json"));
    }

    private static List<Reminder> read(Context context) throws IOException, JSONException {
        List<Reminder> reminders = new ArrayList<>();
        JSONArray saved;
        try {
            saved = new JSONArray(new String(storage(context).readFully(), StandardCharsets.UTF_8));
        } catch (FileNotFoundException error) {
            return reminders;
        }
        for (int index = 0; index < saved.length(); index++) {
            JSONObject row = saved.getJSONObject(index);
            String delivered = row.optString("lastDelivered", "");
            reminders.add(new Reminder(row.getInt("id"), new ReminderCalendar(row.getJSONObject("calendar")),
                delivered.isEmpty() ? null : LocalDate.parse(delivered)));
        }
        return reminders;
    }

    private static void write(Context context, List<Reminder> reminders) throws IOException, JSONException {
        JSONArray saved = new JSONArray();
        for (Reminder reminder : reminders) {
            JSONObject row = new JSONObject()
                .put("id", reminder.id)
                .put("calendar", reminder.calendar.toJson());
            if (reminder.lastDelivered != null) row.put("lastDelivered", reminder.lastDelivered.toString());
            saved.put(row);
        }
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
}
