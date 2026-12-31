package com.kerem.kosulab;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Koşu saatindeki havanın kademesi ve ona göre ne yapılacağı (saf: ağ ve Android yok, testi: HavaPingTest).
 * Sınırlar app/ekip/hava-kademe.js ile aynıdır, biri değişirse öteki de değişir. Kirli hava ayrı servisten geldiği için burada bakılmaz.
 * Cümle yazmaz: uygulamanın hazırladıklarından seçer, yalnız {derece} ve {hamle} yerine sayıyı koyar.
 */
final class HavaPing {
    static final long HR = 3600000L;
    static final String[] SIRA = { "firtina", "donanyagmur", "sicak", "soguk", "ruzgar", "kirli", "buz", "yagmur", "kar", "sis" };

    /** Kademe 0: söylenecek hava yok. tur boşsa k 0'dır. */
    static final class Hava { String tur = ""; int k; double sicak = -99, soguk = 99, hamle; String ad() { return k == 0 ? "" : tur + k; } }

    private static double say(JSONObject h, String ad, int i) { JSONArray a = h.optJSONArray(ad); return a == null ? Double.NaN : a.optDouble(i, Double.NaN); }

    private static void koy(int[] o, String t, int k) { for (int i = 0; i < SIRA.length; i++) if (SIRA[i].equals(t)) o[i] = Math.max(o[i], k); }

    private static int[] tur(JSONObject h, int i) {
        int[] o = new int[SIRA.length];
        int c = (int) say(h, "weather_code", i);
        double temp = say(h, "temperature_2m", i), feel = say(h, "apparent_temperature", i), mm = say(h, "precipitation", i), rain = say(h, "precipitation_probability", i), p12 = 0;
        if (Double.isNaN(feel)) feel = temp;
        for (int j = Math.max(0, i - 11); j <= i; j++) { double x = say(h, "precipitation", j); if (!Double.isNaN(x)) p12 += x; }
        if (c >= 95) koy(o, "firtina", 3);
        if (c == 56 || c == 57 || c == 66 || c == 67) koy(o, "donanyagmur", 3);
        if (mm > 7.6 || c == 65 || c == 82) koy(o, "yagmur", 2); else if (rain >= 60 && (mm > 2.5 || c == 63 || c == 81)) koy(o, "yagmur", 1);
        if (c == 73 || c == 75 || c == 86) koy(o, "kar", 2); else if (c == 71 || c == 77 || c == 85) koy(o, "kar", 1);
        if (temp <= 0 && p12 > 0) koy(o, "buz", 2);
        if (temp <= -20 || feel <= -27) koy(o, "soguk", 3); else if (feel <= -10) koy(o, "soguk", 1);
        if (feel >= 35) koy(o, "sicak", 3); else if (feel >= 28) koy(o, "sicak", 2);
        if (say(h, "wind_speed_10m", i) >= 62) koy(o, "ruzgar", 3); else if (say(h, "wind_gusts_10m", i) >= 50) koy(o, "ruzgar", 2);
        if ((c == 45 || c == 48) && say(h, "is_day", i) == 0) koy(o, "sis", 1);
        return o;
    }

    /** h: Open-Meteo "hourly" (timeformat=unixtime). t0, t1: koşunun başı ve beklenen sonu (ms). Pencerede tahmin ya da yağış miktarı yoksa null: bilinmeyen hava için söz yoktur. */
    static Hava kademe(JSONObject h, long t0, long t1) throws JSONException {
        JSONArray T = h.getJSONArray("time");
        int[] o = new int[SIRA.length];
        Hava v = new Hava();
        boolean var = false;
        for (int i = 0; i < T.length(); i++) {
            long t = T.getLong(i) * 1000;
            if (t + HR / 2 > t0 && t - HR / 2 < t1) {
                if (Double.isNaN(say(h, "precipitation", i)) || Double.isNaN(say(h, "temperature_2m", i))) return null;
                var = true;
                int[] x = tur(h, i);
                for (int j = 0; j < o.length; j++) o[j] = Math.max(o[j], x[j]);
                double f = say(h, "apparent_temperature", i), g = say(h, "wind_gusts_10m", i);
                if (Double.isNaN(f)) f = say(h, "temperature_2m", i);
                v.sicak = Math.max(v.sicak, f); v.soguk = Math.min(v.soguk, f);
                if (!Double.isNaN(g)) v.hamle = Math.max(v.hamle, g);
            } else if (t >= t0 - HR - 60000 && t <= t1 + HR + 60000) o[0] = Math.max(o[0], tur(h, i)[0]); // gök gürültüsünde bir saat önce ve sonra da
        }
        if (!var) return null;
        for (int j = 0; j < o.length; j++) if (o[j] > v.k) { v.k = o[j]; v.tur = SIRA[j]; }
        return v;
    }

    /** Şimdi bakılacak mı: koşudan üç saat önce (3) ya da bir saat önce (1); değilse 0. Gece bildirim yoktur. */
    static int sira(long now, long at, int saat) {
        double kala = (at - now) / (double) HR;
        if (saat < 7 || saat >= 23) return 0;
        return kala <= 3.25 && kala > 1.5 ? 3 : kala <= 1.25 && kala > 0.2 ? 1 : 0;
    }

    /** eski: bilinen kademe ("yagmur1" gibi, yoksa ""). Dönen: "yeni" bildirim göster, "iyi" düzeldi, "" bir şey yapma. */
    static String ne(String eski, Hava v, JSONObject metin) {
        String ad = v.ad();
        if (ad.equals(eski)) return "";
        int ek = eski.isEmpty() ? 0 : eski.charAt(eski.length() - 1) - '0';
        String et = eski.isEmpty() ? "" : eski.substring(0, eski.length() - 1);
        if (et.equals("kirli") && v.k <= ek) return ""; // havanın temizlendiği buradan görülmez
        if (v.k > 0 && et.equals(v.tur) && v.k < ek && ek < 3) return ""; // aynı hava biraz hafifledi
        if (v.k > 0 && metin.has(ad)) return "yeni";
        return ek > 0 ? "iyi" : "";
    }

    static String doldur(String s, Hava v) {
        long c = Math.round(v.tur.equals("soguk") ? v.soguk : v.sicak);
        return s.replace("{derece}", (c < 0 ? "eksi " : "") + Math.abs(c) + " derece").replace("{hamle}", String.valueOf(Math.round(v.hamle)));
    }
}
