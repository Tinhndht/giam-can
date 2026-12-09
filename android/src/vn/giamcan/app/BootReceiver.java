package vn.giamcan.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/* Đặt lại nhắc nhở sau khi khởi động lại máy. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) Reminders.scheduleAll(c);
    }
}
