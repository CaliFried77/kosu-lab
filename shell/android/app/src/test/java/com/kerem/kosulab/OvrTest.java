package com.kerem.kosulab;

import static org.junit.Assert.*;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.TypedArray;
import android.graphics.Bitmap;
import android.view.ContextThemeWrapper;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/** Ana ekran widget'larının resmi ve açılış ekranının zemini. Resimler build/ovr-*.png olarak da bakılabilir. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 34)
public class OvrTest {
    final Context ctx = RuntimeEnvironment.getApplication();

    int splash(int stil) {
        TypedArray a = new ContextThemeWrapper(ctx, stil).obtainStyledAttributes(new int[] { android.R.attr.windowSplashScreenBackground });
        int c = a.getColor(0, 0);
        a.recycle();
        return c;
    }

    int zemin(String t) {
        ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putString("tema", t).commit();
        return OvrPlugin.zemin(ctx);
    }

    /** Değer yokken yalnız çizgi, varken yazı; iki temada da. */
    void dene(OvrWidget w, String tur, Object bos, Object... degerler) throws Exception {
        for (boolean gunduz : new boolean[] { false, true }) {
            Bitmap b0 = resim(w, tur, bos, gunduz);
            for (Object d : degerler) {
                Bitmap b = resim(w, tur, d, gunduz);
                assertEquals(320, b.getWidth());
                assertFalse(tur + " " + d + " yazıyor", b.sameAs(b0));
                assertEquals("çizginin dışına taşmaz", b0.getPixel(4, 160), b.getPixel(4, 160));
            }
        }
    }

    Bitmap resim(OvrWidget w, String tur, Object d, boolean gunduz) throws Exception {
        SharedPreferences.Editor e = ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit();
        (d instanceof String ? e.putString(tur, (String) d) : e.putInt(tur, (Integer) d)).commit();
        Bitmap b = w.resim(ctx, gunduz);
        try (FileOutputStream o = new FileOutputStream(new File("build/ovr-" + tur + "-" + d + (gunduz ? "-gunduz" : "-gece") + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        return b;
    }

    @Test
    public void widgetlar() throws Exception {
        OvrWidget puan = new OvrWidget(), derece = new OvrWidget.Derece(), seviye = new OvrWidget.Seviye();
        dene(puan, "ovr", -1, 0, 7, 58, 99);
        assertTrue("99'dan büyük puan 99 yazar", resim(puan, "ovr", 130, false).sameAs(resim(puan, "ovr", 99, false)));
        dene(derece, "derece", "", "S", "A", "B", "C", "D", "E", "F");
        ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putFloat("xp", .62f).putString("metal", "c").commit();
        dene(seviye, "seviye", 0, 1, 47, 188);
        Bitmap dolmamis = resim(seviye, "seviye", 47, false);
        ctx.getSharedPreferences(OvrWidget.PREFS, Context.MODE_PRIVATE).edit().putFloat("xp", .9f).commit();
        assertFalse("altıgen ilerlemeyle dolar", resim(seviye, "seviye", 47, false).sameAs(dolmamis));
    }

    /** Üç widget'ın kendisi kurulur; "Telefon gibi" görünümünde iki resimle. */
    @Test
    public void kurulum() {
        for (String t : new String[] { "dark", "light", "auto" }) {
            zemin(t);
            for (OvrWidget w : OvrWidget.hepsi()) {
                View v = w.views(ctx).apply(ctx, new FrameLayout(ctx));
                assertEquals(w.ad(), ((TextView) v.findViewById(R.id.widget_ad)).getText().toString());
                assertNotNull(((ImageView) v.findViewById(R.id.widget_img)).getDrawable());
            }
        }
    }

    void acilis(int telefon) {
        int gece = 0xFF080D13, gunduz = 0xFFF7F8F7;
        assertEquals(gece, splash(R.style.AppTheme_NoActionBarLaunch));
        assertEquals(gunduz, splash(R.style.AppTheme_NoActionBarLaunch_Gunduz));
        assertEquals(telefon, splash(R.style.AppTheme_NoActionBarLaunch_Telefon));
        assertEquals(gece, zemin("dark"));
        assertEquals(gunduz, zemin("light"));
        assertEquals(telefon, zemin("auto"));
    }

    @Test
    @Config(sdk = 34, qualifiers = "notnight")
    public void acilisGunduzTelefon() { acilis(0xFFF7F8F7); }

    @Test
    @Config(sdk = 34, qualifiers = "night")
    public void acilisGeceTelefon() { acilis(0xFF080D13); }
}
