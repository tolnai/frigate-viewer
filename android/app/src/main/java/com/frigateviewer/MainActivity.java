package com.frigateviewer;

import android.os.Bundle;
import android.view.View;
import androidx.annotation.Nullable;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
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
}
