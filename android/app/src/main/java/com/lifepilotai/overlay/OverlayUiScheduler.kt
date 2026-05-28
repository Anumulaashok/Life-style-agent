package com.lifepilotai.overlay

import android.os.Handler
import android.os.Looper

/** Ensures overlay WindowManager / View work always runs on the Android main looper. */
object OverlayUiScheduler {
  private val mainHandler = Handler(Looper.getMainLooper())

  fun isMainThread(): Boolean = Looper.getMainLooper().isCurrentThread

  fun run(block: () -> Unit) {
    if (isMainThread()) {
      block()
    } else {
      mainHandler.post(block)
    }
  }
}
