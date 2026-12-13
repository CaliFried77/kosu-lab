package com.kerem.kosulab;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** JS → bileşen: genel puanı saklar ve ana ekrandaki madalyaları yeniler. */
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
