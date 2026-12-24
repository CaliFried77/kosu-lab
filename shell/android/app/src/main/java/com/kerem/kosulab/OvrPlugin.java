package com.kerem.kosulab;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JS → bileşen: genel puanı saklar ve ana ekrandaki madalyaları yeniler; seçilen görünümü açılış ekranına taşır. */
@CapacitorPlugin(name = "Ovr")
public class OvrPlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        Integer v = call.getInt("ovr");
        if (v == null) { call.reject("ovr yok"); return; }
        Context ctx = getContext();
        ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putInt("ovr", v).apply();
        OvrWidget.updateAll(ctx);
        call.resolve();
    }

    /** t: dark, light ya da auto. Sonraki açılışta açılış ekranı ve boş sayfa bu zeminle gelir. */
    @PluginMethod
    public void tema(PluginCall call) {
        String t = call.getString("t", "dark");
        getContext().getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putString("tema", t).apply();
        if (Build.VERSION.SDK_INT >= 31) getActivity().getSplashScreen().setSplashScreenTheme(
            "light".equals(t) ? R.style.AppTheme_NoActionBarLaunch_Gunduz : "auto".equals(t) ? R.style.AppTheme_NoActionBarLaunch_Telefon : R.style.AppTheme_NoActionBarLaunch);
        call.resolve();
    }

    static int zemin(Context ctx) {
        String t = ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).getString("tema", "dark");
        return ctx.getColor("light".equals(t) ? R.color.gunduz : "auto".equals(t) ? R.color.acilis : R.color.gece);
    }

    @PluginMethod
    public void status(PluginCall call) {
        Context ctx = getContext();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        JSObject r = new JSObject();
        r.put("placed", mgr.getAppWidgetIds(new ComponentName(ctx, OvrWidget.class)).length);
        r.put("canPin", mgr.isRequestPinAppWidgetSupported());
        call.resolve(r);
    }

    @PluginMethod
    public void pin(PluginCall call) {
        Context ctx = getContext();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        boolean ok = mgr.isRequestPinAppWidgetSupported() && mgr.requestPinAppWidget(new ComponentName(ctx, OvrWidget.class), null, null);
        JSObject r = new JSObject();
        r.put("asked", ok);
        call.resolve(r);
    }
}
