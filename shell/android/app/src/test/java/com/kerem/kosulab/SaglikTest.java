package com.kerem.kosulab;

import static org.junit.Assert.*;

import android.health.connect.datatypes.DataOrigin;
import android.health.connect.datatypes.DistanceRecord;
import android.health.connect.datatypes.ExerciseRoute;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.HeartRateRecord;
import android.health.connect.datatypes.Metadata;
import android.health.connect.datatypes.SleepSessionRecord;
import android.health.connect.datatypes.SpeedRecord;
import android.health.connect.datatypes.units.Length;
import android.health.connect.datatypes.units.Velocity;
import java.lang.reflect.Method;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

/** Health Connect kayıtlarının JS'in beklediği sayılara çevrilmesi (saat.js SAAT.kosu, SAAT.gunler). */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class SaglikTest {
    static final long BAS = 1793505600000L, BIT = BAS + 1800_000;

    static Instant t(long sn) { return Instant.ofEpochMilli(BAS + sn * 1000); }

    static Metadata kim() { return new Metadata.Builder().setId("k1").setDataOrigin(new DataOrigin.Builder().setPackageName("com.ornek.saat").build()).build(); }

    static ExerciseSessionRecord kosu(int tur, ExerciseRoute r) { ExerciseSessionRecord.Builder b = new ExerciseSessionRecord.Builder(kim(), t(0), t(1800), tur).setTitle("Sabah"); return (r == null ? b : b.setRoute(r)).build(); }

    @Test
    public void yalnizKosularAlinir() throws Exception {
        ExerciseRoute r = new ExerciseRoute(Arrays.asList(new ExerciseRoute.Location.Builder(t(0), 40.2, 28.9).setAltitude(Length.fromMeters(12)).build(), new ExerciseRoute.Location.Builder(t(5), 40.3, 28.8).build()));
        JSONArray a = SaglikOku.kosuYaz(Arrays.asList(kosu(33, r), kosu(8, null), kosu(34, null)));
        assertEquals(2, a.length());
        JSONObject o = a.getJSONObject(0);
        assertEquals("k1|" + BAS + "|" + BIT + "|33|Sabah|com.ornek.saat|true", o.get("id") + "|" + o.get("bas") + "|" + o.get("bit") + "|" + o.get("tur") + "|" + o.get("ad") + "|" + o.get("uyg") + "|" + o.get("rota"));
        assertFalse(a.getJSONObject(1).getBoolean("rota"));
        JSONArray y = SaglikOku.rotaYaz(r);
        assertEquals(12, y.getJSONArray(0).getDouble(3), 1e-9);
        assertEquals(3, y.getJSONArray(1).length());
        assertEquals(40.3, y.getJSONArray(1).getDouble(1), 1e-9);
    }

    @Test
    public void kosununDisindaKalanOlcumAlinmaz() throws Exception {
        HeartRateRecord h = new HeartRateRecord.Builder(kim(), t(-600), t(2400), Arrays.asList(new HeartRateRecord.HeartRateSample(70, t(-300)), new HeartRateRecord.HeartRateSample(150, t(60)), new HeartRateRecord.HeartRateSample(90, t(2000)))).build();
        assertEquals("[[" + (BAS + 60_000) + ",150]]", SaglikOku.nabizYaz(List.of(h), BAS, BIT).toString());
        SpeedRecord v = new SpeedRecord.Builder(kim(), t(0), t(10), List.of(new SpeedRecord.SpeedRecordSample(Velocity.fromMetersPerSecond(2.8), t(5)))).build();
        assertEquals(2.8, SaglikOku.hizYaz(List.of(v), BAS, BIT).getJSONArray(0).getDouble(1), 1e-9);
        JSONArray m = SaglikOku.mesafeYaz(Arrays.asList(new DistanceRecord.Builder(kim(), t(-120), t(-60), Length.fromMeters(50)).build(), new DistanceRecord.Builder(kim(), t(0), t(60), Length.fromMeters(168)).build()), BAS, BIT);
        assertEquals(1, m.length());
        assertEquals(168, m.getJSONArray(0).getDouble(2), 1e-9);
    }

    @Test
    public void uykuEvreleriyleGelir() throws Exception {
        SleepSessionRecord s = new SleepSessionRecord.Builder(kim(), t(0), t(1200)).setStages(Arrays.asList(new SleepSessionRecord.Stage(t(0), t(600), 4), new SleepSessionRecord.Stage(t(600), t(1200), 1))).build();
        JSONObject o = SaglikOku.uykuYaz(List.of(s)).getJSONObject(0);
        assertEquals("[[" + BAS + "," + (BAS + 600_000) + ",4],[" + (BAS + 600_000) + "," + (BAS + 1200_000) + ",1]]", o.getString("evre"));
    }

    /** Capacitor açılışta eklentinin yöntemlerini tarar: Android 14'te gelen bir tür geçerse uygulama Android 8–13'te açılmaz. */
    @Test
    public void eskiAndroiddeEklentiYuklenir() {
        for (Method m : SaglikPlugin.class.getDeclaredMethods()) assertFalse(m.toString(), m.toString().contains("android.health"));
    }
}
