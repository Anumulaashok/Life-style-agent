package com.lifepilotai.context

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

object ContextEventEmitter {
  private var reactContext: ReactApplicationContext? = null

  fun attach(context: ReactApplicationContext) {
    reactContext = context
  }

  fun detach() {
    reactContext = null
  }

  fun emit(eventName: String, params: WritableMap?) {
    val ctx = reactContext ?: return
    if (!ctx.hasActiveReactInstance()) return
    ctx
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit(eventName, params)
  }

  fun emitContextUpdate(reason: String) {
    val map = ContextStateHolder.toWritableMap()
    map.putString("reason", reason)
    map.putDouble("timestamp", System.currentTimeMillis().toDouble())
    emit("LifePilotContextUpdate", map)
  }

  fun emitForegroundAppChanged() {
    emitContextUpdate("foreground_app_changed")
  }

  fun emitNotificationReceived() {
    emitContextUpdate("notification_received")
  }
}
