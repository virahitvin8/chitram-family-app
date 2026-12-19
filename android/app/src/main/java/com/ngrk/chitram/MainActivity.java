package com.ngrk.chitram;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int NOTIFICATION_PERM_CODE = 1002;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(FamilyPlayerNativePlugin.class);
        super.onCreate(savedInstanceState);

        // Only notifications may prompt politely on first launch;
        // camera/mic/location are requested when the user starts a call or opts into Family Map.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[] { Manifest.permission.POST_NOTIFICATIONS },
                        NOTIFICATION_PERM_CODE
                );
            }
        }
    }
}
