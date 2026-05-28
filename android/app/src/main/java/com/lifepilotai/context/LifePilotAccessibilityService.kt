package com.lifepilotai.context

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.AccessibilityServiceInfo
import android.view.accessibility.AccessibilityEvent
import android.content.pm.PackageManager

/**
 * Foundation accessibility service for foreground app detection,
 * scroll heuristics, and activity signals.
 */
class LifePilotAccessibilityService : AccessibilityService() {

  companion object {
    var instance: LifePilotAccessibilityService? = null
      private set
  }

  private var lastPackage: String? = null
  private var scrollWindowStartMs: Long = 0
  private var scrollEventsInWindow: Int = 0

  override fun onServiceConnected() {
    super.onServiceConnected()
    instance = this
    ContextStateHolder.init(applicationContext)
    serviceInfo = serviceInfo.apply {
      eventTypes = AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED or
        AccessibilityEvent.TYPE_VIEW_SCROLLED or
        AccessibilityEvent.TYPE_WINDOWS_CHANGED
      feedbackType = AccessibilityServiceInfo.FEEDBACK_GENERIC
      flags = AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS
    }
    ContextEventEmitter.emitContextUpdate("accessibility_connected")
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null || !ContextStateHolder.monitoringEnabled) return

    when (event.eventType) {
      AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED,
      AccessibilityEvent.TYPE_WINDOWS_CHANGED -> {
        val pkg = event.packageName?.toString() ?: return
        if (ContextStateHolder.isPackageExcluded(pkg)) return

        if (pkg != lastPackage) {
          lastPackage = pkg
          val appName = resolveAppName(pkg)
          val category = AppCategoryRegistry.categorize(pkg)
          ContextStateHolder.updateForegroundApp(pkg, appName, category)
          ContextStateHolder.setActivityType(
            if (AppCategoryRegistry.isWork(pkg)) "focused_work" else "browsing",
          )
          ContextEventEmitter.emitForegroundAppChanged()
        }
      }

      AccessibilityEvent.TYPE_VIEW_SCROLLED -> {
        val now = System.currentTimeMillis()
        if (now - scrollWindowStartMs > 60_000) {
          scrollWindowStartMs = now
          scrollEventsInWindow = 0
        }
        scrollEventsInWindow += 1
        if (scrollEventsInWindow > 25) {
          ContextStateHolder.incrementScrollEvents()
          ContextStateHolder.setActivityType("scrolling")
        }
      }
    }
  }

  override fun onInterrupt() {
    // no-op
  }

  override fun onDestroy() {
    instance = null
    super.onDestroy()
  }

  private fun resolveAppName(packageName: String): String {
    return try {
      val pm = packageManager
      val info = pm.getApplicationInfo(packageName, 0)
      pm.getApplicationLabel(info).toString()
    } catch (_: PackageManager.NameNotFoundException) {
      packageName
    }
  }
}
