package com.ahmedelmadni.brainy;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

/**
 * Phones retain the portrait UI. Large-screen devices (smallest width >= 600dp)
 * follow the user's rotation setting, so tablets work in both orientations.
 * Android 16+ can override orientation restrictions on large screens.
 */
public class MainActivity extends BridgeActivity {
    private static final int TABLET_MIN_WIDTH_DP = 600;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        final int smallestWidthDp = getResources().getConfiguration().smallestScreenWidthDp;
        setRequestedOrientation(
            smallestWidthDp >= TABLET_MIN_WIDTH_DP
                ? ActivityInfo.SCREEN_ORIENTATION_USER
                : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        );
        super.onCreate(savedInstanceState);
    }
}
