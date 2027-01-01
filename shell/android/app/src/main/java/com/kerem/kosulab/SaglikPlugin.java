package com.kerem.kosulab;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.util.concurrent.ExecutionException;
import org.json.JSONException;

/**
 * Health Connect'ten yalnız okur: koşular, koşunun nabzı, hızı, mesafesi, haritası; gecelerin uykusu, dinlenik nabız ve HRV. Hesap JS'te (saat.js, kurulum.js).
 * Android'in kendi API'si kullanılır (Android 14 ve üstü), ek kitaplık gerekmez. Zamanlar ms, mesafe m, hız m/sn.
 */
@CapacitorPlugin(
    name = "Saglik",
    permissions = @Permission(
        alias = "saglik",
        strings = {
            SaglikPlugin.P + "READ_EXERCISE", SaglikPlugin.P + "READ_DISTANCE", SaglikPlugin.P + "READ_SPEED", SaglikPlugin.P + "READ_STEPS", SaglikPlugin.P + "READ_HEART_RATE",
            SaglikPlugin.P + "READ_SLEEP", SaglikPlugin.P + "READ_RESTING_HEART_RATE", SaglikPlugin.P + "READ_HEART_RATE_VARIABILITY", SaglikPlugin.P + "READ_HEALTH_DATA_HISTORY"
        }
    )
)
public class SaglikPlugin extends Plugin {
    static final String P = "android.permission.health.", ROTA = "READ_EXERCISE_ROUTES"; // rota izni topluca istenemez, yalnız rota() penceresinden verilir
    static final String[] IZIN = { "READ_EXERCISE", "READ_DISTANCE", "READ_SPEED", "READ_STEPS", "READ_HEART_RATE", "READ_SLEEP", "READ_RESTING_HEART_RATE", "READ_HEART_RATE_VARIABILITY", "READ_HEALTH_DATA_HISTORY" };

    static boolean izinli(Context c, String ad) { return c.checkSelfPermission(P + ad) == PackageManager.PERMISSION_GRANTED; }

    private boolean var() { return Build.VERSION.SDK_INT >= 34 && getContext().getSystemService(Context.HEALTHCONNECT_SERVICE) != null; }

    /** {var, izin: [verilmiş izinler], rotaHep}. */
    @PluginMethod
    public void durum(PluginCall call) {
        JSObject r = new JSObject();
        JSArray a = new JSArray();
        boolean v = var();
        if (v) for (String s : IZIN) if (izinli(getContext(), s)) a.put(s);
        r.put("var", v);
        r.put("izin", a);
        r.put("rotaHep", v && izinli(getContext(), ROTA));
        call.resolve(r);
    }

    /** Android'in izin penceresini açar, kapanınca durum() gibi yanıt verir. */
    @PluginMethod
    public void izin(PluginCall call) {
        if (!var()) { durum(call); return; }
        requestPermissionForAlias("saglik", call, "izinSonuc");
    }

    @PermissionCallback
    private void izinSonuc(PluginCall call) { durum(call); }

    /** Tek koşunun haritası için izin penceresi. Dönen: {rota: [[ms, enlem, boylam, yükselti]], rotaHep}; "Her zaman izin ver" seçildiyse rotaHep doğru olur ve ayrinti() haritayı da getirir. */
    @PluginMethod
    public void rota(PluginCall call) {
        String id = call.getString("id");
        if (!var() || id == null) { call.reject("koşu yok"); return; }
        startActivityForResult(call, SaglikOku.rotaIste(id), "rotaSonuc");
    }

    @ActivityCallback
    private void rotaSonuc(PluginCall call, ActivityResult sonuc) {
        if (call == null) return;
        JSObject r = new JSObject();
        try { r.put("rota", SaglikOku.rotaAl(sonuc.getResultCode() == Activity.RESULT_OK ? sonuc.getData() : null)); } catch (JSONException e) { call.reject("harita okunamadı", e); return; }
        r.put("rotaHep", izinli(getContext(), ROTA));
        call.resolve(r);
    }

    interface Is { void yap(JSObject r) throws Exception; }

    /** Okuma, sayfayı bekletmesin diye arka iş parçacığında. */
    private void oku(PluginCall call, Is is) {
        if (!var()) { call.reject("Health Connect yok", "yok"); return; }
        execute(() -> {
            JSObject r = new JSObject();
            try { is.yap(r); call.resolve(r); }
            catch (Exception e) { Throwable k = e instanceof ExecutionException && e.getCause() != null ? e.getCause() : e; call.reject(String.valueOf(k.getMessage()), SaglikOku.kod(k), e); }
        });
    }

    /** from'dan (ms) bu yana koşular: {kosular: [{id, bas, bit, tur, ad, uyg, rota}]}. */
    @PluginMethod
    public void kosular(PluginCall call) {
        long from = call.getData().optLong("from");
        oku(call, r -> r.put("kosular", new SaglikOku(getContext()).kosular(from)));
    }

    /** kosular()'dan gelen bir koşunun kaydı: {hr: [[ms, atım]], hiz: [[ms, m/sn]], kad: [[ms, adım/dk]], mes: [[ms, ms, m]], rota}. */
    @PluginMethod
    public void ayrinti(PluginCall call) {
        String id = call.getString("id"), uyg = call.getString("uyg");
        long bas = call.getData().optLong("bas"), bit = call.getData().optLong("bit");
        oku(call, r -> new SaglikOku(getContext()).ayrinti(r, id, uyg, bas, bit));
    }

    /** from'dan bu yana: {uyku: [{bas, bit, evre: [[ms, ms, tip]]}], rhr: [[ms, atım]], hrv: [[ms, ms]]}. */
    @PluginMethod
    public void gunler(PluginCall call) {
        long from = call.getData().optLong("from");
        oku(call, r -> new SaglikOku(getContext()).gunler(r, from));
    }
}
