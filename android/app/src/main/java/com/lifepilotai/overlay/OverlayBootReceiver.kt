package com.lifepilotai.overlay

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.provider.Settings

class OverlayBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Intent.ACTION_BOOT_COMPLETED &&
      intent?.action != Intent.ACTION_MY_PACKAGE_REPLACED
    ) {
      return
    }
    if (!OverlayPreferences.isOverlayEnabled(context)) return
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
      !Settings.canDrawOverlays(context)
    ) {
      return
    }
    val serviceIntent = Intent(context, FloatingOverlayService::class.java).apply {
      action = FloatingOverlayService.ACTION_SHOW
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      context.startForegroundService(serviceIntent)
    } else {
      context.startService(serviceIntent)
    }
  }
}
