package com.kerem.kosulab;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RectF;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.widget.RemoteViews;

/** Ana ekran widget'ları, tahtaya tebeşirle çizili: genel puan madalyası (bu sınıf), koşu derecesi ve seviye. Zemin ve renkler uygulamanın temasıyla değişir. */
public class OvrWidget extends AppWidgetProvider {
    static final String PREFS = "kl_widget";

    static OvrWidget[] hepsi() { return new OvrWidget[] { new OvrWidget(), new Derece(), new Seviye() }; }

    String kod() { return "ovr"; }
    String ad() { return "Genel puan"; }

    /** Yazılacak değer; uygulama henüz göndermediyse boş. */
    String deger(SharedPreferences p) {
        int v = p.getInt("ovr", -1);
        return v < 0 ? "" : String.valueOf(Math.min(99, v));
    }

    void ciz(Tahta t, String deger, SharedPreferences p) {
        t.parca(R.drawable.cizgi_kurdele, 'd');
        t.parca(R.drawable.cizgi_madalya, 's');
        t.yaz(deger, 201, 74);
    }

    public static class Derece extends OvrWidget {
        @Override String kod() { return "derece"; }
        @Override String ad() { return "Derece"; }
        @Override String deger(SharedPreferences p) { return p.getString("derece", ""); }
        @Override void ciz(Tahta t, String deger, SharedPreferences p) {
            t.parca(R.drawable.cizgi_cember, deger.isEmpty() ? 'f' : Character.toLowerCase(deger.charAt(0)));
            t.yaz(deger, 160, 124);
        }
    }

    public static class Seviye extends OvrWidget {
        @Override String kod() { return "seviye"; }
        @Override String ad() { return "Seviye"; }
        @Override String deger(SharedPreferences p) {
            int v = p.getInt("seviye", 0);
            return v < 1 ? "" : String.valueOf(Math.min(999, v));
        }
        /** Altıgenin parlak kısmı sıradaki seviyeye giden yolun ne kadarının bittiğini gösterir. */
        @Override void ciz(Tahta t, String deger, SharedPreferences p) {
            char renk = p.getString("metal", "f").charAt(0);
            t.boya.setAlpha(85);
            t.parca(R.drawable.cizgi_altigen, renk);
            t.boya.setAlpha(255);
            float xp = Math.max(0, Math.min(1, p.getFloat("xp", 0)));
            if (!deger.isEmpty() && xp > 0) {
                Path dilim = new Path();
                dilim.moveTo(160, 160);
                dilim.arcTo(new RectF(-160, -160, 480, 480), -90, xp * 359.9f);
                dilim.close();
                t.c.save();
                t.c.clipPath(dilim);
                t.parca(R.drawable.cizgi_altigen, renk);
                t.c.restore();
            }
            t.yaz(deger, 160, deger.length() > 2 ? 78 : 98);
        }
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, views(ctx));
    }

    static void updateAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        for (OvrWidget w : hepsi()) {
            int[] ids = w.ids(ctx, mgr);
            if (ids.length > 0) mgr.updateAppWidget(ids, w.views(ctx));
        }
    }

    ComponentName yer(Context ctx) { return new ComponentName(ctx, getClass()); }

    int[] ids(Context ctx, AppWidgetManager mgr) { return mgr.getAppWidgetIds(yer(ctx)); }

    RemoteViews views(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_ovr);
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String deger = deger(p);
        // "Telefon gibi" seçiliyse iki resim birden gider: telefonun teması uygulama kapalıyken de değişir
        if (Build.VERSION.SDK_INT >= 31 && "auto".equals(p.getString("tema", "dark")))
            v.setIcon(R.id.widget_img, "setImageIcon", Icon.createWithBitmap(resim(ctx, true)), Icon.createWithBitmap(resim(ctx, false)));
        else v.setImageViewBitmap(R.id.widget_img, resim(ctx, OvrPlugin.zemin(ctx) == ctx.getColor(R.color.gunduz)));
        v.setTextViewText(R.id.widget_ad, ad());
        v.setContentDescription(R.id.widget_img, ad() + (deger.isEmpty() ? " henüz yok" : " " + deger));
        Intent open = new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    Bitmap resim(Context ctx, boolean gunduz) {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Tahta t = new Tahta(ctx, gunduz);
        ciz(t, deger(p), p);
        return t.bmp;
    }

    /** 320 noktalık tahta; tek renkli çizgi parçalarını temanın tebeşir rengine boyayıp üst üste koyar. */
    static class Tahta {
        static final int PAY = 12, HARF_BOYU = 115; // harf_*.png: iki yandaki toz payı, büyük harfin yüksekliği
        static final int[] HARF = { R.drawable.harf_0, R.drawable.harf_1, R.drawable.harf_2, R.drawable.harf_3, R.drawable.harf_4, R.drawable.harf_5, R.drawable.harf_6, R.drawable.harf_7,
            R.drawable.harf_8, R.drawable.harf_9, R.drawable.harf_s, R.drawable.harf_a, R.drawable.harf_b, R.drawable.harf_c, R.drawable.harf_d, R.drawable.harf_e, R.drawable.harf_f };
        final Context ctx;
        final boolean gunduz;
        final Bitmap bmp;
        final Canvas c;
        final Paint boya = new Paint(Paint.FILTER_BITMAP_FLAG | Paint.ANTI_ALIAS_FLAG);

        Tahta(Context ctx, boolean gunduz) {
            this.ctx = ctx;
            this.gunduz = gunduz;
            bmp = oku(gunduz ? R.drawable.widget_zemin_gunduz : R.drawable.widget_zemin).copy(Bitmap.Config.ARGB_8888, true);
            c = new Canvas(bmp);
        }

        /** Uygulamadaki derece renkleri: s sarı, a beyaz (gündüz koyu), b ve c mavi, d kiremit, e ve f gri. */
        void renk(char k) {
            int r = k == 's' ? (gunduz ? 0xFF935C0A : 0xFFF7C26E) : k == 'a' ? (gunduz ? 0xFF1B2733 : 0xFFF0ECE2) : k == 'b' || k == 'c' ? (gunduz ? 0xFF2C5F7E : 0xFF9EBED0)
                : k == 'd' ? (gunduz ? 0xFFA24A1E : 0xFFE28E64) : gunduz ? 0xFF59636B : 0xFFA4ACB2;
            boya.setColorFilter(new PorterDuffColorFilter(r, PorterDuff.Mode.SRC_IN));
        }

        void parca(int id, char k) { renk(k); c.drawBitmap(oku(id), 0, 0, boya); }

        void yaz(String t, float y, float boy) {
            float k = boy / HARF_BOYU, x = 0;
            Bitmap[] h = new Bitmap[t.length()];
            for (int i = 0; i < h.length; i++) { h[i] = oku(HARF["0123456789SABCDEF".indexOf(t.charAt(i))]); x -= (h[i].getWidth() - 2 * PAY) * k; }
            x = 160 + x / 2 - PAY * k;
            renk('a');
            for (Bitmap b : h) {
                c.drawBitmap(b, null, new RectF(x, y - b.getHeight() * k / 2, x + b.getWidth() * k, y + b.getHeight() * k / 2), boya);
                x += (b.getWidth() - 2 * PAY) * k;
            }
        }

        Bitmap oku(int id) {
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inScaled = false;
            return BitmapFactory.decodeResource(ctx.getResources(), id, o);
        }
    }
}
