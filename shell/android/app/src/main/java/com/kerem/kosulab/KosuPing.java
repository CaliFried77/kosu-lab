package com.kerem.kosulab;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Strava'dan gelen koşu listesinden antrenörün mesajını seçer (saf: ağ ve Android yok, testi: KosuJobTest).
 * Cümleler COACH.runPings'ten hazır gelir; burada yalnız tür seçilir, {km} ve {hr} yazılır. Böylece metin OTA ile değişebilir.
 */
final class KosuPing {
    /** Mesaj yoksa title null; seen her durumda ilerler. later: gece yarısından sonra eski koşu, sabaha bırakıldı. */
    String title, body;
    LocalDate day;
    long seen;
    boolean later;

    static final long DAY = 86400;

    static LocalDate dayOf(String startLocal) {
        return LocalDateTime.parse(startLocal.replace("Z", "")).minusHours(4).toLocalDate(); // antrenman günü 04:00'te değişir
    }

    static KosuPing of(JSONArray acts, JSONObject say, long seen, long now, int hour) throws JSONException {
        KosuPing out = new KosuPing();
        out.seen = seen;
        double dist = 0, hrSum = 0, hrTime = 0;
        long end = 0;
        for (int i = 0; i < acts.length(); i++) {
            JSONObject a = acts.getJSONObject(i);
            String type = a.optString("sport_type");
            if (!type.equals("Run") && !type.equals("TrailRun") && !type.equals("VirtualRun")) continue;
            long t = java.time.Instant.parse(a.getString("start_date")).getEpochSecond();
            if (t <= seen) continue;
            LocalDate d = dayOf(a.getString("start_date_local"));
            if (out.day == null || d.isAfter(out.day)) { out.day = d; dist = hrSum = hrTime = 0; end = 0; }
            if (d.isBefore(out.day)) continue;
            // aynı günün parçaları (kaydı bitirip yeniden başlatmak) tek koşu sayılır
            double time = a.optDouble("moving_time", 0), hr = a.optDouble("average_heartrate", 0);
            dist += a.optDouble("distance", 0) / 1000;
            if (hr > 0) { hrSum += hr * time; hrTime += time; }
            end = Math.max(end, t + a.optLong("elapsed_time", (long) time));
            out.seen = Math.max(out.seen, t);
        }
        if (out.day == null) return out;
        if (hour >= 1 && hour < 8 && now - end > 5400) { out.later = true; out.seen = seen; return out; }
        if (now - end > DAY || dist < 1) return out; // bayat koşu ya da birkaç yüz metrelik kayıt: ses çıkarma
        String kind = say.getJSONObject("days").optString(out.day.toString(), "other");
        long hr = hrTime > 0 ? Math.round(hrSum / hrTime) : 0;
        if (kind.equals("easy") || kind.equals("long")) { if (hr > say.getInt("cap") + 3) kind += "Hot"; }
        JSONObject t = say.getJSONObject("t");
        if (hr == 0 && !kind.equals("rest") || !t.has(kind)) kind = "other";
        String km = String.format(Locale.ROOT, "%.1f", dist).replace(".0", "").replace('.', ',');
        out.title = t.getJSONArray(kind).getString(0).replace("{km}", km);
        out.body = t.getJSONArray(kind).getString(1).replace("{km}", km).replace("{hr}", String.valueOf(hr));
        return out;
    }
}
