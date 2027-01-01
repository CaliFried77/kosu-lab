package com.kerem.kosulab;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Intervals.icu'dan ve Strava'dan gelen koşu listesinden antrenörün mesajını seçer (saf: ağ ve Android yok, testi: KosuJobTest).
 * Cümleler COACH.runPings'ten hazır gelir; burada yalnız tür seçilir, {km} ve {hr} yazılır. Böylece metin OTA ile değişebilir.
 */
final class KosuPing {
    /** Mesaj yoksa title null; seen her durumda ilerler. later: gece yarısından sonra eski koşu, sabaha bırakıldı. */
    String title, body;
    LocalDate day;
    /** seen: son koşunun bitişi; öteki hesaptaki kaydı birkaç saniye geç başlasa da bunun içinde kalır. last: son koşunun başlangıcı. */
    long seen, last;
    boolean later;

    static final long DAY = 86400;

    static LocalDate dayOf(String startLocal) {
        return LocalDateTime.parse(startLocal.replace("Z", "")).minusHours(4).toLocalDate(); // antrenman günü 04:00'te değişir
    }

    static long bas(JSONObject a) throws JSONException { return java.time.Instant.parse(a.getString("start_date")).getEpochSecond(); }

    /** data.js ayniKosu ile aynı kural: kayıtların yarısından çoğu üst üste biniyorsa ya da başlangıç ±5 dk ve mesafe ±%3 (en az 200 m) ise aynı koşudur. */
    static boolean ayni(JSONObject a, JSONObject b) throws JSONException {
        long s = bas(a), t = bas(b), x = a.optLong("moving_time"), y = b.optLong("moving_time");
        double d = a.optDouble("distance", 0), e = b.optDouble("distance", 0);
        return x > 0 && y > 0 && Math.min(s + x, t + y) - Math.max(s, t) > Math.min(x, y) / 2.0 || Math.abs(s - t) <= 300 && Math.abs(d - e) <= Math.max(200, 0.03 * e);
    }

    /** yeni'deki koşuları L'ye ekler; L'de zaten olan koşunun öteki kaydı atlanır, kilometresi iki kez sayılmaz. */
    static void kat(JSONArray L, JSONArray yeni) throws JSONException {
        for (int i = 0; i < yeni.length(); i++) {
            JSONObject a = yeni.getJSONObject(i);
            if (!kosu(a)) continue;
            boolean var = false;
            for (int q = 0; q < L.length() && !var; q++) var = ayni(L.getJSONObject(q), a);
            if (!var) L.put(a);
        }
    }

    static boolean kosu(JSONObject a) { String t = a.optString("sport_type"); return t.equals("Run") || t.equals("TrailRun") || t.equals("VirtualRun"); }

    /** Intervals.icu kaydı → Strava'nın alan adları. Strava'dan aktarılmış kayıtta tür ve mesafe yoktur (Intervals.icu vermez), atlanır. */
    static JSONArray icudan(JSONArray acts) throws JSONException {
        JSONArray out = new JSONArray();
        for (int i = 0; i < acts.length(); i++) {
            JSONObject a = acts.getJSONObject(i);
            String yerel = a.optString("start_date_local").replace("Z", ""), utc = a.optString("start_date");
            if (yerel.isEmpty() || a.optDouble("distance", 0) <= 0 || a.optDouble("moving_time", 0) <= 0) continue;
            if (!utc.endsWith("Z")) utc = LocalDateTime.parse(yerel).atZone(java.time.ZoneId.systemDefault()).toInstant().toString();
            JSONObject o = new JSONObject().put("sport_type", a.optString("type")).put("start_date", utc).put("start_date_local", yerel).put("distance", a.getDouble("distance")).put("moving_time", a.getDouble("moving_time"));
            o.put("elapsed_time", a.optDouble("elapsed_time", a.getDouble("moving_time")));
            if (a.optDouble("average_heartrate", 0) > 0) o.put("average_heartrate", a.getDouble("average_heartrate"));
            out.put(o);
        }
        return out;
    }

    static KosuPing of(JSONArray acts, JSONObject say, long seen, long now, int hour) throws JSONException {
        KosuPing out = new KosuPing();
        out.seen = seen;
        double dist = 0, hrSum = 0, hrTime = 0;
        long end = 0;
        for (int i = 0; i < acts.length(); i++) {
            JSONObject a = acts.getJSONObject(i);
            if (!kosu(a)) continue;
            long t = bas(a);
            if (t < seen) continue;
            LocalDate d = dayOf(a.getString("start_date_local"));
            if (out.day == null || d.isAfter(out.day)) { out.day = d; dist = hrSum = hrTime = 0; end = 0; }
            if (d.isBefore(out.day)) continue;
            // aynı günün parçaları (kaydı bitirip yeniden başlatmak) tek koşu sayılır
            double time = a.optDouble("moving_time", 0), hr = a.optDouble("average_heartrate", 0);
            dist += a.optDouble("distance", 0) / 1000;
            if (hr > 0) { hrSum += hr * time; hrTime += time; }
            end = Math.max(end, t + a.optLong("elapsed_time", (long) time));
            out.last = Math.max(out.last, t);
            out.seen = Math.max(out.seen, t + Math.max(1, (long) time));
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
