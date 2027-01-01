package com.kerem.kosulab;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.Intent;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ExerciseRoute;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.HeartRateVariabilityRmssdRecord;
import android.health.connect.datatypes.Record;
import android.health.connect.datatypes.RestingHeartRateRecord;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.SpeedRecord;
import android.health.connect.datatypes.StepsCadenceRecord;
import android.os.OutcomeReceiver;
import com.getcapacitor.JSObject;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.json.JSONException;

/**
 * SaglikPlugin'in okuma tarafı. Health Connect türleri yalnız bu sınıfta geçer ve sınıf yalnız Android 14+'ta yüklenir: eklentinin kendi yöntemlerinde geçseler
 * Capacitor açılışta yöntemleri tararken Android 8–13'te uygulama açılamazdı.
 */
@TargetApi(34)
class SaglikOku {
    final Context c;

    SaglikOku(Context c) { this.c = c; }

    static String kod(Throwable k) { return k instanceof HealthConnectException && ((HealthConnectException) k).getErrorCode() == HealthConnectException.ERROR_RATE_LIMIT_EXCEEDED ? "rate_limited" : k instanceof SecurityException ? "izin" : "hata"; }

    static Intent rotaIste(String id) { return new Intent(HealthConnectManager.ACTION_REQUEST_EXERCISE_ROUTE).putExtra(HealthConnectManager.EXTRA_SESSION_ID, id); }

    static JSONArray rotaAl(Intent d) throws JSONException {
        ExerciseRoute y = d == null ? null : d.getParcelableExtra(HealthConnectManager.EXTRA_EXERCISE_ROUTE, ExerciseRoute.class);
        return y == null ? new JSONArray() : rotaYaz(y);
    }

    JSONArray kosular(long from) throws Exception { return kosuYaz(hepsi(ExerciseSessionRecord.class, "READ_EXERCISE", from, System.currentTimeMillis(), null)); }

    /** Yalnız koşuyu yazan uygulamanın ölçümleri okunur, iki uygulamanın mesafesi üst üste binmesin; nabzı başka uygulama yazdıysa o da olur. */
    void ayrinti(JSObject r, String id, String uyg, long bas, long bit) throws Exception {
        long once = bas - 3600_000; // uzun tek kayıt koşudan biraz önce başlamış olabilir
        JSONArray nabiz = nabizYaz(hepsi(HeartRateRecord.class, "READ_HEART_RATE", once, bit, uyg), bas, bit), rota = new JSONArray();
        if (nabiz.length() == 0 && uyg != null) nabiz = nabizYaz(hepsi(HeartRateRecord.class, "READ_HEART_RATE", once, bit, null), bas, bit);
        r.put("hr", nabiz);
        r.put("hiz", hizYaz(hepsi(SpeedRecord.class, "READ_SPEED", once, bit, uyg), bas, bit));
        r.put("kad", kadansYaz(hepsi(StepsCadenceRecord.class, "READ_STEPS", once, bit, uyg), bas, bit));
        r.put("mes", mesafeYaz(hepsi(DistanceRecord.class, "READ_DISTANCE", bas - 60_000, bit, uyg), bas, bit));
        if (SaglikPlugin.izinli(c, SaglikPlugin.ROTA)) for (ExerciseSessionRecord s : hepsi(ExerciseSessionRecord.class, "READ_EXERCISE", bas - 1000, bas + 1000, uyg)) if (s.getMetadata().getId().equals(id) && s.getRoute() != null) rota = rotaYaz(s.getRoute());
        r.put("rota", rota);
    }

    void gunler(JSObject r, long from) throws Exception {
        long simdi = System.currentTimeMillis();
        JSONArray n = new JSONArray(), h = new JSONArray();
        r.put("uyku", uykuYaz(hepsi(SleepSessionRecord.class, "READ_SLEEP", from, simdi, null)));
        for (RestingHeartRateRecord x : hepsi(RestingHeartRateRecord.class, "READ_RESTING_HEART_RATE", from, simdi, null)) n.put(cift(x.getTime(), x.getBeatsPerMinute()));
        for (HeartRateVariabilityRmssdRecord x : hepsi(HeartRateVariabilityRmssdRecord.class, "READ_HEART_RATE_VARIABILITY", from, simdi, null)) h.put(cift(x.getTime(), x.getHeartRateVariabilityMillis()));
        r.put("rhr", n);
        r.put("hrv", h);
    }

    /** Aralıkta başlayan bütün kayıtlar, sayfa sayfa. İzni verilmemiş tür boş döner: kullanıcı yalnız bir kısmına izin vermiş olabilir. */
    <T extends Record> List<T> hepsi(Class<T> tur, String izin, long a, long b, String uyg) throws Exception {
        List<T> L = new ArrayList<>();
        if (!SaglikPlugin.izinli(c, izin) || b <= a) return L;
        HealthConnectManager m = c.getSystemService(HealthConnectManager.class);
        long sayfa = -1;
        do {
            ReadRecordsRequestUsingFilters.Builder<T> q = new ReadRecordsRequestUsingFilters.Builder<>(tur).setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(Instant.ofEpochMilli(a)).setEndTime(Instant.ofEpochMilli(b)).build()).setPageSize(1000);
            if (uyg != null) q.addDataOrigins(new DataOrigin.Builder().setPackageName(uyg).build());
            if (sayfa != -1) q.setPageToken(sayfa);
            CompletableFuture<ReadRecordsResponse<T>> s = new CompletableFuture<>();
            m.readRecords(q.build(), Runnable::run, new OutcomeReceiver<ReadRecordsResponse<T>, HealthConnectException>() {
                @Override public void onResult(ReadRecordsResponse<T> r) { s.complete(r); }
                @Override public void onError(HealthConnectException e) { s.completeExceptionally(e); }
            });
            ReadRecordsResponse<T> r = s.get(30, TimeUnit.SECONDS);
            L.addAll(r.getRecords());
            sayfa = r.getNextPageToken();
        } while (sayfa != -1);
        return L;
    }

    /* ---- kayıt → JSON ---- */
    static JSONArray cift(Instant t, double v) throws JSONException { return new JSONArray().put(t.toEpochMilli()).put(v); }

    static boolean icinde(Instant t, long bas, long bit) { long x = t.toEpochMilli(); return x >= bas && x <= bit; }

    static JSONArray kosuYaz(List<ExerciseSessionRecord> L) throws JSONException {
        JSONArray a = new JSONArray();
        for (ExerciseSessionRecord s : L) {
            int t = s.getExerciseType();
            if (t != ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING && t != ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING_TREADMILL) continue;
            JSObject o = new JSObject();
            o.put("id", s.getMetadata().getId());
            o.put("bas", s.getStartTime().toEpochMilli());
            o.put("bit", s.getEndTime().toEpochMilli());
            o.put("tur", t);
            o.put("ad", s.getTitle() == null ? "" : s.getTitle().toString());
            o.put("uyg", s.getMetadata().getDataOrigin().getPackageName());
            o.put("rota", s.hasRoute());
            a.put(o);
        }
        return a;
    }

    static JSONArray nabizYaz(List<HeartRateRecord> L, long bas, long bit) throws JSONException {
        JSONArray a = new JSONArray();
        for (HeartRateRecord r : L) for (HeartRateRecord.HeartRateSample s : r.getSamples()) if (icinde(s.getTime(), bas, bit)) a.put(cift(s.getTime(), s.getBeatsPerMinute()));
        return a;
    }

    static JSONArray hizYaz(List<SpeedRecord> L, long bas, long bit) throws JSONException {
        JSONArray a = new JSONArray();
        for (SpeedRecord r : L) for (SpeedRecord.SpeedRecordSample s : r.getSamples()) if (icinde(s.getTime(), bas, bit)) a.put(cift(s.getTime(), s.getSpeed().getInMetersPerSecond()));
        return a;
    }

    static JSONArray kadansYaz(List<StepsCadenceRecord> L, long bas, long bit) throws JSONException {
        JSONArray a = new JSONArray();
        for (StepsCadenceRecord r : L) for (StepsCadenceRecord.StepsCadenceRecordSample s : r.getSamples()) if (icinde(s.getTime(), bas, bit)) a.put(cift(s.getTime(), s.getRate()));
        return a;
    }

    /** Ortası koşunun içinde kalan mesafe parçaları: [ms, ms, m]. */
    static JSONArray mesafeYaz(List<DistanceRecord> L, long bas, long bit) throws JSONException {
        JSONArray a = new JSONArray();
        for (DistanceRecord r : L) {
            long x = r.getStartTime().toEpochMilli(), y = r.getEndTime().toEpochMilli();
            if ((x + y) / 2 >= bas && (x + y) / 2 <= bit) a.put(new JSONArray().put(x).put(y).put(r.getDistance().getInMeters()));
        }
        return a;
    }

    static JSONArray rotaYaz(ExerciseRoute y) throws JSONException {
        JSONArray a = new JSONArray();
        for (ExerciseRoute.Location l : y.getRouteLocations()) {
            JSONArray n = new JSONArray().put(l.getTime().toEpochMilli()).put(l.getLatitude()).put(l.getLongitude());
            a.put(l.getAltitude() == null ? n : n.put(l.getAltitude().getInMeters()));
        }
        return a;
    }

    static JSONArray uykuYaz(List<SleepSessionRecord> L) throws JSONException {
        JSONArray a = new JSONArray();
        for (SleepSessionRecord s : L) {
            JSONArray e = new JSONArray();
            for (SleepSessionRecord.Stage g : s.getStages()) e.put(new JSONArray().put(g.getStartTime().toEpochMilli()).put(g.getEndTime().toEpochMilli()).put(g.getType()));
            JSObject o = new JSObject();
            o.put("bas", s.getStartTime().toEpochMilli());
            o.put("bit", s.getEndTime().toEpochMilli());
            o.put("evre", e);
            a.put(o);
        }
        return a;
    }
}
