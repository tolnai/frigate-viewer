package com.frigateviewer;

import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import android.view.WindowManager;

import androidx.annotation.NonNull;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

/**
 * Alarm when the live view stops, and keeping the screen on while the live view is open.
 * The alarm is a notification, so Android plays the sound or only vibrates by the ringer mode
 * of the phone, and keeps quiet when Do Not Disturb is on.
 */
public class LiveAlarmModule extends ReactContextBaseJavaModule {
    private static final String CHANNEL = "live_stopped";
    private static final int ID = 1;

    LiveAlarmModule(ReactApplicationContext context) {
        super(context);
    }

    @NonNull
    @Override
    public String getName() {
        return "LiveAlarm";
    }

    /** Shows the notification of the camera, or alerts again if it is shown. */
    @ReactMethod
    public void show(String camera, String channelName, String title, String text) {
        ReactApplicationContext context = getReactApplicationContext();
        NotificationManagerCompat manager = NotificationManagerCompat.from(context);
        if (!manager.areNotificationsEnabled()) {
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL, channelName, NotificationManager.IMPORTANCE_HIGH);
            channel.enableVibration(true);
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        Intent intent = new Intent(context, MainActivity.class)
                .setAction(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_LAUNCHER);
        PendingIntent open = PendingIntent.getActivity(
                context, 0, intent, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_live_alarm)
                .setContentTitle(title)
                .setContentText(text)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setContentIntent(open)
                .setAutoCancel(true);
        try {
            manager.notify(camera, ID, notification.build());
        } catch (SecurityException e) {
            // The permission was taken away meanwhile.
        }
    }

    @ReactMethod
    public void hide(String camera) {
        NotificationManagerCompat.from(getReactApplicationContext()).cancel(camera, ID);
    }

    @ReactMethod
    public void keepScreenOn(boolean on) {
        Activity activity = getCurrentActivity();
        if (activity == null) {
            return;
        }
        activity.runOnUiThread(() -> {
            if (on) {
                activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } else {
                activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
        });
    }
}
