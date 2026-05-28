package com.lifepilotai.context

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings
import android.app.AppOpsManager
import com.facebook.react.bridge.*
class LifePilotContextModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  init {
    ContextStateHolder.init(reactContext)
    ContextEventEmitter.attach(reactContext)
  }

  override fun getName(): String = "LifePilotContextModule"

  override fun invalidate() {
    ContextEventEmitter.detach()
    super.invalidate()
  }

  @ReactMethod
  fun getPermissionsStatus(promise: Promise) {
    val map = Arguments.createMap()
    map.putBoolean("notificationListener", isNotificationListenerEnabled())
    map.putBoolean("accessibility", isAccessibilityEnabled())
    map.putBoolean("usageStats", hasUsageStatsPermission())
    promise.resolve(map)
  }

  @ReactMethod
  fun openNotificationListenerSettings() {
    val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    reactContext.startActivity(intent)
  }

  @ReactMethod
  fun openAccessibilitySettings() {
    val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    reactContext.startActivity(intent)
  }

  @ReactMethod
  fun openUsageAccessSettings() {
    val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS)
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    reactContext.startActivity(intent)
  }

  @ReactMethod
  fun getCurrentContext(promise: Promise) {
    promise.resolve(ContextStateHolder.toWritableMap())
  }

  @ReactMethod
  fun setPrivacyConfig(
    excludedPackages: ReadableArray,
    sensitivePackages: ReadableArray,
    localOnlyProcessing: Boolean,
    monitoringEnabled: Boolean,
    promise: Promise,
  ) {
    val excluded = mutableSetOf<String>()
    for (i in 0 until excludedPackages.size()) {
      excludedPackages.getString(i)?.let { excluded.add(it) }
    }
    val sensitive = mutableSetOf<String>()
    for (i in 0 until sensitivePackages.size()) {
      sensitivePackages.getString(i)?.let { sensitive.add(it) }
    }
    ContextStateHolder.setPrivacyConfig(
      excluded,
      sensitive,
      localOnlyProcessing,
      monitoringEnabled,
    )
    promise.resolve(true)
  }

  @ReactMethod
  fun startMonitoring(promise: Promise) {
    if (!ContextStateHolder.monitoringEnabled) {
      promise.resolve(false)
      return
    }
    ContextMonitoringService.start(reactContext)
    promise.resolve(true)
  }

  @ReactMethod
  fun stopMonitoring(promise: Promise) {
    ContextMonitoringService.stop(reactContext)
    promise.resolve(true)
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for NativeEventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for NativeEventEmitter
  }

  private fun isNotificationListenerEnabled(): Boolean {
    val flat = Settings.Secure.getString(
      reactContext.contentResolver,
      "enabled_notification_listeners",
    ) ?: return false
    val names = flat.split(":")
    val component = ComponentName(reactContext, LifePilotNotificationListenerService::class.java)
    return names.any { it.contains(component.flattenToString(), ignoreCase = true) }
  }

  private fun isAccessibilityEnabled(): Boolean {
    val enabled = Settings.Secure.getInt(
      reactContext.contentResolver,
      Settings.Secure.ACCESSIBILITY_ENABLED,
      0,
    )
    if (enabled != 1) return false
    val services = Settings.Secure.getString(
      reactContext.contentResolver,
      Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES,
    ) ?: return false
    val component = ComponentName(reactContext, LifePilotAccessibilityService::class.java)
    return services.contains(component.flattenToString(), ignoreCase = true)
  }

  private fun hasUsageStatsPermission(): Boolean {
    val appOps = reactContext.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        android.os.Process.myUid(),
        reactContext.packageName,
      )
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        android.os.Process.myUid(),
        reactContext.packageName,
      )
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }
}
