package com.kerem.kosulab;

import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JS → widget: genel puanı, dereceyi ve seviyeyi saklar, ana ekrandaki widget'ları yeniler; seçilen görünümü açılış ekranına ve widget'lara taşır. */
@CapacitorPlugin(name = "Ovr")
public class OvrPlugin extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
        Integer v = call.getInt("ovr");
        if (v == null) { call.reject("ovr yok"); return; }
        Context ctx = getContext();
        SharedPreferences.Editor e = ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putInt("ovr", v);
        String derece = call.getString("derece", ""), metal = call.getString("metal", "f");
        e.putString("derece", derece.matches("[SABCDEF]") ? derece : "").putString("metal", metal.matches("[sabcdf]") ? metal : "f");
        e.putInt("seviye", call.getInt("seviye", 0)).putFloat("xp", call.getDouble("xp", 0.0).floatValue()).apply();
        OvrWidget.updateAll(ctx);
        call.resolve();
    }

    /** t: dark, light ya da auto. Widget'lar hemen, açılış ekranı ve boş sayfa sonraki açılışta bu zeminle gelir. */
    @PluginMethod
    public void tema(PluginCall call) {
        String t = call.getString("t", "dark");
        getContext().getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putString("tema", t).apply();
        OvrWidget.updateAll(getContext());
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
        for (OvrWidget w : OvrWidget.hepsi()) r.put(w.kod(), w.ids(ctx, mgr).length);
        r.put("canPin", mgr.isRequestPinAppWidgetSupported());
        call.resolve(r);
    }

    @PluginMethod
    public void pin(PluginCall call) {
        Context ctx = getContext();
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        boolean ok = false;
        for (OvrWidget w : OvrWidget.hepsi()) if (w.kod().equals(call.getString("w", "ovr"))) ok = mgr.isRequestPinAppWidgetSupported() && mgr.requestPinAppWidget(w.yer(ctx), null, null);
        JSObject r = new JSObject();
        r.put("asked", ok);
        call.resolve(r);
    }
}
