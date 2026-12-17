package com.frigateviewer;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;

import androidx.annotation.NonNull;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.modules.core.DeviceEventManagerModule;

/** Name of the connected Wi-Fi. Android gives it only to apps with location permission. */
public class NetworkModule extends ReactContextBaseJavaModule {
    private static final String UNKNOWN_SSID = "<unknown ssid>";

    private final ConnectivityManager.NetworkCallback callback = new ConnectivityManager.NetworkCallback() {
        @Override
        public void onAvailable(@NonNull Network network) {
            emitWifiChanged();
        }

        @Override
        public void onLost(@NonNull Network network) {
            emitWifiChanged();
        }
    };

    NetworkModule(ReactApplicationContext context) {
        super(context);
    }

    @NonNull
    @Override
    public String getName() {
        return "Network";
    }

    private ConnectivityManager connectivityManager() {
        return (ConnectivityManager) getReactApplicationContext().getSystemService(Context.CONNECTIVITY_SERVICE);
    }

    @Override
    public void initialize() {
        connectivityManager().registerNetworkCallback(
                new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build(),
                callback);
    }

    @Override
    public void invalidate() {
        connectivityManager().unregisterNetworkCallback(callback);
    }

    private void emitWifiChanged() {
        if (getReactApplicationContext().hasActiveReactInstance()) {
            getReactApplicationContext()
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                    .emit("wifiChanged", null);
        }
    }

    /** Resolves to null without Wi-Fi, location permission, or when location is turned off. */
    @ReactMethod
    @SuppressWarnings("deprecation") // The replacement reports the name only in a callback.
    public void getSsid(Promise promise) {
        WifiManager wifi = (WifiManager) getReactApplicationContext().getApplicationContext()
                .getSystemService(Context.WIFI_SERVICE);
        WifiInfo info = wifi.getConnectionInfo();
        String ssid = info == null ? null : info.getSSID();
        if (ssid == null || ssid.equals(UNKNOWN_SSID)) {
            promise.resolve(null);
        } else {
            promise.resolve(ssid.replaceAll("^\"|\"$", ""));
        }
    }
}
