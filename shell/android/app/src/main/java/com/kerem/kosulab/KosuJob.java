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
import org.json.JSONArray;
import org.json.JSONObject;

/** Uygulama kapalıyken Strava'da yeni koşu var mı diye bakar; varsa antrenörün mesajını bildirim olarak gösterir. */
public class KosuJob extends JobService {
    static final String PREFS = "kl_kosu", CHANNEL = "kau_antrenor_v1";
    static final int JOB = 4100, NOTE = 4101;
    static String api = "https://www.strava.com"; // testte yerel sunucu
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
            try { check(this); } catch (Exception e) { Log.w("KosuJob", String.valueOf(e.getMessage())); } // sonraki turda yeniden dener
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return false; }

    static void check(Context c) throws Exception {
        SharedPreferences s = prefs(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        String say = s.getString("say", "");
        if (!s.getBoolean("on", false) || say.isEmpty() || !nm.areNotificationsEnabled()) return;
        long now = System.currentTimeMillis() / 1000, seen = Math.max(s.getLong("after", 0), s.getLong("seen", 0));
        if (seen == 0) return;
        JSONArray acts = new JSONArray(http(api + "/api/v3/athlete/activities?per_page=20&after=" + seen, null, token(s, now)));
        JSONObject sj = new JSONObject(say);
        KosuPing k = KosuPing.of(acts, sj, seen, now, LocalDateTime.now().getHour());
        if (k.title != null) {
            // bu arada uygulama açılıp koşuyu almış olabilir: o zaman mesaja gerek yok
            if (s.getLong("after", 0) >= k.seen) return;
            show(c, nm, k);
            cancelStale(c, sj.optJSONArray("pings"), k.day, now);
        }
        if (k.seen > seen) s.edit().putLong("seen", k.seen).apply();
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

    static String http(String url, String post, String bearer) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        try {
            h.setConnectTimeout(15000);
            h.setReadTimeout(15000);
            if (bearer != null) h.setRequestProperty("Authorization", "Bearer " + bearer);
            if (post != null) {
                h.setDoOutput(true);
                h.setRequestProperty("Content-Type", "application/json");
                try (OutputStream o = h.getOutputStream()) { o.write(post.getBytes(StandardCharsets.UTF_8)); }
            }
            if (h.getResponseCode() != 200) throw new IOException("Strava " + h.getResponseCode());
            java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            try (InputStream in = h.getInputStream()) { for (int n; (n = in.read(buf)) > 0; ) b.write(buf, 0, n); }
            return b.toString("UTF-8");
        } finally { h.disconnect(); }
    }

    static void show(Context c, NotificationManager nm, KosuPing k) {
        NotificationChannel ch = new NotificationChannel(CHANNEL, "Antrenör", NotificationManager.IMPORTANCE_HIGH); // uygulama kurduysa olduğu gibi kalır
        nm.createNotificationChannel(ch);
        Intent open = new Intent(Intent.ACTION_VIEW, Uri.parse("kosulab://antrenor"), c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        nm.notify(NOTE, new Notification.Builder(c, CHANNEL).setSmallIcon(R.drawable.ic_stat_kosu).setColor(0xFFC9361E).setContentTitle(k.title).setContentText(k.body)
            .setStyle(new Notification.BigTextStyle().bigText(k.body)).setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(c, NOTE, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
    }

    /** Koşu geldi: o günün "koşu var" hatırlatması ve ertesi günün "nasıl geçti" sorusu artık gereksiz (LocalNotifications eklentisinin alarmları). */
    static void cancelStale(Context c, JSONArray pings, LocalDate day, long now) throws Exception {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        for (int i = 0; pings != null && i < pings.length(); i++) {
            JSONObject p = pings.getJSONObject(i);
            long at = p.getLong("at") / 1000;
            LocalDate d = LocalDateTime.ofInstant(Instant.ofEpochSecond(at), ZoneId.systemDefault()).minusHours(4).toLocalDate();
            if (at < now || !(p.getString("k").equals("run") ? d.equals(day) : p.getString("k").equals("ask") && d.equals(day.plusDays(1)))) continue;
            Intent it = new Intent(c, com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher.class);
            PendingIntent pi = PendingIntent.getBroadcast(c, p.getInt("id"), it, PendingIntent.FLAG_NO_CREATE | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)); // eklentinin kendi iptaliyle aynı eşleşme
            if (pi != null) am.cancel(pi);
        }
    }
}
