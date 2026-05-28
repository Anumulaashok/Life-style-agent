package com.lifepilotai.context

import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
class LifePilotNotificationListenerService : NotificationListenerService() {

  override fun onListenerConnected() {
    super.onListenerConnected()
    ContextStateHolder.init(applicationContext)
    ContextEventEmitter.emitContextUpdate("notification_listener_connected")
  }

  override fun onNotificationPosted(sbn: StatusBarNotification) {
    val pkg = sbn.packageName ?: return
    if (ContextStateHolder.isPackageExcluded(pkg)) return

    val extras = sbn.notification.extras
    val title = extras?.getCharSequence("android.title")?.toString() ?: ""
    val text = extras?.getCharSequence("android.text")?.toString() ?: ""

    val importance = when (sbn.notification.priority) {
      in 2..Int.MAX_VALUE -> "high"
      in -1..1 -> "default"
      else -> "low"
    }

    ContextStateHolder.addNotification(
      NotificationSnapshot(
        packageName = pkg,
        title = title,
        text = text,
        timestamp = sbn.postTime,
        category = AppCategoryRegistry.categorize(pkg),
        importance = importance,
      ),
    )

    ContextEventEmitter.emitNotificationReceived()
  }

  override fun onNotificationRemoved(sbn: StatusBarNotification) {
    // no-op for MVP
  }
}
