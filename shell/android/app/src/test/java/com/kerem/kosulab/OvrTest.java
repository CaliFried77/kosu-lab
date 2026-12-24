package com.kerem.kosulab;

import static org.junit.Assert.*;

import android.content.Context;
import android.content.res.TypedArray;
import android.graphics.Bitmap;
import android.view.ContextThemeWrapper;
import java.io.File;
import java.io.FileOutputStream;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

/** Ana ekran bileşeninin resmi ve açılış ekranının zemini. Resimler build/ovr-*.png olarak da bakılabilir. */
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

    @Test
    public void madalya() throws Exception {
        Bitmap bos = OvrWidget.medal(ctx, -1);
        for (int v : new int[] { -1, 0, 7, 44, 58, 99, 130 }) {
            Bitmap b = OvrWidget.medal(ctx, v);
            assertEquals(320, b.getWidth());
            assertEquals("puan " + v + (v < 0 ? " yokken altıgen boş" : " yazıyor"), v < 0, b.sameAs(bos));
            assertEquals("çerçevenin dışına taşmaz", bos.getPixel(30, 160), b.getPixel(30, 160));
            try (FileOutputStream o = new FileOutputStream(new File("build/ovr-" + v + ".png"))) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        }
        assertTrue("99'dan büyük puan 99 yazar", OvrWidget.medal(ctx, 130).sameAs(OvrWidget.medal(ctx, 99)));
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
