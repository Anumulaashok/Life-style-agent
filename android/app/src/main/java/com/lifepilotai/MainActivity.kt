package com.lifepilotai

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.lifepilotai.overlay.OverlayIntentHolder
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    handleOverlayIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    handleOverlayIntent(intent)
  }

  private fun handleOverlayIntent(intent: Intent?) {
    val action = intent?.getStringExtra(EXTRA_OVERLAY_ACTION) ?: return
    OverlayIntentHolder.pendingAction = action
  }

  override fun getMainComponentName(): String = "LifePilotAI"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
    DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  companion object {
    const val EXTRA_OVERLAY_ACTION = "lifepilot_overlay_action"
  }
}
