package com.alvaronarmer.kawaiinihongo;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final String APP_HOST = "kawaii.nihongo.local";
    private static final String APP_URL = "https://" + APP_HOST + "/index.html";

    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setWebViewClient(new LocalAssetClient(this));
        webView.addJavascriptInterface(new AndroidHaptics(this), "AndroidHaptics");

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        // Every asset is served by LocalAssetClient.shouldInterceptRequest; no file:// or content:// needed.
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);

        setContentView(webView);
        webView.loadUrl(APP_URL);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        super.onBackPressed();
    }

    /** Exposed to JS as window.AndroidHaptics; patterns mirror src/features/ui/feedback.ts. */
    private static final class AndroidHaptics {
        private final Vibrator vibrator;

        AndroidHaptics(Context context) {
            this.vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
        }

        @JavascriptInterface
        public void vibrate(String kind) {
            if (vibrator == null || !vibrator.hasVibrator()) {
                return;
            }
            long[] pattern;
            if ("success".equals(kind)) {
                pattern = new long[] {0, 35, 65, 21};
            } else if ("error".equals(kind)) {
                pattern = new long[] {0, 27, 45, 50};
            } else {
                pattern = null;
            }
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    vibrator.vibrate(pattern == null
                            ? VibrationEffect.createOneShot(20, VibrationEffect.DEFAULT_AMPLITUDE)
                            : VibrationEffect.createWaveform(pattern, -1));
                } else if (pattern == null) {
                    vibrator.vibrate(20);
                } else {
                    vibrator.vibrate(pattern, -1);
                }
            } catch (RuntimeException ignored) {
                // Haptics are decorative; never crash the JS bridge thread.
            }
        }
    }

    private static final class LocalAssetClient extends WebViewClient {
        private final Activity activity;
        private final AssetManager assets;

        LocalAssetClient(Activity activity) {
            this.activity = activity;
            this.assets = activity.getAssets();
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return openExternally(request.getUrl());
        }

        @SuppressWarnings("deprecation")
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return openExternally(Uri.parse(url));
        }

        /**
         * Links outside the bundled app (Instagram, GitHub, PayPal...) go to the system browser/app.
         * Only http(s) is handed out; other schemes (intent:, file:, tel:...) are dropped.
         */
        private boolean openExternally(Uri uri) {
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.US);
            if ("https".equals(scheme) && APP_HOST.equals(uri.getHost())) {
                return false;
            }
            if (!"https".equals(scheme) && !"http".equals(scheme)) {
                return true;
            }
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.addCategory(Intent.CATEGORY_BROWSABLE);
                activity.startActivity(intent);
            } catch (ActivityNotFoundException ignored) {
                // No app can handle the link; stay in the app rather than navigating away.
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            String host = request.getUrl().getHost();
            if (!APP_HOST.equals(host)) {
                return super.shouldInterceptRequest(view, request);
            }

            String path = request.getUrl().getPath();
            if (path == null || "/".equals(path)) {
                path = "/index.html";
            }
            if (path.contains("..")) {
                // Never resolve outside assets/public.
                return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
            }

            return openAsset(path);
        }

        private WebResourceResponse openAsset(String urlPath) {
            String assetPath = "public" + urlPath;
            try {
                InputStream stream = assets.open(assetPath);
                return new WebResourceResponse(mimeType(assetPath), "UTF-8", stream);
            } catch (IOException missing) {
                try {
                    InputStream stream = assets.open("public/index.html");
                    return new WebResourceResponse("text/html", "UTF-8", stream);
                } catch (IOException fallbackMissing) {
                    return null;
                }
            }
        }

        private String mimeType(String path) {
            String extension = MimeTypeMap.getFileExtensionFromUrl(path).toLowerCase(Locale.US);
            String type = MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension);
            if (type != null) {
                return type;
            }
            if (path.endsWith(".js")) {
                return "application/javascript";
            }
            if (path.endsWith(".css")) {
                return "text/css";
            }
            if (path.endsWith(".webmanifest")) {
                return "application/manifest+json";
            }
            return "text/plain";
        }
    }
}
