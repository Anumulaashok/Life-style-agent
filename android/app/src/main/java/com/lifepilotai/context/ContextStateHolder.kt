package com.lifepilotai.context

import android.content.Context
import android.content.SharedPreferences
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import org.json.JSONArray
import org.json.JSONObject
import java.util.concurrent.CopyOnWriteArrayList

data class ForegroundAppState(
  val packageName: String,
  val appName: String,
  val category: String,
  val sessionStartMs: Long,
  val scrollEventCount: Int = 0,
) {
  fun sessionDurationMs(): Long = System.currentTimeMillis() - sessionStartMs
}

data class NotificationSnapshot(
  val packageName: String,
  val title: String,
  val text: String,
  val timestamp: Long,
  val category: String,
  val importance: String,
)

object ContextStateHolder {
  private const val PREFS = "lifepilot_context_prefs"
  private const val KEY_EXCLUDED = "excluded_packages"
  private const val KEY_SENSITIVE = "sensitive_packages"
  private const val KEY_LOCAL_ONLY = "local_only_processing"
  private const val KEY_MONITORING = "monitoring_enabled"

  private var prefs: SharedPreferences? = null

  var foregroundApp: ForegroundAppState? = null
    private set

  var activityType: String = "unknown"
    private set

  private val notifications = CopyOnWriteArrayList<NotificationSnapshot>()
  private val usageTodayMs = mutableMapOf<String, Long>()
  private val excludedPackages = mutableSetOf<String>()
  private val sensitivePackages = mutableSetOf(
    "com.android.messaging",
    "com.google.android.apps.messaging",
    "com.whatsapp",
    "com.instagram.android",
  )

  var localOnlyProcessing: Boolean = true
    private set

  var monitoringEnabled: Boolean = true
    private set

  fun init(context: Context) {
    if (prefs != null) return
    prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    excludedPackages.addAll(prefs!!.getStringSet(KEY_EXCLUDED, emptySet()) ?: emptySet())
    sensitivePackages.addAll(prefs!!.getStringSet(KEY_SENSITIVE, sensitivePackages) ?: sensitivePackages)
    localOnlyProcessing = prefs!!.getBoolean(KEY_LOCAL_ONLY, true)
    monitoringEnabled = prefs!!.getBoolean(KEY_MONITORING, true)
  }

  fun setPrivacyConfig(
    excluded: Set<String>,
    sensitive: Set<String>,
    localOnly: Boolean,
    monitoring: Boolean,
  ) {
    excludedPackages.clear()
    excludedPackages.addAll(excluded)
    sensitivePackages.clear()
    sensitivePackages.addAll(sensitive)
    localOnlyProcessing = localOnly
    monitoringEnabled = monitoring
    prefs?.edit()
      ?.putStringSet(KEY_EXCLUDED, excludedPackages)
      ?.putStringSet(KEY_SENSITIVE, sensitivePackages)
      ?.putBoolean(KEY_LOCAL_ONLY, localOnly)
      ?.putBoolean(KEY_MONITORING, monitoring)
      ?.apply()
  }

  fun isPackageExcluded(packageName: String): Boolean =
    excludedPackages.contains(packageName) || packageName == "com.lifepilotai"

  fun isPackageSensitive(packageName: String): Boolean =
    sensitivePackages.contains(packageName)

  fun updateForegroundApp(packageName: String, appName: String, category: String) {
    val current = foregroundApp
    if (current?.packageName == packageName) {
      foregroundApp = current.copy(scrollEventCount = current.scrollEventCount)
      return
    }
    foregroundApp = ForegroundAppState(
      packageName = packageName,
      appName = appName,
      category = category,
      sessionStartMs = System.currentTimeMillis(),
    )
  }

  fun incrementScrollEvents() {
    foregroundApp?.let { app ->
      foregroundApp = app.copy(scrollEventCount = app.scrollEventCount + 1)
    }
  }

  fun setActivityType(type: String) {
    activityType = type
  }

  fun addNotification(snapshot: NotificationSnapshot) {
    if (isPackageExcluded(snapshot.packageName)) return
    notifications.add(0, snapshot)
    while (notifications.size > 80) {
      notifications.removeAt(notifications.lastIndex)
    }
  }

  fun updateUsageToday(usage: Map<String, Long>) {
    usageTodayMs.clear()
    usageTodayMs.putAll(usage)
  }

  fun getNotifications(): List<NotificationSnapshot> = notifications.toList()

  fun toWritableMap(): WritableMap {
    val map = Arguments.createMap()
    val fg = foregroundApp
    if (fg != null) {
      val fgMap = Arguments.createMap()
      fgMap.putString("packageName", fg.packageName)
      fgMap.putString("appName", fg.appName)
      fgMap.putString("category", fg.category)
      fgMap.putDouble("sessionDurationMs", fg.sessionDurationMs().toDouble())
      fgMap.putInt("scrollEventCount", fg.scrollEventCount)
      map.putMap("foregroundApp", fgMap)
    }
    map.putString("activityType", activityType)
    map.putBoolean("localOnlyProcessing", localOnlyProcessing)
    map.putBoolean("monitoringEnabled", monitoringEnabled)

    val usageArray = Arguments.createArray()
    usageTodayMs.forEach { (pkg, ms) ->
      val item = Arguments.createMap()
      item.putString("packageName", pkg)
      item.putString("category", AppCategoryRegistry.categorize(pkg))
      item.putDouble("totalMs", ms.toDouble())
      usageArray.pushMap(item)
    }
    map.putArray("usageToday", usageArray)

    val notifArray = Arguments.createArray()
    notifications.take(30).forEach { n ->
      val item = Arguments.createMap()
      item.putString("packageName", n.packageName)
      item.putString("title", if (isPackageSensitive(n.packageName)) "[Private]" else n.title)
      item.putString("text", if (isPackageSensitive(n.packageName)) "" else n.text)
      item.putDouble("timestamp", n.timestamp.toDouble())
      item.putString("category", n.category)
      item.putString("importance", n.importance)
      notifArray.pushMap(item)
    }
    map.putArray("recentNotifications", notifArray)

    return map
  }

  fun toJsonSnapshot(): String {
    val root = JSONObject()
    foregroundApp?.let { fg ->
      root.put(
        "foregroundApp",
        JSONObject()
          .put("packageName", fg.packageName)
          .put("appName", fg.appName)
          .put("category", fg.category)
          .put("sessionDurationMs", fg.sessionDurationMs())
          .put("scrollEventCount", fg.scrollEventCount),
      )
    }
    root.put("activityType", activityType)
    val notifs = JSONArray()
    notifications.take(30).forEach { n ->
      notifs.put(
        JSONObject()
          .put("packageName", n.packageName)
          .put("title", if (isPackageSensitive(n.packageName)) "[Private]" else n.title)
          .put("text", if (isPackageSensitive(n.packageName)) "" else n.text)
          .put("timestamp", n.timestamp)
          .put("category", n.category)
          .put("importance", n.importance),
      )
    }
    root.put("recentNotifications", notifs)
    return root.toString()
  }
}
