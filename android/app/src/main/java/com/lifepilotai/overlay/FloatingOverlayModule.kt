package com.lifepilotai.overlay

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = FloatingOverlayModule.NAME)
class FloatingOverlayModule(
  private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  init {
    OverlayEventEmitter.attach(reactContext)
  }

  override fun getName(): String = NAME

  override fun invalidate() {
    OverlayEventEmitter.detach()
    super.invalidate()
  }

  private fun runOnUiThread(block: () -> Unit) {
    reactContext.runOnUiQueueThread {
      OverlayUiScheduler.run(block)
    }
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for RN EventEmitter
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for RN EventEmitter
  }

  @ReactMethod
  fun canDrawOverlays(promise: Promise) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      promise.resolve(Settings.canDrawOverlays(reactContext))
    } else {
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun requestOverlayPermission(promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
      promise.resolve(true)
      return
    }
    if (Settings.canDrawOverlays(reactContext)) {
      promise.resolve(true)
      return
    }
    try {
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${reactContext.packageName}"),
      )
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactContext.startActivity(intent)
      promise.resolve(false)
    } catch (error: Exception) {
      promise.reject("OVERLAY_PERMISSION_ERROR", error)
    }
  }

  @ReactMethod
  fun requestBatteryOptimizationExemption(promise: Promise) {
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        val pm = reactContext.getSystemService(PowerManager::class.java)
        if (pm != null && !pm.isIgnoringBatteryOptimizations(reactContext.packageName)) {
          val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
            data = Uri.parse("package:${reactContext.packageName}")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          reactContext.startActivity(intent)
          promise.resolve(false)
          return
        }
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("BATTERY_OPT_ERROR", e)
    }
  }

  @ReactMethod
  fun isBatteryOptimizationIgnored(promise: Promise) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      val pm = reactContext.getSystemService(PowerManager::class.java)
      promise.resolve(pm?.isIgnoringBatteryOptimizations(reactContext.packageName) == true)
    } else {
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun showSystemOverlay(promise: Promise) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M &&
      !Settings.canDrawOverlays(reactContext)
    ) {
      promise.reject("NO_OVERLAY_PERMISSION", "Grant display over other apps permission")
      return
    }
    startOverlayService(FloatingOverlayService.ACTION_SHOW)
    promise.resolve(true)
  }

  @ReactMethod
  fun hideSystemOverlay(promise: Promise) {
    val intent = Intent(reactContext, FloatingOverlayService::class.java).apply {
      action = FloatingOverlayService.ACTION_HIDE
    }
    reactContext.startService(intent)
    promise.resolve(true)
  }

  @ReactMethod
  fun isSystemOverlayShowing(promise: Promise) {
    promise.resolve(FloatingOverlayManager.isShowing)
  }

  @ReactMethod
  fun setOverlayAlwaysOn(enabled: Boolean, promise: Promise) {
    OverlayPreferences.setAlwaysOn(reactContext, enabled)
    promise.resolve(true)
  }

  @ReactMethod
  fun isOverlayAlwaysOn(promise: Promise) {
    promise.resolve(OverlayPreferences.isAlwaysOn(reactContext))
  }

  @ReactMethod
  fun setOverlayEnabled(enabled: Boolean, promise: Promise) {
    OverlayPreferences.setOverlayEnabled(reactContext, enabled)
    if (!enabled) {
      hideSystemOverlay(promise)
    } else {
      promise.resolve(true)
    }
  }

  @ReactMethod
  fun setBubbleAlpha(alpha: Float, promise: Promise) {
    runOnUiThread {
      try {
        FloatingOverlayManager.setBubbleAlpha(reactContext, alpha)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("OVERLAY_UI_ERROR", e)
      }
    }
  }

  @ReactMethod
  fun setMiniPanelContent(title: String, body: String, hint: String?, promise: Promise) {
    runOnUiThread {
      try {
        FloatingOverlayManager.setMiniPanelContent(title, body, hint)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("OVERLAY_UI_ERROR", e)
      }
    }
  }

  @ReactMethod
  fun showSuggestionPanel(title: String, body: String, hint: String?, promise: Promise) {
    runOnUiThread {
      try {
        FloatingOverlayManager.showSuggestionPanel(title, body, hint)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("OVERLAY_UI_ERROR", e)
      }
    }
  }

  @ReactMethod
  fun setOverlayWidgets(
    focusMinutes: Int,
    tasksRemaining: Int,
    mode: String,
    expanded: Boolean,
    promise: Promise,
  ) {
    runOnUiThread {
      try {
        FloatingOverlayManager.setWidgetDock(focusMinutes, tasksRemaining, mode, expanded)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("OVERLAY_UI_ERROR", e)
      }
    }
  }

  @ReactMethod
  fun setOverlayIntelligence(
    productivityScore: Int,
    mood: String,
    promise: Promise,
  ) {
    runOnUiThread {
      try {
        FloatingOverlayManager.setOverlayIntelligence(productivityScore, mood)
        promise.resolve(true)
      } catch (e: Exception) {
        promise.reject("OVERLAY_UI_ERROR", e)
      }
    }
  }

  @ReactMethod
  fun setOnboardingComplete(promise: Promise) {
    OverlayPreferences.setOnboarded(reactContext, true)
    promise.resolve(true)
  }

  @ReactMethod
  fun isOnboardingComplete(promise: Promise) {
    promise.resolve(OverlayPreferences.isOnboarded(reactContext))
  }

  @ReactMethod
  fun consumePendingOverlayAction(promise: Promise) {
    promise.resolve(OverlayIntentHolder.consumeAction())
  }

  @ReactMethod
  fun getOverlayStatus(promise: Promise) {
    val map = Arguments.createMap().apply {
      putBoolean("isShowing", FloatingOverlayManager.isShowing)
      putBoolean("isRadialOpen", FloatingOverlayManager.isRadialOpen)
      putBoolean("isPanelOpen", FloatingOverlayManager.isPanelOpen)
      putBoolean("privacyPaused", OverlayPrivacyGuard.isPrivacyPaused())
      putBoolean("alwaysOn", OverlayPreferences.isAlwaysOn(reactContext))
      putBoolean("enabled", OverlayPreferences.isOverlayEnabled(reactContext))
    }
    promise.resolve(map)
  }

  private fun startOverlayService(action: String) {
    val intent = Intent(reactContext, FloatingOverlayService::class.java).apply {
      this.action = action
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      reactContext.startForegroundService(intent)
    } else {
      reactContext.startService(intent)
    }
  }

  companion object {
    const val NAME = "FloatingOverlayModule"
  }
}
