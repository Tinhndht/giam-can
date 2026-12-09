package vn.giamcan.app;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;

/* Lưu danh sách nhắc nhở và đặt báo thức lặp lại hằng ngày hoặc hằng tuần. */
public class Reminders {
    static final String CH = "nhac_nho";

    static void createChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel(CH, "Nhắc nhở", NotificationManager.IMPORTANCE_DEFAULT);
            c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
        }
    }

    static void save(Context c, String json) {
        String old = c.getSharedPreferences("rem", Context.MODE_PRIVATE).getString("list", "[]");
        cancel(c, old);
        c.getSharedPreferences("rem", Context.MODE_PRIVATE).edit().putString("list", json).apply();
    }

    static PendingIntent pi(Context c, int id, String title, String body) {
        Intent i = new Intent(c, ReminderReceiver.class).putExtra("id", id).putExtra("title", title).putExtra("body", body);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void cancel(Context c, String json) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray a = new JSONArray(json);
            for (int k = 0; k < a.length(); k++) am.cancel(pi(c, a.getJSONObject(k).getInt("id"), "", ""));
        } catch (Exception ignored) {}
    }

    static void scheduleAll(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        try {
            JSONArray a = new JSONArray(c.getSharedPreferences("rem", Context.MODE_PRIVATE).getString("list", "[]"));
            for (int k = 0; k < a.length(); k++) {
                JSONObject o = a.getJSONObject(k);
                int weekday = o.optInt("weekday", 0);
                Calendar t = Calendar.getInstance();
                t.set(Calendar.HOUR_OF_DAY, o.getInt("hour"));
                t.set(Calendar.MINUTE, o.getInt("minute"));
                t.set(Calendar.SECOND, 0);
                t.set(Calendar.MILLISECOND, 0);
                if (weekday > 0) t.set(Calendar.DAY_OF_WEEK, weekday);
                long interval = weekday > 0 ? AlarmManager.INTERVAL_DAY * 7 : AlarmManager.INTERVAL_DAY;
                while (t.getTimeInMillis() <= System.currentTimeMillis()) t.setTimeInMillis(t.getTimeInMillis() + interval);
                am.setRepeating(AlarmManager.RTC_WAKEUP, t.getTimeInMillis(), interval,
                    pi(c, o.getInt("id"), o.getString("title"), o.getString("body")));
            }
        } catch (Exception ignored) {}
    }
}
