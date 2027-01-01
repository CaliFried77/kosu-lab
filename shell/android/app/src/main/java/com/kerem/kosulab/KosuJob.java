package com.kerem.kosulab;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Base64;
import org.json.JSONArray;
import org.json.JSONObject;

/** Uygulama kapalıyken Intervals.icu'da ve Strava'da (hangisi bağlıysa) yeni koşu var mı diye bakar; varsa antrenörün mesajını bildirim olarak gösterir. Koşu gününde havaya da bakar. */
public class KosuJob extends JobService {
    static final String PREFS = "kl_kosu", CHANNEL = "kau_antrenor_v1";
    static final int JOB = 4100, NOTE = 4101, HAVA = 4102;
    static String api = "https://www.strava.com", icu = "https://intervals.icu", meteo = "https://api.open-meteo.com"; // testte yerel sunucu
    static final long EVERY = 20 * 60 * 1000L;

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, MODE_PRIVATE); }

    static void schedule(Context c, boolean on) {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        if (!on) { js.cancel(JOB); return; }
        if (js.getPendingJob(JOB) != null) return; // yeniden kurmak bekleme süresini sıfırlar
        js.schedule(new JobInfo.Builder(JOB, new ComponentName(c, KosuJob.class)).setPeriodic(EVERY).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            try { hava(this, System.currentTimeMillis()); } catch (Exception e) { Log.w("KosuJob", "hava: " + e.getMessage()); } // internet yoksa eski bildirim kalır
            try { check(this); } catch (Exception e) { Log.w("KosuJob", String.valueOf(e.getMessage())); } // sonraki turda yeniden dener
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return false; }

    /** Uygulamanın aldığı ya da burada haberi verilen son koşunun bitişi (sn). son: uygulamadaki son koşu; after: eski APK'ların yalnız Strava için kullandığı alan. */
    static long gorulen(SharedPreferences s) { return Math.max(uygulamada(s), s.getLong("seen", 0)); }

    static long uygulamada(SharedPreferences s) { return Math.max(s.getLong("after", 0), s.getLong("son", 0)); }

    /** Kilitli: Android yarıda kesip yeniden başlattığı görevde iki kontrol üst üste binip aynı koşuyu iki kez haber vermesin. */
    static synchronized void check(Context c) throws Exception {
        SharedPreferences s = prefs(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        String say = s.getString("say", "");
        if (!s.getBoolean("on", false) || say.isEmpty() || !nm.areNotificationsEnabled()) return;
        long now = System.currentTimeMillis() / 1000, seen = gorulen(s);
        if (seen == 0) return;
        // Koşu iki hesaba da düşebilir ve biri geç kalabilir: ikisi de okunur, aynı koşu tek sayılır. Biri yanıt vermezse öteki yeter.
        JSONArray acts = new JSONArray();
        Exception hata = null;
        boolean okundu = false;
        if (!s.getString("icuKey", "").isEmpty()) try { KosuPing.kat(acts, icuListe(s, seen, now)); okundu = true; } catch (Exception e) { hata = e; }
        if (!s.getString("refresh", "").isEmpty() || !s.getString("access", "").isEmpty()) try { KosuPing.kat(acts, new JSONArray(http(api + "/api/v3/athlete/activities?per_page=20&after=" + seen, null, "Bearer " + token(s, now)))); okundu = true; } catch (Exception e) { hata = e; }
        if (!okundu) { if (hata != null) throw hata; return; }
        JSONObject sj = new JSONObject(say);
        KosuPing k = KosuPing.of(acts, sj, seen, now, LocalDateTime.now().getHour());
        if (k.title != null && uygulamada(s) > k.last) return; // bu arada uygulama açılıp koşuyu almış: mesaja gerek yok
        if (k.seen > seen) s.edit().putLong("seen", k.seen).commit(); // bildirimden önce yazılır: görev arada kapatılırsa ikinci kez gelmesin
        if (k.title == null) return;
        show(c, nm, NOTE, k.title, k.body);
        cancelStale(c, sj.optJSONArray("pings"), k.day, now);
    }

    /** Intervals.icu'daki son koşular. Bir günden eski koşu zaten haber verilmediği için en çok iki gün geriye bakılır. */
    static JSONArray icuListe(SharedPreferences s, long seen, long now) throws Exception {
        String id = s.getString("icuId", "").replaceFirst("^[iI]", "");
        LocalDate bas = Instant.ofEpochSecond(Math.max(seen, now - 2 * KosuPing.DAY)).atZone(ZoneId.systemDefault()).toLocalDate(), son = Instant.ofEpochSecond(now).atZone(ZoneId.systemDefault()).toLocalDate().plusDays(1);
        String anahtar = Base64.getEncoder().encodeToString(("API_KEY:" + s.getString("icuKey", "")).getBytes(StandardCharsets.UTF_8));
        return KosuPing.icudan(new JSONArray(http(icu + "/api/v1/athlete/" + (id.isEmpty() || id.equals("0") ? "0" : "i" + id) + "/activities?oldest=" + bas + "&newest=" + son, null, "Basic " + anahtar)));
    }

    /**
     * Koşu gününde, koşudan üç ve bir saat önce havaya yeniden bakar (günde en çok iki istek). Tahmin yeni bir kademeye geçtiyse uygulamanın
     * hazırladığı cümleyi gösterir, düzeldiyse hava bildirimini siler ve olağan hatırlatmayı yerine koyar. say.hava: COACH.eir.havaHazir.
     */
    static void hava(Context c, long now) throws Exception {
        SharedPreferences s = prefs(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        String say = s.getString("say", "");
        if (!s.getBoolean("on", false) || say.isEmpty() || !nm.areNotificationsEnabled()) return;
        JSONObject sj = new JSONObject(say);
        JSONArray L = sj.optJSONArray("hava");
        for (int i = 0; L != null && i < L.length(); i++) {
            JSONObject h = L.getJSONObject(i);
            long at = h.getLong("at");
            int sira = HavaPing.sira(now, at, LocalDateTime.ofInstant(Instant.ofEpochMilli(now), ZoneId.systemDefault()).getHour());
            if (sira == 0 || gorulen(s) * 1000 >= h.getLong("gun")) continue; // koştuysa bakmaz
            String key = at + ":", bakti = s.getString("havaBak", "");
            if (bakti.startsWith(key) && (bakti.endsWith("1") || sira == 3)) continue;
            s.edit().putString("havaBak", key + sira).commit(); // istek başarısız olsa da sayılır
            String[] yer = h.getString("yer").split(",");
            JSONObject j = new JSONObject(http(meteo + "/v1/forecast?latitude=" + yer[0] + "&longitude=" + yer[1]
                + "&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,is_day&wind_speed_unit=kmh&timeformat=unixtime&timezone=UTC&forecast_days=2&past_days=1", null, null));
            HavaPing.Hava v = HavaPing.kademe(j.getJSONObject("hourly"), at, h.getLong("bit"));
            if (v == null) return;
            String eski = s.getString("havaK", "").startsWith(key) ? s.getString("havaK", "").substring(key.length()) : h.optString("k", "");
            JSONObject t = h.getJSONObject("t");
            String ne = HavaPing.ne(eski, v, t);
            if (ne.isEmpty()) return;
            s.edit().putString("havaK", key + (ne.equals("yeni") ? v.ad() : "")).commit();
            JSONArray ids = h.getJSONArray(v.k == 3 && ne.equals("yeni") ? "hep" : "once"); // tehlikede o günün akşam sorusu da gelmez
            JSONArray iyi = h.optJSONArray("iyi");
            if (ne.equals("iyi")) nm.cancel(HAVA);
            if (ne.equals("yeni") || iyi != null) for (int q = 0; q < ids.length(); q++) { cancelAlarm(c, ids.getInt(q)); nm.cancel(ids.getInt(q)); }
            JSONArray m = ne.equals("yeni") ? t.getJSONArray(v.ad()) : iyi;
            if (m != null) show(c, nm, HAVA, m.getString(0), HavaPing.doldur(m.getString(1), v));
            return;
        }
    }

    static String token(SharedPreferences s, long now) throws Exception {
        if (now < s.getLong("exp", 0) - 120) return s.getString("access", "");
        JSONObject q = new JSONObject().put("client_id", s.getString("id", "")).put("client_secret", s.getString("secret", ""))
            .put("grant_type", "refresh_token").put("refresh_token", s.getString("refresh", ""));
        JSONObject j = new JSONObject(http(api + "/oauth/token", q.toString(), null));
        // uygulama açılınca KosuPlugin.get ile bu yeni anahtarı devralır
        s.edit().putString("access", j.getString("access_token")).putString("refresh", j.getString("refresh_token")).putLong("exp", j.getLong("expires_at")).commit();
        return j.getString("access_token");
    }

    static String http(String url, String post, String yetki) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(15000);
            if (yetki != null) h.setRequestProperty("Authorization", yetki);
            if (post != null) {
                h.setDoOutput(true);
                h.setRequestProperty("Content-Type", "application/json");
                try (OutputStream o = h.getOutputStream()) { o.write(post.getBytes(StandardCharsets.UTF_8)); }
            }
            if (h.getResponseCode() != 200) throw new IOException((url.contains("/v1/forecast") ? "Hava " : url.startsWith(icu + "/api/v1/athlete") ? "Intervals.icu " : "Strava ") + h.getResponseCode());
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            try (InputStream in = h.getInputStream()) { for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n); }
            return b.toString("UTF-8");
        } finally { h.disconnect(); }
    }

    static void show(Context c, NotificationManager nm, int id, String title, String body) {
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Antrenör", NotificationManager.IMPORTANCE_HIGH); // uygulama kurduysa olduğu gibi kalır
        nm.createNotificationChannel(ch);
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("kosulab://antrenor"), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        nm.notify(id, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat_kosu).setColor(0xFFF2B056).setContentTitle(title).setContentText(body)
            .setStyle(new Notification.BigTextStyle().bigText(body)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
    }

    /** Koşu geldi: o günün "koşu var" hatırlatması ve ertesi günün "nasıl geçti" sorusu artık gereksiz (LocalNotifications eklentisinin alarmları). */
    static void cancelStale(Context c, JSONArray pings, LocalDate day, long now) throws Exception {
        for (int i = 0; pings != null && i < pings.length(); i++) {
            JSONObject p = pings.getJSONObject(i);
            long at = p.getLong("at") / 1000;
            LocalDate d = LocalDateTime.ofInstant(Instant.ofEpochSecond(at), ZoneId.systemDefault()).minusHours(4).toLocalDate();
            if (at < now || !(p.getString("k").equals("run") ? d.equals(day) : p.getString("k").equals("ask") && d.equals(day.plusDays(1)))) continue;
            cancelAlarm(c, p.getInt("id"));
        }
    }

    static void cancelAlarm(Context c, int id) {
        Intent it = new Intent(c, com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher.class);
        PendingIntent pi = PendingIntent.getBroadcast(c, id, it, PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)); // eklentinin kendi iptaliyle aynı eşleşme
        if (pi != null) c.getSystemService(AlarmManager.class).cancel(pi);
    }
}
