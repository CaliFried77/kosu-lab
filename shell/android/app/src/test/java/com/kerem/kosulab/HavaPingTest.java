package com.kerem.kosulab;

import static org.junit.Assert.*;

import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;

/** Koşu saatindeki havanın kademesi: sınırlar app/ekip/hava-kademe.js ve test/eir-2b.js ile aynı. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
public class HavaPingTest {
    static final long HR = 3600000L;
    static final String[] ALAN = { "temperature_2m", "apparent_temperature", "precipitation_probability", "precipitation", "weather_code", "wind_speed_10m", "wind_gusts_10m", "is_day" };
    static final double[] IYI = { 14, 14, 5, 0, 1, 8, 14, 1 };

    /** ilk saati 0 olan n saatlik güzel hava; d: {saat, alan sırası, değer} */
    static JSONObject saatler(long ilk, int n, double[]... d) throws Exception {
        JSONObject h = new JSONObject();
        JSONArray t = new JSONArray();
        for (int i = 0; i < n; i++) t.put((ilk + i * HR) / 1000);
        h.put("time", t);
        for (int a = 0; a < ALAN.length; a++) {
            JSONArray L = new JSONArray();
            for (int i = 0; i < n; i++) { double v = IYI[a]; for (double[] x : d) if ((x[0] < 0 || x[0] == i) && x[1] == a) v = x[2]; L.put(Double.isNaN(v) ? JSONObject.NULL : v); }
            h.put(ALAN[a], L);
        }
        return h;
    }

    static String ad(double[]... d) throws Exception { return HavaPing.kademe(saatler(0, 1, d), 0, HR).ad(); }

    static double[] d(int alan, double v) { return new double[] { -1, alan, v }; }

    @Test
    public void sinirlar() throws Exception {
        assertEquals("", ad());
        assertEquals("yagmur1", ad(d(2, 60), d(3, 2.6))); assertEquals("", ad(d(2, 60), d(3, 2.5))); assertEquals("", ad(d(2, 59), d(3, 2.6)));
        assertEquals("yagmur2", ad(d(2, 70), d(3, 7.7))); assertEquals("yagmur1", ad(d(2, 70), d(3, 7.6))); assertEquals("yagmur2", ad(d(4, 65)));
        assertEquals("firtina3", ad(d(4, 95))); assertEquals("donanyagmur3", ad(d(4, 66))); assertEquals("kar1", ad(d(4, 71))); assertEquals("kar2", ad(d(4, 75)));
        assertEquals("buz2", ad(d(0, 0), d(3, 0.2))); assertEquals("", ad(d(0, 0), d(1, -2)));
        assertEquals("soguk1", ad(d(0, -5), d(1, -10))); assertEquals("soguk3", ad(d(0, -15), d(1, -27))); assertEquals("soguk3", ad(d(0, -20), d(1, -21)));
        assertEquals("", ad(d(1, 27.9))); assertEquals("sicak2", ad(d(1, 28))); assertEquals("sicak3", ad(d(1, 35)));
        assertEquals("", ad(d(6, 49))); assertEquals("ruzgar2", ad(d(6, 50))); assertEquals("ruzgar3", ad(d(5, 62)));
        assertEquals("sis1", ad(d(4, 45), d(7, 0))); assertEquals("", ad(d(4, 45)));
    }

    @Test
    public void pencere() throws Exception {
        assertNull("yağış miktarı yoksa söz yok", HavaPing.kademe(saatler(0, 1, d(3, Double.NaN)), 0, HR));
        assertNull("tahmin yok", HavaPing.kademe(saatler(0, 3), 9 * HR, 10 * HR));
        JSONObject f = saatler(0, 6, new double[] { 1, 4, 95 });
        assertEquals("fırtına koşudan bir saat önce", "firtina3", HavaPing.kademe(f, 2 * HR, 3 * HR).ad());
        assertEquals("", HavaPing.kademe(f, 3 * HR, 4 * HR).ad());
        assertEquals("sabah yağıp duran yağmur", "", HavaPing.kademe(saatler(0, 12, new double[] { 1, 4, 65 }), 9 * HR, 10 * HR).ad());
    }

    @Test
    public void neYapilir() throws Exception {
        JSONObject t = new JSONObject("{\"yagmur1\":[],\"yagmur2\":[],\"firtina3\":[],\"sicak3\":[]}");
        HavaPing.Hava v = new HavaPing.Hava();
        assertEquals("", HavaPing.ne("", v, t)); assertEquals("iyi", HavaPing.ne("yagmur1", v, t)); assertEquals("kirli hava buradan görülmez", "", HavaPing.ne("kirli2", v, t));
        v.tur = "yagmur"; v.k = 2;
        assertEquals("yeni", HavaPing.ne("", v, t)); assertEquals("yeni", HavaPing.ne("yagmur1", v, t)); assertEquals("", HavaPing.ne("yagmur2", v, t)); assertEquals("yeni", HavaPing.ne("firtina3", v, t));
        v.k = 1; assertEquals("biraz hafifleyen aynı hava yinelenmez", "", HavaPing.ne("yagmur2", v, t));
        v.tur = "kar"; assertEquals("sırası olmayan haber", "", HavaPing.ne("", v, t)); assertEquals("tehlike geçti", "iyi", HavaPing.ne("firtina3", v, t));
        long at = 100 * HR;
        assertEquals(3, HavaPing.sira(at - 3 * HR, at, 15)); assertEquals(0, HavaPing.sira(at - 4 * HR, at, 14)); assertEquals(1, HavaPing.sira(at - HR, at, 17)); assertEquals(0, HavaPing.sira(at - HR / 10, at, 18)); assertEquals("gece bildirim yok", 0, HavaPing.sira(at - HR, at, 5));
        v = new HavaPing.Hava(); v.tur = "soguk"; v.k = 3; v.soguk = -27.6; v.hamle = 54.4;
        assertEquals("Hissedilen eksi 28 derece, 54", HavaPing.doldur("Hissedilen {derece}, {hamle}", v));
    }
}
