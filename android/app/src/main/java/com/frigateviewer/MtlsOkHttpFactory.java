package com.frigateviewer;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;
import android.security.KeyChain;
import android.util.Log;

import androidx.annotation.Nullable;

import com.facebook.react.modules.network.OkHttpClientFactory;
import com.facebook.react.modules.network.ReactCookieJarContainer;

import java.io.IOException;
import java.net.InetAddress;
import java.net.Socket;
import java.security.KeyStore;
import java.security.Principal;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.concurrent.TimeUnit;

import javax.net.ssl.KeyManager;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSocketFactory;
import javax.net.ssl.TrustManager;
import javax.net.ssl.TrustManagerFactory;
import javax.net.ssl.X509KeyManager;
import javax.net.ssl.X509TrustManager;

import okhttp3.ConnectionPool;
import okhttp3.Dispatcher;
import okhttp3.OkHttpClient;
import okhttp3.internal.tls.OkHostnameVerifier;

/**
 * OkHttpClient setup shared by fetch(), <Image> (Fresco) and rn-fetch-blob (clips, share):
 * all of them get their client from OkHttpClientProvider.
 *
 * Server certificates are verified (system + user CAs, see network_security_config.xml), except
 * for the one host the user explicitly allowed to use a self-signed certificate.
 *
 * The client certificate comes from the Android KeyChain. It is sent only when the server asks
 * for it (CertificateRequest), so servers without mTLS are not affected.
 *
 * Settings are written by TlsModule and read on every handshake, so changes apply immediately.
 */
public class MtlsOkHttpFactory implements OkHttpClientFactory {
    private static final String TAG = "MtlsOkHttpFactory";
    static final String PREFS = "mtls";
    static final String KEY_ALIAS = "alias";
    static final String KEY_SELF_SIGNED_HOST = "selfSignedHost";
    static final String KEY_CERT_HOST = "certHost";

    // React Native creates several clients. A common pool lets TlsModule drop all open connections.
    static final ConnectionPool CONNECTION_POOL = new ConnectionPool();

    private final Context ctx;

    public MtlsOkHttpFactory(Context ctx) {
        this.ctx = ctx.getApplicationContext();
    }

    private boolean isHost(String key, String host) {
        String configured = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(key, null);
        return configured != null && configured.equalsIgnoreCase(host);
    }

    private boolean isSelfSignedAllowed(String host) {
        return isHost(KEY_SELF_SIGNED_HOST, host);
    }

    private static SSLSocketFactory socketFactory(@Nullable KeyManager km, TrustManager tm) throws Exception {
        SSLContext ssl = SSLContext.getInstance("TLS");
        ssl.init(km == null ? null : new KeyManager[]{km}, new TrustManager[]{tm}, null);
        return ssl.getSocketFactory();
    }

    @Override
    public OkHttpClient createNewNetworkModuleClient() {
        try {
            TrustManagerFactory tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
            tmf.init((KeyStore) null);
            X509TrustManager tm = (X509TrustManager) tmf.getTrustManagers()[0];
            KeyManager km = new KeyChainKeyManager(ctx);

            // The default of 5 is low for a list of cameras on one server.
            Dispatcher dispatcher = new Dispatcher();
            dispatcher.setMaxRequestsPerHost(16);

            return new OkHttpClient.Builder()
                    .dispatcher(dispatcher)
                    .connectTimeout(8, TimeUnit.SECONDS)
                    .readTimeout(0, TimeUnit.MILLISECONDS)
                    .writeTimeout(0, TimeUnit.MILLISECONDS)
                    .connectionPool(CONNECTION_POOL)
                    .cookieJar(new ReactCookieJarContainer())
                    .sslSocketFactory(
                            new PerHostSocketFactory(
                                    socketFactory(null, tm),
                                    socketFactory(km, tm),
                                    socketFactory(km, new TrustAllManager())),
                            tm)
                    .hostnameVerifier((host, session) ->
                            isSelfSignedAllowed(host) || OkHostnameVerifier.INSTANCE.verify(host, session))
                    .build();
        } catch (Exception e) {
            Log.e(TAG, "init failed", e);
            throw new RuntimeException(e);
        }
    }

    /**
     * Skips certificate verification only for the host with the self-signed exception, and sends
     * the client certificate only to the configured server, not to every host that asks for it.
     */
    private class PerHostSocketFactory extends SSLSocketFactory {
        private final SSLSocketFactory strict;
        private final SSLSocketFactory withCertificate;
        private final SSLSocketFactory trustAll;

        PerHostSocketFactory(SSLSocketFactory strict, SSLSocketFactory withCertificate, SSLSocketFactory trustAll) {
            this.strict = strict;
            this.withCertificate = withCertificate;
            this.trustAll = trustAll;
        }

        // The only overload used by OkHttp.
        @Override
        public Socket createSocket(Socket s, String host, int port, boolean autoClose) throws IOException {
            SSLSocketFactory factory = isSelfSignedAllowed(host)
                    ? trustAll
                    : isHost(KEY_CERT_HOST, host) ? withCertificate : strict;
            return factory.createSocket(s, host, port, autoClose);
        }

        @Override public String[] getDefaultCipherSuites() { return strict.getDefaultCipherSuites(); }
        @Override public String[] getSupportedCipherSuites() { return strict.getSupportedCipherSuites(); }
        @Override public Socket createSocket(String host, int port) throws IOException { return strict.createSocket(host, port); }
        @Override public Socket createSocket(String host, int port, InetAddress localHost, int localPort) throws IOException { return strict.createSocket(host, port, localHost, localPort); }
        @Override public Socket createSocket(InetAddress host, int port) throws IOException { return strict.createSocket(host, port); }
        @Override public Socket createSocket(InetAddress host, int port, InetAddress localHost, int localPort) throws IOException { return strict.createSocket(host, port, localHost, localPort); }
    }

    @SuppressLint({"CustomX509TrustManager", "TrustAllX509TrustManager"})
    private static class TrustAllManager implements X509TrustManager {
        @Override public void checkClientTrusted(X509Certificate[] chain, String authType) {}
        @Override public void checkServerTrusted(X509Certificate[] chain, String authType) {}
        @Override public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
    }

    /** KeyManager that reads the alias from SharedPreferences on every handshake. */
    static class KeyChainKeyManager implements X509KeyManager {
        private final Context ctx;
        private volatile String cachedAlias;
        private volatile PrivateKey cachedKey;
        private volatile X509Certificate[] cachedChain;

        KeyChainKeyManager(Context ctx) { this.ctx = ctx; }

        private String alias() {
            SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            String a = p.getString(KEY_ALIAS, null);
            return (a == null || a.isEmpty()) ? null : a;
        }

        @Override
        public String chooseClientAlias(String[] keyType, Principal[] issuers, Socket socket) {
            return alias(); // null: no client certificate is sent
        }

        @Override
        public X509Certificate[] getCertificateChain(String alias) {
            load(alias);
            return cachedChain;
        }

        @Override
        public PrivateKey getPrivateKey(String alias) {
            load(alias);
            return cachedKey;
        }

        // Handshakes run on an OkHttp thread, so the blocking KeyChain calls are fine here.
        private synchronized void load(String alias) {
            if (alias == null || alias.equals(cachedAlias)) return;
            try {
                cachedKey = KeyChain.getPrivateKey(ctx, alias);
                cachedChain = KeyChain.getCertificateChain(ctx, alias);
                cachedAlias = alias;
            } catch (Exception e) {
                Log.e(TAG, "KeyChain load failed for " + alias, e);
            }
        }

        @Override public String[] getClientAliases(String keyType, Principal[] issuers) { String a = alias(); return a == null ? null : new String[]{a}; }
        @Override public String chooseServerAlias(String keyType, Principal[] issuers, Socket socket) { return null; }
        @Override public String[] getServerAliases(String keyType, Principal[] issuers) { return null; }
    }
}
