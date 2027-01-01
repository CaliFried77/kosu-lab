package com.kerem.kosulab;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(OvrPlugin.class);
        registerPlugin(KosuPlugin.class);
        registerPlugin(SaglikPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        if (bridge != null) bridge.getWebView().setBackgroundColor(OvrPlugin.zemin(this)); // sayfa çizilene kadar beyaz görünmesin
    }
}
