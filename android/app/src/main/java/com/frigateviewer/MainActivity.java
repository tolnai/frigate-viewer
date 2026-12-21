package com.frigateviewer;

import android.content.res.Configuration;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.lifecycle.Lifecycle;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactHost;
import com.facebook.react.bridge.ReactContext;
import com.lunarr.vlcplayer.VLCPlayerView;
import com.reactnativenavigation.NavigationActivity;

public class MainActivity extends NavigationActivity {
    private static final int[] SIDE_TYPES = {
        WindowInsetsCompat.Type.statusBars(),
        WindowInsetsCompat.Type.navigationBars(),
        WindowInsetsCompat.Type.captionBar(),
        WindowInsetsCompat.Type.displayCutout(),
    };

    @Override
    public void onPostCreate(@Nullable Bundle savedInstanceState) {
        super.onPostCreate(savedInstanceState);
        // In landscape the navigation bar and the camera cutout are on the side. The navigation
        // library handles only the top and the bottom, so keep the screens out of the side bars.
        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, insets) -> {
            Insets all = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            view.setPadding(all.left, 0, all.right, 0);
            // The children get the insets without the sides, every type separately.
            Insets sides = Insets.of(all.left, 0, all.right, 0);
            WindowInsetsCompat.Builder builder = new WindowInsetsCompat.Builder(insets);
            for (int type : SIDE_TYPES) {
                builder.setInsets(type, Insets.max(
                        Insets.subtract(insets.getInsets(type), sides), Insets.NONE));
            }
            return builder.build();
        });
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        // Android 12 and newer enters picture-in-picture by itself, see PipModule.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && Build.VERSION.SDK_INT < Build.VERSION_CODES.S
                && PipModule.autoEnter) {
            PipModule.enter(this);
        }
    }

    @Nullable
    private ReactHost reactHost() {
        return ((ReactApplication) getApplication()).getReactHost();
    }

    // The app stays on the screen in picture-in-picture, but Android pauses it. React Native
    // stops updating a paused screen, so it is told that the app is shown.
    private void showReact() {
        ReactHost host = reactHost();
        if (host != null) {
            host.onHostResume(this, this);
        }
    }

    private void hideReact() {
        ReactHost host = reactHost();
        if (host != null) {
            host.onHostPause(this);
        }
        VLCPlayerView.onPictureInPictureClosed();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (isInPictureInPictureMode()) {
            showReact();
        }
    }

    @Override
    protected void onStart() {
        super.onStart();
        // Shown again after the screen was off.
        if (isInPictureInPictureMode()) {
            showReact();
        }
    }

    @Override
    public void onPictureInPictureModeChanged(boolean inPip, @NonNull Configuration newConfig) {
        super.onPictureInPictureModeChanged(inPip, newConfig);
        ReactHost host = reactHost();
        ReactContext context = host == null ? null : host.getCurrentReactContext();
        if (context != null) {
            context.emitDeviceEvent("pipModeChanged", inPip);
        }
        // Closing the window stops the activity: the app is in the background.
        if (!inPip && !getLifecycle().getCurrentState().isAtLeast(Lifecycle.State.STARTED)) {
            hideReact();
        }
    }

    @Override
    protected void onStop() {
        super.onStop();
        // The window was closed, or the screen turned off.
        if (isInPictureInPictureMode()) {
            hideReact();
        }
    }
}
