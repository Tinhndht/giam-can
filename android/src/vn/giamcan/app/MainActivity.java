package vn.giamcan.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class MainActivity extends Activity {
    private WebView web;
    private static final int REQ_STEPS = 11, REQ_NOTIFY = 12;

    public class Bridge {
        @JavascriptInterface public void copy(String text) {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cm.setPrimaryClip(ClipData.newPlainText("sao-luu", text));
        }
        @JavascriptInterface public void setReminders(String json) {
            Reminders.save(MainActivity.this, json);
            Reminders.scheduleAll(MainActivity.this);
            if (Build.VERSION.SDK_INT >= 33 && !json.equals("[]")
                    && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY));
            }
        }
        @JavascriptInterface public void requestSteps() { runOnUiThread(MainActivity.this::readSteps); }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(0xFFF2F5F3);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        Reminders.createChannel(this);
    }

    private void readSteps() {
        if (Build.VERSION.SDK_INT >= 29 && checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.ACTIVITY_RECOGNITION}, REQ_STEPS);
            return;
        }
        final SensorManager sm = (SensorManager) getSystemService(SENSOR_SERVICE);
        Sensor sensor = sm == null ? null : sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (sensor == null) return;
        sm.registerListener(new SensorEventListener() {
            @Override public void onSensorChanged(SensorEvent e) {
                sm.unregisterListener(this);
                long steps = todaySteps((long) e.values[0]);
                web.evaluateJavascript("window.__onSteps && window.__onSteps(" + steps + ")", null);
            }
            @Override public void onAccuracyChanged(Sensor s, int a) {}
        }, sensor, SensorManager.SENSOR_DELAY_UI);
    }

    /* Cảm biến trả về tổng số bước từ lúc bật máy. Lưu mốc đầu ngày để tính số bước hôm nay. */
    private long todaySteps(long v) {
        SharedPreferences p = getSharedPreferences("steps", MODE_PRIVATE);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        long last = p.getLong("last", -1), base = p.getLong("base", v);
        String day = p.getString("day", "");
        if (!today.equals(day)) { base = (last >= 0 && v >= last) ? last : v; day = today; }
        if (last >= 0 && v < last) base = base - last; // máy vừa khởi động lại
        p.edit().putLong("last", v).putLong("base", base).putString("day", day).apply();
        return Math.max(0, v - base);
    }

    @Override public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == REQ_STEPS && res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) readSteps();
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){var s=document.getElementById('sheet');if(s&&s.classList.contains('open')){closeSheet();return 1;}return 0;})()",
            r -> { if (!"1".equals(r)) { if (web.canGoBack()) web.goBack(); else finish(); } });
    }
}
