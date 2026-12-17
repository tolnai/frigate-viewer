package com.frigateviewer;

import android.content.Intent;
import android.net.Uri;

import androidx.annotation.NonNull;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.drawable.IconCompat;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

/** Adds shortcuts to the home screen that open the app with a URL. */
public class ShortcutModule extends ReactContextBaseJavaModule {
    ShortcutModule(ReactApplicationContext context) {
        super(context);
    }

    @NonNull
    @Override
    public String getName() {
        return "Shortcut";
    }

    /** Asks the launcher to add the shortcut. Resolves to false when the launcher can't do that. */
    @ReactMethod
    public void pin(String url, String label, Promise promise) {
        ReactApplicationContext context = getReactApplicationContext();
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url), context, MainActivity.class);
        ShortcutInfoCompat shortcut = new ShortcutInfoCompat.Builder(context, url)
                .setShortLabel(label)
                .setIcon(IconCompat.createWithResource(context, R.mipmap.ic_launcher))
                .setIntent(intent)
                .build();
        promise.resolve(ShortcutManagerCompat.requestPinShortcut(context, shortcut, null));
    }
}
