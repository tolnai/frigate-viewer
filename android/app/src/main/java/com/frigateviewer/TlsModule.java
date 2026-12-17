package com.frigateviewer;

import android.app.Activity;
import android.content.Context;
import android.security.KeyChain;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;

/** Lets the JS server settings control the TLS behaviour of MtlsOkHttpFactory. */
public class TlsModule extends ReactContextBaseJavaModule {
    TlsModule(ReactApplicationContext context) {
        super(context);
    }

    @NonNull
    @Override
    public String getName() {
        return "Tls";
    }

    @ReactMethod
    public void configure(@Nullable String host, boolean allowSelfSigned, @Nullable String clientCertAlias) {
        getReactApplicationContext()
                .getSharedPreferences(MtlsOkHttpFactory.PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(MtlsOkHttpFactory.KEY_SELF_SIGNED_HOST, allowSelfSigned ? host : null)
                .putString(MtlsOkHttpFactory.KEY_CERT_HOST, clientCertAlias == null ? null : host)
                .putString(MtlsOkHttpFactory.KEY_ALIAS, clientCertAlias)
                .apply();
        MtlsOkHttpFactory.CONNECTION_POOL.evictAll();
    }

    /** Opens the system certificate picker. Resolves to null when the user cancels. */
    @ReactMethod
    public void chooseClientCertificate(Promise promise) {
        Activity activity = getCurrentActivity();
        if (activity == null) {
            promise.resolve(null);
            return;
        }
        KeyChain.choosePrivateKeyAlias(activity, promise::resolve, null, null, null, -1, null);
    }
}
