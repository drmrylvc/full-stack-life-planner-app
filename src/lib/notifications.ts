"use client";

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === "undefined") return false;

  // 1. Check Web Notification permission
  if ("Notification" in window) {
    if (Notification.permission === "granted") {
      return true;
    }
    if (Notification.permission !== "denied") {
      try {
        const permission = await Notification.requestPermission();
        if (permission === "granted") return true;
      } catch (e) {
        console.error("Web notification permission error:", e);
      }
    }
  }

  // 2. Check Capacitor Native Local Notifications permission
  try {
    const win = window as any;
    if (win.Capacitor && win.Capacitor.Plugins && win.Capacitor.Plugins.LocalNotifications) {
      const result = await win.Capacitor.Plugins.LocalNotifications.requestPermissions();
      return result?.display === "granted";
    }
  } catch (e) {
    console.error("Capacitor local notifications permission error:", e);
  }

  return false;
}

export async function scheduleTaskReminder(title: string, dateStr: string, timeStr?: string, reminderOption: string = "at_time") {
  if (typeof window === "undefined") return;

  try {
    const [year, month, day] = (dateStr || "").split("-").map(Number);
    if (!year || !month || !day) return;

    let hour = 9;
    let minute = 0;
    if (timeStr && timeStr.includes(":")) {
      const [h, m] = timeStr.split(":").map(Number);
      if (!isNaN(h)) hour = h;
      if (!isNaN(m)) minute = m;
    }

    const eventTime = new Date(year, month - 1, day, hour, minute, 0, 0);

    let offsetMinutes = 0;
    if (reminderOption === "5_min_before") offsetMinutes = 5;
    if (reminderOption === "10_min_before") offsetMinutes = 10;
    if (reminderOption === "15_min_before") offsetMinutes = 15;
    if (reminderOption === "30_min_before") offsetMinutes = 30;
    if (reminderOption === "1_hour_before") offsetMinutes = 60;
    if (reminderOption === "1_day_before") offsetMinutes = 1440;

    const notificationTime = new Date(eventTime.getTime() - offsetMinutes * 60 * 1000);
    const delay = notificationTime.getTime() - Date.now();

    // 1. Try Native Capacitor Local Notifications (Phone Push / Alarm)
    try {
      const win = window as any;
      if (win.Capacitor && win.Capacitor.Plugins && win.Capacitor.Plugins.LocalNotifications) {
        const notificationId = Math.floor(Math.abs(Math.sin(Date.now() + title.length) * 100000));
        await win.Capacitor.Plugins.LocalNotifications.schedule({
          notifications: [
            {
              title: "⏰ Reminder: " + title,
              body: `Scheduled for ${timeStr || dateStr}`,
              id: notificationId,
              schedule: { at: notificationTime > new Date() ? notificationTime : new Date(Date.now() + 1000) },
              sound: "default",
              smallIcon: "ic_stat_icon_config_sample",
              iconColor: "#8b5cf6"
            }
          ]
        });
        console.log("Phone reminder scheduled natively via Capacitor LocalNotifications");
        return;
      }
    } catch (nativeErr) {
      console.log("Native local notifications plugin not available, falling back to Web Notification:", nativeErr);
    }

    // 2. Fallback to Web Notification API (`setTimeout`)
    if ("Notification" in window && Notification.permission === "granted") {
      if (delay > 0 && delay < 2147483647) {
        setTimeout(() => {
          new Notification("⏰ Reminder: " + title, {
            body: `Scheduled for ${timeStr || dateStr}`,
            icon: "/icon-192.png",
            tag: `reminder-${title}-${dateStr}`
          });
        }, delay);
      } else if (delay <= 0 && Math.abs(delay) < 60000) {
        new Notification("⏰ Reminder: " + title, {
          body: `Scheduled for ${timeStr || dateStr}`,
          icon: "/icon-192.png",
          tag: `reminder-${title}-${dateStr}`
        });
      }
    }
  } catch (e) {
    console.error("Error scheduling reminder:", e);
  }
}
