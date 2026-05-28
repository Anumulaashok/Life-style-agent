package com.lifepilotai.context

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.app.usage.UsageStats
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import com.lifepilotai.MainActivity
import com.lifepilotai.R
import java.util.Calendar

/**
 * Foreground service polling UsageStats for app session tracking.
 */
class ContextMonitoringService : Service() {

  private val handler = Handler(Looper.getMainLooper())
  private val pollRunnable = object : Runnable {
    override fun run() {
      if (ContextStateHolder.monitoringEnabled) {
        pollUsageStats()
      }
      handler.postDelayed(this, POLL_INTERVAL_MS)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    ContextStateHolder.init(applicationContext)
    createNotificationChannel()
    startForeground(NOTIFICATION_ID, buildNotification())
    handler.post(pollRunnable)
  }

  override fun onDestroy() {
    handler.removeCallbacks(pollRunnable)
    super.onDestroy()
  }

  private fun pollUsageStats() {
    val usm = getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return

    val end = System.currentTimeMillis()
    val start = startOfDayMs()

    val stats: List<UsageStats> =
      usm.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, start, end) ?: return

    val usageMap = mutableMapOf<String, Long>()
    for (stat in stats) {
      if (stat.totalTimeInForeground <= 0) continue
      if (ContextStateHolder.isPackageExcluded(stat.packageName)) continue
      usageMap[stat.packageName] = stat.totalTimeInForeground
    }

    ContextStateHolder.updateUsageToday(usageMap)

    // Infer foreground from most recent usage if accessibility unavailable
    if (LifePilotAccessibilityService.instance == null) {
      val top = stats.maxByOrNull { it.lastTimeUsed }
      if (top != null && end - top.lastTimeUsed < 5_000) {
        val pkg = top.packageName
        val pm = packageManager
        val appName = try {
          val info = pm.getApplicationInfo(pkg, 0)
          pm.getApplicationLabel(info).toString()
        } catch (_: Exception) {
          pkg
        }
        ContextStateHolder.updateForegroundApp(
          pkg,
          appName,
          AppCategoryRegistry.categorize(pkg),
        )
      }
    }

    ContextEventEmitter.emitContextUpdate("usage_poll")
  }

  private fun startOfDayMs(): Long {
    val cal = Calendar.getInstance()
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "LifePilot Context",
      NotificationManager.IMPORTANCE_LOW,
    )
    val nm = getSystemService(NotificationManager::class.java)
    nm.createNotificationChannel(channel)
  }

  private fun buildNotification(): Notification {
    val intent = Intent(this, MainActivity::class.java)
    val pending = PendingIntent.getActivity(
      this,
      0,
      intent,
      PendingIntent.FLAG_IMMUTABLE,
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("LifePilot context awareness")
      .setContentText("Monitoring productivity signals locally")
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentIntent(pending)
      .setOngoing(true)
      .build()
  }

  companion object {
    private const val CHANNEL_ID = "lifepilot_context"
    private const val NOTIFICATION_ID = 42
    private const val POLL_INTERVAL_MS = 30_000L

    fun start(context: Context) {
      val intent = Intent(context, ContextMonitoringService::class.java)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, ContextMonitoringService::class.java))
    }
  }
}
