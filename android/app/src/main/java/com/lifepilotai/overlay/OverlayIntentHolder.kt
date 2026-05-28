package com.lifepilotai.overlay

object OverlayIntentHolder {
  @Volatile
  var pendingAction: String? = null

  fun consumeAction(): String? {
    val action = pendingAction
    pendingAction = null
    return action
  }
}
