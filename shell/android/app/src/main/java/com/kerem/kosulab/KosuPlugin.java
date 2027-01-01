package com.kerem.kosulab;

import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JS ↔ KosuJob: Intervals.icu ve Strava anahtarları, son koşunun zamanı ve antrenörün hazır cümleleri. Değerler yalnız uygulamanın özel alanında durur, yedeğe girmez. */
@CapacitorPlugin(name = "Kosu")
public class KosuPlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        SharedPreferences.Editor e = KosuJob.prefs(getContext()).edit();
        for (String k : new String[] { "id", "secret", "access", "refresh", "icuKey", "icuId", "say" }) if (call.getString(k) != null) e.putString(k, call.getString(k));
        for (String k : new String[] { "exp", "after", "son" }) if (call.getData().has(k)) e.putLong(k, call.getData().optLong(k));
        Boolean on = call.getBoolean("on");
        if (on != null) e.putBoolean("on", on);
        e.commit();
        if (on != null) KosuJob.schedule(getContext(), on);
        call.resolve();
    }

    /** Arka plan görevi anahtarı yenilediyse uygulama buradan devralır. */
    @PluginMethod
    public void get(PluginCall call) {
        SharedPreferences s = KosuJob.prefs(getContext());
        JSObject r = new JSObject();
        r.put("access", s.getString("access", ""));
        r.put("refresh", s.getString("refresh", ""));
        r.put("exp", s.getLong("exp", 0));
        call.resolve(r);
    }
}
