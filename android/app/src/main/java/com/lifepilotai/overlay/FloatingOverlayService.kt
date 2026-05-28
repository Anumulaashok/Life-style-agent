package com.lifepilotai.overlay

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.res.Configuration
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import com.lifepilotai.MainActivity
import com.lifepilotai.R

/**
 * Foreground service keeping the system overlay alive across app backgrounding.
 */
class FloatingOverlayService : Service() {

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_HIDE -> {
        FloatingOverlayManager.hide()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
        return START_NOT_STICKY
      }
      ACTION_SHOW -> {
        createChannel()
        startForeground(NOTIFICATION_ID, buildNotification())
        FloatingOverlayManager.show(this)
      }
      ACTION_TOGGLE_VOICE -> {
        if (FloatingOverlayManager.isShowing) {
          FloatingOverlayManager.showVoiceHud(this)
        }
      }
    }
    return START_STICKY
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    if (FloatingOverlayManager.isShowing) {
      FloatingOverlayManager.hide()
      FloatingOverlayManager.show(this)
    }
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    super.onTaskRemoved(rootIntent)
    val restart = Intent(applicationContext, FloatingOverlayService::class.java).apply {
      action = ACTION_SHOW
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      startForegroundService(restart)
    } else {
      startService(restart)
    }
  }

  override fun onDestroy() {
    FloatingOverlayManager.hide()
    super.onDestroy()
  }

  private fun createChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "LifePilot System Overlay",
      NotificationManager.IMPORTANCE_LOW,
    ).apply {
      description = "Keeps your AI floating assistant active system-wide"
    }
    getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
  }

  private fun buildNotification(): Notification {
    val intent = Intent(this, MainActivity::class.java)
    val pending = PendingIntent.getActivity(
      this,
      0,
      intent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val hideIntent = Intent(this, FloatingOverlayService::class.java).apply {
      action = ACTION_HIDE
    }
    val hidePending = PendingIntent.getService(
      this,
      1,
      hideIntent,
      PendingIntent.FLAG_IMMUTABLE,
    )
    return NotificationCompat.Builder(this, CHANNEL_ID)
      .setContentTitle("LifePilot overlay active")
      .setContentText("Tap bubble · long-press for actions")
      .setSmallIcon(R.mipmap.ic_launcher)
      .setContentIntent(pending)
      .addAction(0, "Hide", hidePending)
      .setOngoing(true)
      .setSilent(true)
      .build()
  }

  companion object {
    const val ACTION_SHOW = "com.lifepilotai.overlay.SHOW"
    const val ACTION_HIDE = "com.lifepilotai.overlay.HIDE"
    const val ACTION_TOGGLE_VOICE = "com.lifepilotai.overlay.VOICE"
    private const val CHANNEL_ID = "lifepilot_system_overlay"
    private const val NOTIFICATION_ID = 43
  }
}
