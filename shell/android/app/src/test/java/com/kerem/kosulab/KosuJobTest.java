package com.kerem.kosulab;

import static org.junit.Assert.*;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobScheduler;
import android.content.Context;
import android.content.Intent;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadow.api.Shadow;
import org.robolectric.shadows.ShadowAlarmManager;
import org.robolectric.shadows.ShadowNotificationManager;
import org.robolectric.shadows.ShadowPendingIntent;

/** Arka plan koşu habercisi: öykünücü olmadan, sahte Strava sunucusuyla uçtan uca. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class KosuJobTest {
    static final String SAY = "{\"cap\":160,\"days\":{\"2026-12-23\":\"easy\",\"2026-12-24\":\"rest\",\"2026-12-27\":\"long\"},\"t\":{\"easy\":[\"{km} km tamam, tam istediğim gibi\",\"Nabız {hr}\"],\"easyHot\":[\"{km} km hızlı\",\"Nabız {hr} olmuş\"],\"long\":[\"{km} uzun\",\"{hr}\"],\"longHot\":[\"{km} uzun hızlı\",\"{hr}\"],\"hard\":[\"Sert {km}\",\"{hr}\"],\"rest\":[\"Koşunu gördüm: {km} km\",\"plansız\"],\"other\":[\"{km} km tamam\",\"Aç\"]}}";

    static JSONObject act(String type, String local, double km, double hr, long sec) throws Exception {
        JSONObject a = new JSONObject().put("sport_type", type).put("start_date_local", local + "Z").put("start_date", LocalDateTime.parse(local).atZone(ZoneId.of("Europe/Istanbul")).toInstant().toString()).put("distance", km * 1000).put("moving_time", sec).put("elapsed_time", sec);
        return hr > 0 ? a.put("average_heartrate", hr) : a;
    }

    static long at(String local) { return LocalDateTime.parse(local).atZone(ZoneId.of("Europe/Istanbul")).toEpochSecond(); }

    static KosuPing ping(String now, long seen, JSONObject... a) throws Exception { return KosuPing.of(new JSONArray(List.of(a)), new JSONObject(SAY), seen, at(now), LocalDateTime.parse(now).getHour()); }

    @Test
    public void metinSecimi() throws Exception {
        long s = at("2026-12-20T00:00:00");
        KosuPing k = ping("2026-12-24T00:05:00", s, act("Run", "2026-12-23T23:00:00", 7.53, 148.2, 3300));
        assertEquals("7,5 km tamam, tam istediğim gibi", k.title);
        assertEquals("Nabız 148", k.body);
        assertEquals("koşunun bitişi", at("2026-12-23T23:55:00"), k.seen); assertEquals(at("2026-12-23T23:00:00"), k.last);
        assertEquals("gece yarısından sonraki koşu önceki güne sayılır", "3 km hızlı", ping("2026-12-24T01:00:00", s, act("Run", "2026-12-24T00:20:00", 3.01, 170, 1200)).title);
        assertEquals("3 atım pay", "5 km tamam, tam istediğim gibi", ping("2026-12-23T20:00:00", s, act("Run", "2026-12-23T19:00:00", 5, 163, 1800)).title);
        assertEquals("nabız yoksa nabızdan söz etmez", "5 km tamam", ping("2026-12-23T20:00:00", s, act("Run", "2026-12-23T19:00:00", 5, 0, 1800)).title);
        assertEquals("Koşunu gördüm: 5 km", ping("2026-12-24T20:00:00", s, act("Run", "2026-12-24T19:00:00", 5, 0, 1800)).title);
        assertEquals("listede olmayan gün", "5 km tamam", ping("2027-01-20T20:00:00", s, act("Run", "2027-01-20T19:00:00", 5, 150, 1800)).title);
        assertEquals("iki parça tek koşu", "7,8 km tamam, tam istediğim gibi", ping("2026-12-23T21:00:00", s, act("Run", "2026-12-23T19:00:00", 7.5, 147, 3300), act("Run", "2026-12-23T20:00:00", 0.3, 176, 100)).title);
    }

    @Test
    public void sessizKaldigiDurumlar() throws Exception {
        long s = at("2026-12-20T00:00:00");
        KosuPing bike = ping("2026-12-23T20:00:00", s, act("Ride", "2026-12-23T19:00:00", 20, 130, 1800));
        assertNull(bike.title); assertEquals(s, bike.seen);
        KosuPing old = ping("2026-12-25T20:00:00", s, act("Run", "2026-12-23T19:00:00", 5, 150, 1800));
        assertNull("bir günden eski koşu", old.title); assertTrue(old.seen > s);
        assertNull("280 metre", ping("2026-12-23T20:00:00", s, act("Run", "2026-12-23T19:00:00", 0.28, 150, 90)).title);
        KosuPing night = ping("2026-12-24T03:00:00", s, act("Run", "2026-12-23T23:00:00", 7.5, 148, 3300));
        assertTrue("gece geç geldi, sabaha kalsın", night.later); assertNull(night.title); assertEquals(s, night.seen);
        assertNotNull("sabah gelir", ping("2026-12-24T08:10:00", s, act("Run", "2026-12-23T23:00:00", 7.5, 148, 3300)).title);
        assertNull("görülen koşu", ping("2026-12-23T20:00:00", at("2026-12-23T19:00:01"), act("Run", "2026-12-23T19:00:00", 5, 150, 1800)).title);
    }

    ServerSocket srv; final List<String> reqs = new ArrayList<>(); String acts = "[]", icu = "[]", hava = "{}"; int code = 200, icuKod = 200;
    Context c; NotificationManager nm;

    @Before
    public void kur() throws Exception {
        c = RuntimeEnvironment.getApplication(); nm = c.getSystemService(NotificationManager.class);
        srv = new ServerSocket(0, 5, InetAddress.getLoopbackAddress());
        new Thread(() -> { while (!srv.isClosed()) try (Socket x = srv.accept()) { serve(x); } catch (Exception e) { if (!srv.isClosed()) throw new RuntimeException(e); } }).start();
        KosuJob.api = KosuJob.icu = KosuJob.meteo = "http://127.0.0.1:" + srv.getLocalPort();
    }

    void serve(Socket x) throws Exception {
        BufferedReader r = new BufferedReader(new InputStreamReader(x.getInputStream(), StandardCharsets.UTF_8));
        String first = r.readLine(), auth = null, l; int len = 0;
        while ((l = r.readLine()) != null && !l.isEmpty()) {
            if (l.toLowerCase().startsWith("authorization: ")) auth = l.substring(15);
            if (l.toLowerCase().startsWith("content-length: ")) len = Integer.parseInt(l.substring(16).trim());
        }
        char[] b = new char[len]; for (int n = 0; n < len; ) n += r.read(b, n, len - n);
        reqs.add(first.replace(" HTTP/1.1", "") + " " + auth + " " + new String(b));
        byte[] o = (first.contains("/oauth/token") ? "{\"access_token\":\"A2\",\"refresh_token\":\"R2\",\"expires_at\":" + (System.currentTimeMillis() / 1000 + 21600) + "}" : first.contains("/v1/forecast") ? hava : first.contains("/api/v1/athlete") ? icu : acts).getBytes(StandardCharsets.UTF_8);
        x.getOutputStream().write(("HTTP/1.1 " + (first.contains("/api/v1/athlete") ? icuKod : code) + " x\r\nConnection: close\r\nContent-Length: " + o.length + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        x.getOutputStream().write(o); x.getOutputStream().flush();
    }

    static ShadowNotificationManager sh(NotificationManager nm) { return Shadow.extract(nm); }

    static ShadowAlarmManager sh(AlarmManager am) { return Shadow.extract(am); }

    @After
    public void kapat() throws Exception { srv.close(); }

    @Test
    public void uctanUca() throws Exception {
        long now = System.currentTimeMillis() / 1000, start = now - 2400;
        LocalDateTime loc = LocalDateTime.ofInstant(Instant.ofEpochSecond(start), ZoneId.systemDefault());
        LocalDate day = loc.minusHours(4).toLocalDate();
        acts = new JSONArray().put(new JSONObject().put("sport_type", "Run").put("start_date", Instant.ofEpochSecond(start).toString()).put("start_date_local", loc + "Z").put("distance", 7530).put("moving_time", 2300).put("elapsed_time", 2300).put("average_heartrate", 148)).toString();
        long ask = day.plusDays(1).atTime(12, 0).atZone(ZoneId.systemDefault()).toEpochSecond() * 1000, later = day.plusDays(3).atTime(12, 0).atZone(ZoneId.systemDefault()).toEpochSecond() * 1000;
        AlarmManager am = c.getSystemService(AlarmManager.class);
        for (int id : new int[] { 100, 101 }) am.set(AlarmManager.RTC, id == 100 ? ask : later, PendingIntent.getBroadcast(c, id, new Intent(c, com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher.class), PendingIntent.FLAG_MUTABLE));
        JSONObject say = new JSONObject(SAY); say.getJSONObject("days").put(day.toString(), "easy");
        say.put("pings", new JSONArray().put(new JSONObject().put("id", 100).put("at", ask).put("k", "ask")).put(new JSONObject().put("id", 101).put("at", later).put("k", "ask")));
        KosuJob.prefs(c).edit().putBoolean("on", true).putString("id", "7").putString("secret", "gizli").putString("access", "A1").putString("refresh", "R1").putLong("exp", now - 10).putLong("after", now - 86400).putString("say", say.toString()).commit();

        KosuJob.check(c);
        assertEquals("önce anahtar yenilenir", 2, reqs.size());
        assertTrue(reqs.get(0).startsWith("POST /oauth/token") && reqs.get(0).contains("\"refresh_token\":\"R1\"") && reqs.get(0).contains("\"client_id\":\"7\""));
        assertTrue(reqs.get(1), reqs.get(1).startsWith("GET /api/v3/athlete/activities?per_page=20&after=" + (now - 86400) + " Bearer A2"));
        assertEquals("R2", KosuJob.prefs(c).getString("refresh", ""));
        assertEquals(1, sh(nm).size());
        Notification n = sh(nm).getNotification(KosuJob.NOTE);
        assertEquals("7,5 km tamam, tam istediğim gibi", n.extras.getString(Notification.EXTRA_TITLE));
        assertEquals("Nabız 148", String.valueOf(n.extras.getCharSequence(Notification.EXTRA_BIG_TEXT)));
        Intent open = ((ShadowPendingIntent) Shadow.extract(n.contentIntent)).getSavedIntent();
        assertEquals("kosulab://antrenor", open.getDataString());
        assertEquals(MainActivity.class.getName(), open.getComponent().getClassName());
        assertEquals(NotificationManager.IMPORTANCE_HIGH, nm.getNotificationChannel(KosuJob.CHANNEL).getImportance());
        assertEquals("yalnız ertesi günün sorusu iptal", 1, sh(am).getScheduledAlarms().size());
        assertEquals(later, sh(am).getScheduledAlarms().get(0).getTriggerAtMs());

        nm.cancelAll(); KosuJob.check(c); // aynı koşu ikinci kez bildirilmez, anahtar yeniden yenilenmez
        assertEquals(3, reqs.size()); assertEquals(0, sh(nm).size());
    }

    @Test
    public void hataVeKapali() throws Exception {
        long now = System.currentTimeMillis() / 1000;
        KosuJob.prefs(c).edit().clear().putBoolean("on", false).putString("access", "A1").putLong("exp", now + 9999).putLong("after", now - 86400).putString("say", SAY).commit();
        KosuJob.check(c); assertEquals("kapalıyken istek yok", 0, reqs.size());
        KosuJob.prefs(c).edit().putBoolean("on", true).commit(); code = 429;
        try { KosuJob.check(c); fail(); } catch (java.io.IOException e) { assertEquals("Strava 429", e.getMessage()); }
        assertEquals(0, KosuJob.prefs(c).getLong("seen", 0));
    }

    /* ---- iki hesap, tek bildirim ---- */
    static final long SN = 2400;

    /** Aynı koşunun Intervals.icu'daki kaydı; Strava'dakinden kay saniye sonra başlar. */
    static JSONObject icuK(long start, double km, long sec, double hr) throws Exception {
        return new JSONObject().put("id", "i" + start).put("type", "Run").put("source", "HUAWEI").put("start_date", Instant.ofEpochSecond(start).toString()).put("start_date_local", LocalDateTime.ofInstant(Instant.ofEpochSecond(start), ZoneId.systemDefault()).toString()).put("distance", km * 1000).put("moving_time", sec).put("elapsed_time", sec + 20).put("average_heartrate", hr);
    }

    static JSONObject strK(long start, double km, long sec, double hr) throws Exception { JSONObject a = icuK(start, km, sec, hr); a.remove("type"); a.remove("source"); return a.put("sport_type", "Run").put("start_date_local", a.getString("start_date_local") + "Z"); }

    static String liste(JSONObject... a) { return new JSONArray(List.of(a)).toString(); }

    /** strava: 0 bağlı değil. Dönen: testin şimdiki zamanı (sn). */
    long iki(boolean strava) throws Exception {
        long now = System.currentTimeMillis() / 1000; icu = acts = "[]"; icuKod = code = 200; reqs.clear(); nm.cancelAll();
        JSONObject say = new JSONObject(SAY); for (int i = 0; i < 3; i++) say.getJSONObject("days").put(LocalDate.now().minusDays(i).toString(), "easy");
        KosuJob.prefs(c).edit().clear().putBoolean("on", true).putString("icuKey", "K").putString("icuId", "i42").putString("access", strava ? "A1" : "").putString("refresh", strava ? "R1" : "").putLong("exp", now + 9999).putLong("after", strava ? now - 86400 : 0).putLong("son", now - 86400).putString("say", say.toString()).commit();
        return now;
    }

    String gelen() throws Exception { KosuJob.check(c); Notification n = sh(nm).getNotification(KosuJob.NOTE); nm.cancelAll(); return n == null ? null : n.extras.getString(Notification.EXTRA_TITLE); }

    /** Gece 01–08 arası gelen eski koşu sabaha bırakılır; test o saatte çalışırsa da koşu yeni bitmiş olsun. */
    static long taze(long now) { return now - SN - 60; }

    @Test
    public void yalnizIntervals() throws Exception {
        long now = iki(false), t = taze(now);
        assertNull(gelen());
        assertEquals(1, reqs.size()); assertTrue(reqs.get(0), reqs.get(0).startsWith("GET /api/v1/athlete/i42/activities?oldest=" + LocalDate.ofInstant(Instant.ofEpochSecond(now - 86400), ZoneId.systemDefault()) + "&newest=" + LocalDate.now().plusDays(1) + " Basic QVBJX0tFWTpL"));
        icu = liste(new JSONObject().put("id", "9").put("source", "STRAVA").put("start_date_local", "2026-12-31T10:00:00").put("_note", "x"), icuK(t, 7.53, SN, 148).put("type", "Ride"));
        assertNull("bisiklet ve Strava'dan aktarılmış boş kayıt", gelen());
        icu = liste(icuK(t, 7.53, SN, 148)); assertEquals("7,5 km tamam, tam istediğim gibi", gelen());
        for (int i = 0; i < 3; i++) assertNull("her turda yeniden gelmez", gelen());
        JSONObject z = icuK(t, 7.53, SN, 148); z.remove("start_date"); iki(false); icu = liste(z); assertEquals("UTC saati yoksa yerel saat", "7,5 km tamam, tam istediğim gibi", gelen());
    }

    @Test
    public void ikiHesaptaAyniKosuTekBildirim() throws Exception {
        for (int kay : new int[] { 0, 4, -4, 90, -90, 290 }) {
            long t = taze(iki(true)); // ikisi birden gelmiş
            icu = liste(icuK(t, 7.53, SN, 148)); acts = liste(strK(t + kay, 7.46, SN - 7, 149));
            assertEquals("km iki kez sayılmaz, kayma " + kay, "7,5 km tamam, tam istediğim gibi", gelen()); assertNull("ikinci tur, kayma " + kay, gelen());
            t = taze(iki(true)); // Strava geç kaldı
            icu = liste(icuK(t, 7.53, SN, 148)); assertNotNull(gelen()); acts = liste(strK(t + kay, 7.46, SN - 7, 149)); assertNull("geç gelen Strava, kayma " + kay, gelen());
            t = taze(iki(true)); // Intervals.icu geç kaldı
            acts = liste(strK(t, 7.46, SN, 149)); assertNotNull(gelen()); icu = liste(icuK(t + kay, 7.53, SN - 7, 148)); assertNull("geç gelen Intervals, kayma " + kay, gelen());
        }
    }

    @Test
    public void biriYanitVermezse() throws Exception {
        long t = taze(iki(true)); icu = liste(icuK(t, 5, SN, 140)); acts = liste(strK(t + 3, 5, SN, 140));
        code = 500; assertNotNull("Strava kapalı", gelen()); code = 200; assertNull("açılınca yeniden gelmez", gelen());
        t = taze(iki(true)); icu = liste(icuK(t, 5, SN, 140)); acts = liste(strK(t + 3, 5, SN, 140));
        icuKod = 401; assertNotNull("Intervals kapalı", gelen()); icuKod = 200; assertNull(gelen());
        iki(true); icuKod = code = 500; try { KosuJob.check(c); fail(); } catch (java.io.IOException e) { assertEquals(0, KosuJob.prefs(c).getLong("seen", 0)); }
    }

    /** Uygulama koşuyu açıkken almışsa (son: bitişi) hiçbir hesaptan bildirim gelmez; sonraki koşu ise gelir. */
    @Test
    public void uygulamaGormusse() throws Exception {
        for (int kay : new int[] { 0, 5, -5, 120 }) { long t = taze(iki(true)); KosuJob.prefs(c).edit().putLong("son", t + SN).commit(); icu = liste(icuK(t + kay, 7.5, SN, 148)); acts = liste(strK(t, 7.5, SN, 148)); assertNull("kayma " + kay, gelen()); }
        long now = iki(true), t = now - 3000; KosuJob.prefs(c).edit().putLong("son", t + 1200).commit(); // ilk kayıt uygulamada, devamı yeni geldi
        icu = liste(icuK(t, 4, 1200, 148), icuK(t + 1500, 3, 1200, 148)); acts = liste(strK(t + 1502, 3, 1200, 148)); assertEquals("3 km tamam, tam istediğim gibi", gelen()); assertNull(gelen());
        now = iki(true); t = now - 3000; icu = liste(icuK(t, 4, 1200, 148)); acts = liste(strK(t + 2, 4, 1200, 148), strK(t + 1500, 3, 1200, 148)); assertEquals("iki parça, biri tek hesapta", "7 km tamam, tam istediğim gibi", gelen());
    }

    /** Koşu günü: üç saat önce ve bir saat önce bakılır; kötüleşince bildirim yenilenir, düzelince silinir; günde en çok iki istek. */
    @Test
    public void kosudanOnceHava() throws Exception {
        java.util.TimeZone.setDefault(java.util.TimeZone.getTimeZone("Europe/Istanbul"));
        long HR = 3600000L, gun = java.time.LocalDate.now().plusDays(1).atTime(4, 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli(), at = gun + 14 * HR; // koşu 18:00'de
        AlarmManager am = c.getSystemService(AlarmManager.class);
        Runnable alarm = () -> { for (int id : new int[] { 100, 101 }) am.set(AlarmManager.RTC, id == 100 ? at - 2 * HR : at + 2 * HR, PendingIntent.getBroadcast(c, id, new Intent(c, com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher.class), PendingIntent.FLAG_MUTABLE)); };
        alarm.run();
        JSONObject h = new JSONObject("{\"yer\":\"40.65,29.27\",\"k\":\"\",\"once\":[100],\"hep\":[100,101],\"t\":{\"yagmur2\":[\"Eir\",\"Sağanak\"],\"sicak3\":[\"Eir\",\"Hissedilen {derece}\"]}}").put("at", at).put("bit", at + HR).put("gun", gun);
        JSONObject say = new JSONObject(SAY).put("hava", new JSONArray().put(h));
        KosuJob.prefs(c).edit().clear().putBoolean("on", true).putString("access", "A1").putLong("exp", at).putLong("after", gun / 1000 - 9999).putString("say", say.toString()).commit();
        double[] sag = { 18, 4, 65 };

        KosuJob.hava(c, at - 5 * HR); assertEquals("erken, istek yok", 0, reqs.size());
        hava = new JSONObject().put("hourly", HavaPingTest.saatler(gun - 4 * HR, 24, sag)).toString();
        KosuJob.hava(c, at - 3 * HR);
        assertEquals(1, reqs.size()); assertTrue(reqs.get(0), reqs.get(0).startsWith("GET /v1/forecast?latitude=40.65&longitude=29.27&") && reqs.get(0).contains(" null "));
        assertEquals("Sağanak", String.valueOf(sh(nm).getNotification(KosuJob.HAVA).extras.getCharSequence(Notification.EXTRA_BIG_TEXT)));
        assertEquals("hatırlatma kalktı, akşam sorusu duruyor", 1, sh(am).getScheduledAlarms().size()); assertEquals(at + 2 * HR, sh(am).getScheduledAlarms().get(0).getTriggerAtMs());
        KosuJob.hava(c, at - 2 * HR - HR / 2); assertEquals("aynı sırada ikinci istek yok", 1, reqs.size());

        hava = new JSONObject().put("hourly", HavaPingTest.saatler(gun - 4 * HR, 24, new double[] { 18, 1, 36.4 })).toString();
        KosuJob.hava(c, at - HR); assertEquals(2, reqs.size());
        assertEquals("tehlikeye geçti, bildirim yenilendi", "Hissedilen 36 derece", String.valueOf(sh(nm).getNotification(KosuJob.HAVA).extras.getCharSequence(Notification.EXTRA_BIG_TEXT))); assertEquals(1, sh(nm).size());
        assertEquals("tehlikede akşam sorusu da yok", 0, sh(am).getScheduledAlarms().size());
        KosuJob.hava(c, at - HR / 2); assertEquals("günde en çok iki istek", 2, reqs.size());

        // kötü tahminle kurulmuştu, düzeldi: hava bildirimi gider, olağan hatırlatma gelir
        nm.cancelAll(); alarm.run(); h.put("k", "yagmur2").put("iyi", new JSONArray().put("Bu akşam 5 km kolay koşu var").put("Rahat koş."));
        KosuJob.prefs(c).edit().remove("havaBak").remove("havaK").putString("say", say.toString()).commit();
        hava = new JSONObject().put("hourly", HavaPingTest.saatler(gun - 4 * HR, 24)).toString(); KosuJob.hava(c, at - 3 * HR);
        assertEquals("Bu akşam 5 km kolay koşu var", sh(nm).getNotification(KosuJob.HAVA).extras.getString(Notification.EXTRA_TITLE)); assertEquals(1, sh(am).getScheduledAlarms().size());

        // internet yok: eski bildirim kalır; koştuysa ve kapalıysa bakılmaz
        KosuJob.prefs(c).edit().remove("havaBak").remove("havaK").commit(); alarm.run(); code = 500;
        try { KosuJob.hava(c, at - 3 * HR); fail(); } catch (java.io.IOException e) { assertEquals("Hava 500", e.getMessage()); }
        assertEquals(2, sh(am).getScheduledAlarms().size()); int n = reqs.size(); code = 200;
        KosuJob.prefs(c).edit().remove("havaBak").putLong("seen", gun / 1000 + 60).commit(); KosuJob.hava(c, at - 3 * HR); assertEquals("koştu", n, reqs.size());
        KosuJob.prefs(c).edit().putLong("seen", 0).putBoolean("on", false).commit(); KosuJob.hava(c, at - 3 * HR); assertEquals("kapalı", n, reqs.size());
    }

    @Test
    public void gorevKurulumu() {
        JobScheduler js = c.getSystemService(JobScheduler.class);
        KosuJob.schedule(c, true); assertNotNull(js.getPendingJob(KosuJob.JOB)); assertTrue(js.getPendingJob(KosuJob.JOB).isPersisted()); assertEquals(KosuJob.EVERY, js.getPendingJob(KosuJob.JOB).getIntervalMillis());
        KosuJob.schedule(c, false); assertNull(js.getPendingJob(KosuJob.JOB));
    }
}
