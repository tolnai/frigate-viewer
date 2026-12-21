package com.frigateviewer;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.pm.PackageManager;
import android.os.Build;
import android.util.Rational;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

import java.util.HashMap;
import java.util.Map;

/** Picture-in-picture: the app shrinks to a small window over the other apps. */
public class PipModule extends ReactContextBaseJavaModule {
    // Ratio of the window. Videos of other ratios get black bars.
    private static final Rational RATIO = new Rational(16, 9);

    // Enter picture-in-picture when the user leaves the app. Read by MainActivity before Android 12.
    static volatile boolean autoEnter = false;

    PipModule(ReactApplicationContext context) {
        super(context);
    }

    @NonNull
    @Override
    public String getName() {
        return "Pip";
    }

    private boolean isSupported() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && getReactApplicationContext().getPackageManager()
                        .hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE);
    }

    @Nullable
    @Override
    public Map<String, Object> getConstants() {
        Map<String, Object> constants = new HashMap<>();
        constants.put("supported", isSupported());
        return constants;
    }

    @Nullable
    private static PictureInPictureParams params(boolean auto) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            return null;
        }
        PictureInPictureParams.Builder builder = new PictureInPictureParams.Builder().setAspectRatio(RATIO);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            builder.setAutoEnterEnabled(auto);
        }
        return builder.build();
    }

    static boolean enter(Activity activity) {
        PictureInPictureParams params = params(autoEnter);
        if (params == null) {
            return false;
        }
        try {
            return activity.enterPictureInPictureMode(params);
        } catch (IllegalStateException e) {
            // Not supported on this device or turned off by the user.
            return false;
        }
    }

    @ReactMethod
    public void enter(Promise promise) {
        Activity activity = getCurrentActivity();
        if (activity == null || !isSupported()) {
            promise.resolve(false);
            return;
        }
        activity.runOnUiThread(() -> promise.resolve(enter(activity)));
    }

    /** Turns automatic picture-in-picture on or off, for example while a camera is shown. */
    @ReactMethod
    public void setAutoEnter(boolean on) {
        autoEnter = on;
        Activity activity = getCurrentActivity();
        if (activity == null || !isSupported() || Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                activity.setPictureInPictureParams(params(on));
            } catch (IllegalStateException e) {
                // Turned off by the user.
            }
        });
    }

    @ReactMethod
    public void isActive(Promise promise) {
        Activity activity = getCurrentActivity();
        promise.resolve(activity != null && activity.isInPictureInPictureMode());
    }
}
