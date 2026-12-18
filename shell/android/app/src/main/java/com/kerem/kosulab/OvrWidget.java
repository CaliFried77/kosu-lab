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
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.widget.RemoteViews;
import androidx.core.content.res.ResourcesCompat;

/** Ana ekran bileşeni: uygulama simgesiyle aynı madalya, ortasında güncel genel puan. */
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

    // widget_medal.png 288 px; altıgenin merkezi (144, 176), yazı tabanı 197 (çizimdeki 15/72 ölçüyle)
    static Bitmap medal(Context ctx, int ovr) {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inScaled = false;
        Bitmap bmp = BitmapFactory.decodeResource(ctx.getResources(), R.drawable.widget_medal, o).copy(Bitmap.Config.ARGB_8888, true);
        String txt = ovr >= 0 ? String.valueOf(Math.min(99, ovr)) : "–";
        Typeface tf = ResourcesCompat.getFont(ctx, R.font.anton);
        Canvas c = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setTypeface(tf);
        p.setTextSize(60f);
        p.setTextAlign(Paint.Align.CENTER);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(4f);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setColor(Color.parseColor("#171512"));
        c.drawText(txt, 144f, 197f, p);
        p.setStyle(Paint.Style.FILL);
        p.setColor(Color.parseColor("#EAE3D4"));
        c.drawText(txt, 144f, 197f, p);
        return bmp;
    }
}
