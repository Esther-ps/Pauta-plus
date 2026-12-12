package plus.pauta.app;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import java.io.File;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

final class ReminderPostponementsDb {
    // Keep in sync with PRIVACY_PURPOSE_VERSION in the TypeScript client.
    private static final String PRIVACY_PURPOSE_VERSION = "privacy-v2";

    static final class Occurrence {
        final String scheduleId;
        final String plannedDate;
        final String plannedTime;

        Occurrence(String scheduleId, String plannedDate, String plannedTime) {
            this.scheduleId = scheduleId;
            this.plannedDate = plannedDate;
            this.plannedTime = plannedTime;
        }
    }

    private ReminderPostponementsDb() {}

    static Optional<Occurrence> findOccurrenceByToken(Context context, String token) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists() || token == null || token.isEmpty()) return Optional.empty();
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(
            databaseFile.getPath(), null, SQLiteDatabase.OPEN_READONLY);
            Cursor cursor = database.rawQuery(
                "SELECT schedule_id, planned_date, planned_time FROM reminder_openings WHERE token = ?;",
                new String[]{token}
            )) {
            if (!cursor.moveToFirst()) return Optional.empty();
            return Optional.of(new Occurrence(
                cursor.getString(0), cursor.getString(1), cursor.getString(2)));
        } catch (RuntimeException error) {
            return Optional.empty();
        }
    }

    static boolean savePostponement(
        Context context, String scheduleId, String plannedDate, String plannedTime, String postponedUntil
    ) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return false;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(
            databaseFile.getPath(), null, SQLiteDatabase.OPEN_READWRITE)) {
            database.beginTransaction();
            try {
                try (Cursor cursor = database.rawQuery(
                    "SELECT 1 FROM consent_state WHERE single_key = 1 AND withdrawn_at IS NULL AND purpose_version = ?",
                    new String[]{PRIVACY_PURPOSE_VERSION}
                )) {
                    if (!cursor.moveToFirst()) return false;
                }
                ContentValues row = new ContentValues();
                row.put("schedule_id", scheduleId);
                row.put("planned_date", plannedDate);
                row.put("planned_time", plannedTime);
                row.put("postponed_until", postponedUntil);
                if (database.insertWithOnConflict(
                    "reminder_postponements", null, row, SQLiteDatabase.CONFLICT_REPLACE) < 0) {
                    return false;
                }
                database.setTransactionSuccessful();
                return true;
            } finally {
                database.endTransaction();
            }
        } catch (RuntimeException error) {
            return false;
        }
    }

    static boolean deletePostponement(Context context, String scheduleId, String plannedDate, String plannedTime) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return false;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(
            databaseFile.getPath(), null, SQLiteDatabase.OPEN_READWRITE)) {
            database.delete(
                "reminder_postponements",
                "schedule_id = ? AND planned_date = ? AND planned_time = ?;",
                new String[]{scheduleId, plannedDate, plannedTime});
            return true;
        } catch (RuntimeException error) {
            return false;
        }
    }

    static Instant plannedOccurrenceInstant(String plannedDate, String plannedTime, ZoneId zone) {
        LocalDate date = LocalDate.parse(plannedDate);
        LocalTime time = LocalTime.parse(plannedTime);
        return ZonedDateTime.of(date, time, zone).toInstant();
    }

    static String computePostponedUntil(
        Context context,
        String scheduleId,
        String plannedDate,
        String plannedTime,
        int intervalMinutes
    ) {
        Instant now = Instant.now();
        Instant candidate = now.plus(intervalMinutes, ChronoUnit.MINUTES);
        Instant planned = readPlannedAtInstant(context, scheduleId, plannedDate, plannedTime);
        if (planned == null) {
            planned = plannedOccurrenceInstant(plannedDate, plannedTime, ZoneId.systemDefault());
        }
        Instant chosen = candidate.isBefore(planned) ? planned : candidate;
        return chosen.toString();
    }

    private static Instant readPlannedAtInstant(
        Context context, String scheduleId, String plannedDate, String plannedTime
    ) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return null;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(
            databaseFile.getPath(), null, SQLiteDatabase.OPEN_READONLY);
            Cursor cursor = database.rawQuery(
                "SELECT planned_at FROM intakes WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;",
                new String[]{scheduleId, plannedDate, plannedTime}
            )) {
            if (!cursor.moveToFirst()) return null;
            return Instant.parse(cursor.getString(0));
        } catch (RuntimeException error) {
            return null;
        }
    }

    static boolean isEligibleForPostponement(
        Context context, String scheduleId, String plannedDate, String plannedTime
    ) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return false;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(
            databaseFile.getPath(), null, SQLiteDatabase.OPEN_READONLY);
            Cursor cursor = database.rawQuery(
                "SELECT i.status, s.status, p.active FROM intakes i "
                    + "INNER JOIN schedules s ON s.id = i.schedule_id "
                    + "INNER JOIN products p ON p.id = s.product_id "
                    + "WHERE i.schedule_id = ? AND i.planned_date = ? AND i.planned_time = ?;",
                new String[]{scheduleId, plannedDate, plannedTime}
            )) {
            if (!cursor.moveToFirst()) return false;
            return "pending".equals(cursor.getString(0))
                && "active".equals(cursor.getString(1))
                && cursor.getInt(2) == 1;
        } catch (RuntimeException error) {
            return false;
        }
    }

    static Instant activePostponedUntilAt(
        Context context, String scheduleId, String plannedDate, String plannedTime, Instant now
    ) {
        File databaseFile = context.getDatabasePath("pautaSQLite.db");
        if (!databaseFile.exists()) return null;
        try (SQLiteDatabase database = SQLiteDatabase.openDatabase(
            databaseFile.getPath(), null, SQLiteDatabase.OPEN_READONLY);
            Cursor cursor = database.rawQuery(
                "SELECT postponed_until FROM reminder_postponements "
                    + "WHERE schedule_id = ? AND planned_date = ? AND planned_time = ?;",
                new String[]{scheduleId, plannedDate, plannedTime}
            )) {
            if (!cursor.moveToFirst()) return null;
            Instant until = Instant.parse(cursor.getString(0));
            return until.isAfter(now) ? until : null;
        } catch (RuntimeException error) {
            return null;
        }
    }
}