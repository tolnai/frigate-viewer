package com.frigateviewer;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;

import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.modules.network.ForwardingCookieHandler;
import com.facebook.react.modules.network.OkHttpClientProvider;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import okhttp3.HttpUrl;
import okhttp3.JavaNetCookieJar;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.Response;
import okhttp3.ResponseBody;

/**
 * Lets VLC play recordings through the HTTP client of the app. VLC itself can't send login
 * cookies or a client certificate, and rejects self-signed certificates. It also keeps the
 * password out of the URLs given to VLC.
 *
 * It listens only on the loopback interface. Other apps can reach that too, so every URL has a
 * random token. Only GET and HEAD requests are forwarded, and only to the configured server.
 */
public class StreamProxyModule extends ReactContextBaseJavaModule {
    private static final int MAX_HEADER_SIZE = 16 * 1024;
    private static final int HEADER_TIMEOUT = 10000;
    private static final String[] RESPONSE_HEADERS = {"Content-Type", "Content-Range", "Accept-Ranges"};

    private final ExecutorService executor = Executors.newCachedThreadPool();
    private final String pathPrefix;
    @Nullable private ServerSocket serverSocket;
    @Nullable private volatile HttpUrl upstream;
    @Nullable private volatile String authorization;

    StreamProxyModule(ReactApplicationContext context) {
        super(context);
        byte[] token = new byte[16];
        new SecureRandom().nextBytes(token);
        StringBuilder prefix = new StringBuilder("/");
        for (byte b : token) {
            prefix.append(String.format(Locale.ROOT, "%02x", b));
        }
        pathPrefix = prefix.append("/").toString();
    }

    @NonNull
    @Override
    public String getName() {
        return "StreamProxy";
    }

    /** Resolves to the URL prefix that stands for the base URL of the server. */
    @ReactMethod
    public void start(Promise promise) {
        try {
            if (serverSocket == null) {
                ServerSocket socket = new ServerSocket(0, 50, InetAddress.getByName("127.0.0.1"));
                serverSocket = socket;
                executor.execute(() -> accept(socket));
            }
            promise.resolve("http://127.0.0.1:" + serverSocket.getLocalPort() + pathPrefix);
        } catch (IOException e) {
            promise.reject("stream_proxy", e);
        }
    }

    @ReactMethod
    public void configure(@Nullable String baseUrl, @Nullable String authorization) {
        this.upstream = baseUrl == null ? null : HttpUrl.parse(baseUrl);
        this.authorization = authorization;
    }

    @Override
    public void invalidate() {
        try {
            if (serverSocket != null) {
                serverSocket.close();
            }
        } catch (IOException ignored) {
            // The socket is not used anymore.
        }
        executor.shutdownNow();
    }

    private void accept(ServerSocket socket) {
        while (!socket.isClosed()) {
            try {
                Socket client = socket.accept();
                executor.execute(() -> handle(client));
            } catch (IOException e) {
                return;
            }
        }
    }

    private void handle(Socket client) {
        try (Socket socket = client) {
            socket.setSoTimeout(HEADER_TIMEOUT);
            String[] lines = readHeader(socket.getInputStream()).split("\r\n");
            String[] requestLine = lines[0].split(" ");
            OutputStream output = socket.getOutputStream();
            if (requestLine.length != 3 || !isAllowed(requestLine[1])) {
                writeStatus(output, 403, "Forbidden");
                return;
            }
            String method = requestLine[0];
            HttpUrl url = resolve(requestLine[1].substring(pathPrefix.length()));
            if (url == null || !(method.equals("GET") || method.equals("HEAD"))) {
                writeStatus(output, 400, "Bad Request");
                return;
            }
            forward(method, url, findHeader(lines, "range"), output);
        } catch (IOException e) {
            // VLC closes the connection when it seeks or stops.
        }
    }

    private static String readHeader(InputStream stream) throws IOException {
        InputStream input = new BufferedInputStream(stream);
        StringBuilder header = new StringBuilder();
        while (header.indexOf("\r\n\r\n", Math.max(0, header.length() - 4)) < 0) {
            int c = input.read();
            if (c < 0 || header.length() >= MAX_HEADER_SIZE) {
                throw new IOException("Invalid request");
            }
            header.append((char) c);
        }
        return header.toString();
    }

    @Nullable
    private static String findHeader(String[] lines, String name) {
        for (int i = 1; i < lines.length; i++) {
            int colon = lines[i].indexOf(':');
            if (colon > 0 && lines[i].substring(0, colon).trim().equalsIgnoreCase(name)) {
                return lines[i].substring(colon + 1).trim();
            }
        }
        return null;
    }

    private boolean isAllowed(String target) {
        return target.length() > pathPrefix.length() && MessageDigest.isEqual(
                target.substring(0, pathPrefix.length()).getBytes(StandardCharsets.UTF_8),
                pathPrefix.getBytes(StandardCharsets.UTF_8));
    }

    /** URL on the server. Null when the path leads out of the base URL. */
    @Nullable
    private HttpUrl resolve(String path) {
        HttpUrl base = upstream;
        HttpUrl url = base == null ? null : HttpUrl.parse(base + path);
        return url != null
                && url.scheme().equals(base.scheme())
                && url.host().equals(base.host())
                && url.port() == base.port()
                && url.encodedPath().startsWith(base.encodedPath()) ? url : null;
    }

    private void forward(String method, HttpUrl url, @Nullable String range, OutputStream output) throws IOException {
        OkHttpClient client = OkHttpClientProvider.getOkHttpClient().newBuilder()
                // A redirect leads to a login page, not to a video.
                .followRedirects(false)
                .cookieJar(new JavaNetCookieJar(new ForwardingCookieHandler(getReactApplicationContext())))
                .build();
        Request.Builder request = new Request.Builder().url(url).method(method, null)
                .header("Accept-Encoding", "identity");
        if (range != null) {
            request.header("Range", range);
        }
        String auth = authorization;
        if (auth != null) {
            request.header("Authorization", auth);
        }
        try (Response response = client.newCall(request.build()).execute()) {
            if (response.isRedirect()) {
                writeStatus(output, 502, "Bad Gateway");
                return;
            }
            StringBuilder header = new StringBuilder("HTTP/1.1 ").append(response.code()).append(" Proxied\r\n");
            for (String name : RESPONSE_HEADERS) {
                String value = response.header(name);
                if (value != null) {
                    header.append(name).append(": ").append(value).append("\r\n");
                }
            }
            String length = response.header("Content-Length");
            if (length != null) {
                header.append("Content-Length: ").append(length).append("\r\n");
            }
            output.write(header.append("Connection: close\r\n\r\n").toString().getBytes(StandardCharsets.ISO_8859_1));
            ResponseBody body = response.body();
            if (body != null && method.equals("GET")) {
                byte[] buffer = new byte[64 * 1024];
                InputStream input = body.byteStream();
                for (int read; (read = input.read(buffer)) >= 0; ) {
                    output.write(buffer, 0, read);
                }
            }
            output.flush();
        }
    }

    private static void writeStatus(OutputStream output, int code, String message) throws IOException {
        output.write(("HTTP/1.1 " + code + " " + message + "\r\nContent-Length: 0\r\nConnection: close\r\n\r\n")
                .getBytes(StandardCharsets.ISO_8859_1));
        output.flush();
    }
}
