package plus.pauta.app;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class ReminderCalendar {
    final String scheduleId;
    final LocalTime time;
    final String frequency;
    final LocalDate startDate;
    final LocalDate endDate;
    final List<Integer> weekdays;

    ReminderCalendar(JSONObject value) throws JSONException {
        scheduleId = value.getString("scheduleId");
        time = LocalTime.parse(value.getString("time"));
        frequency = value.getString("frequency");
        startDate = LocalDate.parse(value.getString("startDate"));
        endDate = value.isNull("endDate") ? null : LocalDate.parse(value.getString("endDate"));
        weekdays = new ArrayList<>();
        JSONArray days = value.getJSONArray("weekdays");
        for (int index = 0; index < days.length(); index++) {
            int day = days.getInt(index);
            if (day < 1 || day > 7 || weekdays.contains(day)) {
                throw new IllegalArgumentException("Invalid weekday");
            }
            weekdays.add(day);
        }
        if (scheduleId.isEmpty() || time.getSecond() != 0 || time.getNano() != 0 ||
            startDate.getYear() < 1 || startDate.getYear() > 9999 ||
            (endDate != null && (endDate.isBefore(startDate) || endDate.getYear() > 9999)) ||
            (!frequency.equals("once") && !frequency.equals("daily") && !frequency.equals("weekly")) ||
            (frequency.equals("weekly") && weekdays.isEmpty())) {
            throw new IllegalArgumentException("Invalid reminder calendar");
        }
    }

    JSONObject toJson() throws JSONException {
        return new JSONObject()
            .put("scheduleId", scheduleId)
            .put("time", time.toString())
            .put("frequency", frequency)
            .put("startDate", startDate.toString())
            .put("endDate", endDate == null ? JSONObject.NULL : endDate.toString())
            .put("weekdays", new JSONArray(weekdays));
    }

    boolean matchesSlot(String otherScheduleId, String otherTime) {
        return scheduleId.equals(otherScheduleId) && time.toString().equals(otherTime);
    }

    Instant nextAfter(Instant now, ZoneId zone, LocalDate lastDelivered) {
        LocalDate day = now.atZone(zone).toLocalDate();
        if (day.isBefore(startDate)) day = startDate;
        if (lastDelivered != null && !day.isAfter(lastDelivered)) day = lastDelivered.plusDays(1);
        LocalDate end = frequency.equals("once") ? startDate : endDate;
        while (day.getYear() <= 9999 && (end == null || !day.isAfter(end))) {
            Instant occurrence = occurrenceOn(day, zone);
            if (occurrence != null && occurrence.isAfter(now)) return occurrence;
            day = day.plusDays(1);
        }
        return null;
    }

    Instant occurrenceOn(LocalDate day, ZoneId zone) {
        LocalDate end = frequency.equals("once") ? startDate : endDate;
        if (day.isBefore(startDate) || (end != null && day.isAfter(end)) ||
            (frequency.equals("weekly") && !weekdays.contains(day.getDayOfWeek().getValue()))) {
            return null;
        }
        LocalDateTime civilTime = day.atTime(time);
        List<ZoneOffset> offsets = zone.getRules().getValidOffsets(civilTime);
        return offsets.isEmpty() ? null : civilTime.toInstant(offsets.get(0));
    }
}
