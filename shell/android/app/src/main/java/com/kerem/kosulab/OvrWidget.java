package com.kerem.kosulab;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.widget.RemoteViews;

/** Ana ekran bileşeni: uygulama simgesiyle aynı altıgen, ortasında güncel genel puan. */
public class OvrWidget extends AppWidgetProvider {
    static final String PREFS = "kl_widget";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, views(ctx));
    }

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, OvrWidget.class));
        if (ids.length > 0) mgr.updateAppWidget(ids, views(ctx));
    }

    static RemoteViews views(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_ovr);
        int score = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getInt("ovr", -1);
        v.setImageViewBitmap(R.id.widget_img, medal(ctx, score));
        v.setContentDescription(R.id.widget_img, score < 0 ? "Genel puan henüz yok" : "Genel puan " + Math.min(99, score));
        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    static final int[] RAKAM = { R.drawable.rakam_0, R.drawable.rakam_1, R.drawable.rakam_2, R.drawable.rakam_3, R.drawable.rakam_4,
        R.drawable.rakam_5, R.drawable.rakam_6, R.drawable.rakam_7, R.drawable.rakam_8, R.drawable.rakam_9 };
    static final int PAY = 12; // rakam_*.png kenarındaki gölge payı

    /** widget_medal.png'nin ortasına kabartma rakamlar; puan yoksa altıgen boş kalır. */
    static Bitmap medal(Context ctx, int ovr) {
        Bitmap bmp = resim(ctx, R.drawable.widget_medal).copy(Bitmap.Config.ARGB_8888, true);
        if (ovr < 0) return bmp;
        String t = String.valueOf(Math.min(99, ovr));
        Bitmap[] r = new Bitmap[t.length()];
        int x = bmp.getWidth();
        for (int i = 0; i < r.length; i++) { r[i] = resim(ctx, RAKAM[t.charAt(i) - '0']); x -= r[i].getWidth() - 2 * PAY; }
        x = x / 2 - PAY;
        Canvas c = new Canvas(bmp);
        for (Bitmap b : r) { c.drawBitmap(b, x, (bmp.getHeight() - b.getHeight()) / 2f, null); x += b.getWidth() - 2 * PAY; }
        return bmp;
    }

    static Bitmap resim(Context ctx, int id) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        return BitmapFactory.decodeResource(ctx.getResources(), id, o);
    }
}
