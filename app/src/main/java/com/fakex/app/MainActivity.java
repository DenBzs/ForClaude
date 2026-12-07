package com.fakex.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

public class MainActivity extends Activity {

    private static final String HOME_URL = "https://fakex-play.pages.dev/";
    private static final String HOME_HOST = "fakex-play.pages.dev";
    private static final int REQ_FILE = 1;

    private FrameLayout root;
    private WebView webView;
    private ValueCallback<Uri[]> fileCallback;
    private boolean clearHistoryOnLoad;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);

        // Android 15+ 는 화면이 상태바/내비바 아래까지 강제로 깔리므로, 시스템 바·키보드만큼 여백을 준다.
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return WindowInsets.CONSUMED;
            });
        }
        applyBarColor(isNightMode() ? Color.BLACK : Color.WHITE);

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        // 캐시는 서버 지시를 따른다(사이트가 no-cache 를 보내므로 실행할 때마다 최신 버전을 확인함).
        s.setCacheMode(WebSettings.LOAD_DEFAULT);

        CookieManager.getInstance().setAcceptCookie(true);
        webView.addJavascriptInterface(new Bridge(), "FakeXApp");
        webView.setWebViewClient(new Client());
        webView.setWebChromeClient(new Chrome());
        webView.setDownloadListener((url, ua, cd, mime, len) -> {
            if (url.startsWith("http")) openExternal(Uri.parse(url));
        });

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(HOME_URL);
        }
    }

    // ---------- 웹뷰 탐색 ----------

    private class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String scheme = uri.getScheme();
            if (("https".equals(scheme) || "http".equals(scheme)) && HOME_HOST.equals(uri.getHost())) {
                return false;
            }
            if ("about".equals(scheme) || "data".equals(scheme) || "blob".equals(scheme)) {
                return false;
            }
            // 다른 사이트 링크는 외부 브라우저(앱)로
            openExternal(uri);
            return true;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (clearHistoryOnLoad && url.startsWith(HOME_URL)) {
                clearHistoryOnLoad = false;
                view.clearHistory();
            }
            Uri uri = Uri.parse(url);
            if (HOME_HOST.equals(uri.getHost())) {
                view.evaluateJavascript(INJECT_JS, null);
            }
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) showOfflinePage();
        }
    }

    private void showOfflinePage() {
        clearHistoryOnLoad = true;
        String html = "<!doctype html><html lang='ko'><head><meta charset='utf-8'>"
                + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                + "<style>"
                + ":root{color-scheme:light dark}"
                + "body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;"
                + "justify-content:center;gap:16px;font-family:sans-serif;background:#fff;color:#0f1419;padding:24px;box-sizing:border-box;text-align:center}"
                + "@media (prefers-color-scheme:dark){body{background:#000;color:#e7e9ea}}"
                + "p{margin:0;opacity:.7;font-size:15px}"
                + "button{font-size:16px;font-weight:700;padding:12px 28px;border:0;border-radius:999px;background:#1d9bf0;color:#fff}"
                + "</style></head><body>"
                + "<h2 style='margin:0'>연결할 수 없어요</h2>"
                + "<p>인터넷 연결을 확인한 뒤 다시 시도해 주세요.</p>"
                + "<button onclick=\"location.href='" + HOME_URL + "'\">다시 시도</button>"
                + "</body></html>";
        webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    private void openExternal(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "이 링크를 열 수 있는 앱이 없어요", Toast.LENGTH_SHORT).show();
        }
    }

    // ---------- 파일 선택 (사진·백업 불러오기) ----------

    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;

            Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            String[] mimes = toMimeTypes(params.getAcceptTypes());
            if (mimes.length > 0) intent.putExtra(Intent.EXTRA_MIME_TYPES, mimes);
            if (params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) {
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
            }
            try {
                startActivityForResult(intent, REQ_FILE);
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                return false;
            }
            return true;
        }
    }

    // accept 속성(".json,image/png" 등)을 MIME 타입 목록으로 바꾼다.
    private static String[] toMimeTypes(String[] accept) {
        List<String> out = new ArrayList<>();
        if (accept != null) {
            for (String group : accept) {
                for (String a : group.split(",")) {
                    a = a.trim().toLowerCase();
                    if (a.isEmpty()) continue;
                    if (a.startsWith(".")) {
                        String m = MimeTypeMap.getSingleton().getMimeTypeFromExtension(a.substring(1));
                        if (m == null && a.equals(".json")) m = "application/json";
                        a = m;
                    }
                    if (a != null && !out.contains(a)) out.add(a);
                }
            }
        }
        // .json 파일이 octet-stream 으로 잡히는 기기가 있어 함께 허용
        if (out.contains("application/json") && !out.contains("application/octet-stream")) {
            out.add("application/octet-stream");
        }
        return out.toArray(new String[0]);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE && fileCallback != null) {
            Uri[] result = null;
            if (resultCode == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int n = data.getClipData().getItemCount();
                    result = new Uri[n];
                    for (int i = 0; i < n; i++) result[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) {
                    result = new Uri[]{data.getData()};
                }
            }
            fileCallback.onReceiveValue(result);
            fileCallback = null;
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // ---------- 웹 페이지 ↔ 앱 다리 ----------

    // 1) 사이트의 theme-color 를 상태바 색에 반영  2) blob 다운로드(백업·음성 파일)를 다운로드 폴더에 저장
    private static final String INJECT_JS = "(function(){"
            + "if(window.__fxInit)return;window.__fxInit=1;"
            + "function tc(){var e=document.querySelector('meta[name=theme-color]');"
            + "if(e)FakeXApp.setThemeColor(e.getAttribute('content')||'');}"
            + "tc();new MutationObserver(tc).observe(document.head,{subtree:true,childList:true,attributes:true,attributeFilter:['content']});"
            // 사이트 CSP(connect-src)가 blob:/data: fetch 를 막으므로, 만들어진 Blob 원본을 기억해 두고 직접 읽는다.
            + "var blobs=new Map(),co=URL.createObjectURL,ro=URL.revokeObjectURL;"
            + "URL.createObjectURL=function(o){var u=co.apply(URL,arguments);if(o instanceof Blob)blobs.set(u,o);return u;};"
            + "URL.revokeObjectURL=function(u){blobs.delete(u);return ro.apply(URL,arguments);};"
            + "function save(u,n){var b;"
            + "if(u.indexOf('data:')===0){var c=u.indexOf(','),h=u.substring(5,c),d=u.substring(c+1);"
            + "var mt=h.split(';')[0]||'application/octet-stream';"
            + "if(/;base64$/i.test(h)){FakeXApp.saveFile(n,mt,d);return;}b=new Blob([decodeURIComponent(d)],{type:mt});}"
            + "else b=blobs.get(u);"
            + "if(!b){FakeXApp.toast('저장 실패: 파일을 찾을 수 없어요');return;}"
            + "var fr=new FileReader();fr.onload=function(){var s=String(fr.result);"
            + "FakeXApp.saveFile(n,b.type||'application/octet-stream',s.substring(s.indexOf(',')+1));};"
            + "fr.onerror=function(){FakeXApp.toast('저장 실패');};fr.readAsDataURL(b);}"
            + "function isB(a){return a.hasAttribute('download')&&/^(blob|data):/.test(a.href||'');}"
            + "var oc=HTMLAnchorElement.prototype.click;"
            + "HTMLAnchorElement.prototype.click=function(){if(isB(this)){save(this.href,this.getAttribute('download')||'download');return;}"
            + "return oc.apply(this,arguments);};"
            + "document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[download]');"
            + "if(a&&isB(a)){e.preventDefault();save(a.href,a.getAttribute('download')||'download');}},true);"
            + "})();";

    private class Bridge {
        @JavascriptInterface
        public void setThemeColor(String css) {
            final int color;
            try {
                color = Color.parseColor(css.trim());
            } catch (IllegalArgumentException e) {
                return;
            }
            runOnUiThread(() -> applyBarColor(color));
        }

        @JavascriptInterface
        public void saveFile(String name, String mime, String base64) {
            String safeName = name.replaceAll("[\\\\/:*?\"<>|]", "_");
            try {
                byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
                ContentResolver cr = getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                v.put(MediaStore.Downloads.MIME_TYPE, mime);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new IllegalStateException("insert failed");
                try (OutputStream os = cr.openOutputStream(uri)) {
                    os.write(bytes);
                }
                toast("다운로드 폴더에 저장했어요: " + safeName);
            } catch (Exception e) {
                toast("저장 실패: " + e.getMessage());
            }
        }

        @JavascriptInterface
        public void toast(String msg) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_SHORT).show());
        }
    }

    // ---------- 상태바·내비게이션바 색 ----------

    @SuppressWarnings("deprecation")
    private void applyBarColor(int color) {
        root.setBackgroundColor(color);
        boolean light = Color.luminance(color) > 0.5f;
        if (Build.VERSION.SDK_INT < 35) {
            getWindow().setStatusBarColor(color);
            getWindow().setNavigationBarColor(color);
        }
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(light ? mask : 0, mask);
            }
        } else {
            View d = getWindow().getDecorView();
            int f = d.getSystemUiVisibility();
            int mask = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            d.setSystemUiVisibility(light ? (f | mask) : (f & ~mask));
        }
    }

    private boolean isNightMode() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }

    // ---------- 생명주기 ----------

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        webView.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onResume() {
        super.onResume();
        webView.onResume();
    }

    @Override
    protected void onDestroy() {
        webView.destroy();
        super.onDestroy();
    }
}
