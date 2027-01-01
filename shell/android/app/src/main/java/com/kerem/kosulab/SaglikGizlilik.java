package com.kerem.kosulab;

import android.app.Activity;
import android.os.Bundle;
import android.widget.ScrollView;
import android.widget.TextView;

/** Health Connect izin penceresindeki "gizlilik politikası" bağlantısı bunu açar. Android, böyle bir sayfası olmayan uygulamaya sağlık izni vermez. */
public class SaglikGizlilik extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        TextView t = new TextView(this);
        int p = (int) (24 * getResources().getDisplayMetrics().density);
        t.setPadding(p, p, p, p);
        t.setTextSize(16);
        t.setLineSpacing(0, 1.3f);
        t.setText(R.string.saglik_gizlilik);
        ScrollView s = new ScrollView(this);
        s.setFitsSystemWindows(true);
        s.addView(t);
        setContentView(s);
    }
}
