package com.lifepilotai.overlay

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

object OverlayEventEmitter {
  private var reactContext: ReactApplicationContext? = null

  fun attach(context: ReactApplicationContext) {
    reactContext = context
  }

  fun detach() {
    reactContext = null
  }

  fun emitAction(actionId: String, source: String = "native_overlay") {
    val map = Arguments.createMap().apply {
      putString("actionId", actionId)
      putString("source", source)
      putDouble("timestamp", System.currentTimeMillis().toDouble())
    }
    emit("overlayAction", map)
  }

  fun emitState(state: String, detail: WritableMap? = null) {
    val map = Arguments.createMap().apply {
      putString("state", state)
      putDouble("timestamp", System.currentTimeMillis().toDouble())
      if (detail != null) putMap("detail", detail)
    }
    emit("overlayState", map)
  }

  private fun emit(event: String, params: WritableMap) {
    reactContext
      ?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      ?.emit(event, params)
  }
}
