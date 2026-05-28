package com.lifepilotai.overlay

import android.content.Context
import android.content.SharedPreferences

object OverlayPreferences {
  private const val PREFS = "lifepilot_overlay_prefs"
  private const val KEY_X = "bubble_x"
  private const val KEY_Y = "bubble_y"
  private const val KEY_ALPHA = "bubble_alpha"
  private const val KEY_ALWAYS_ON = "overlay_always_on"
  private const val KEY_ENABLED = "overlay_enabled"
  private const val KEY_ONBOARDED = "overlay_onboarded"

  private fun prefs(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

  fun savePosition(context: Context, x: Int, y: Int) {
    prefs(context).edit().putInt(KEY_X, x).putInt(KEY_Y, y).apply()
  }

  fun loadPosition(context: Context, defaultX: Int, defaultY: Int): Pair<Int, Int> {
    val p = prefs(context)
    return Pair(p.getInt(KEY_X, defaultX), p.getInt(KEY_Y, defaultY))
  }

  fun getAlpha(context: Context): Float =
    prefs(context).getFloat(KEY_ALPHA, 0.92f).coerceIn(0.4f, 1f)

  fun setAlpha(context: Context, alpha: Float) {
    prefs(context).edit().putFloat(KEY_ALPHA, alpha.coerceIn(0.4f, 1f)).apply()
  }

  fun isAlwaysOn(context: Context): Boolean =
    prefs(context).getBoolean(KEY_ALWAYS_ON, true)

  fun setAlwaysOn(context: Context, value: Boolean) {
    prefs(context).edit().putBoolean(KEY_ALWAYS_ON, value).apply()
  }

  fun isOverlayEnabled(context: Context): Boolean =
    prefs(context).getBoolean(KEY_ENABLED, true)

  fun setOverlayEnabled(context: Context, value: Boolean) {
    prefs(context).edit().putBoolean(KEY_ENABLED, value).apply()
  }

  fun isOnboarded(context: Context): Boolean =
    prefs(context).getBoolean(KEY_ONBOARDED, false)

  fun setOnboarded(context: Context, value: Boolean) {
    // commit() so JS reads true immediately after completeOnboarding (apply() races)
    prefs(context).edit().putBoolean(KEY_ONBOARDED, value).commit()
  }
}
