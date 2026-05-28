package com.lifepilotai.overlay

import com.lifepilotai.context.ContextStateHolder

/**
 * Hides the system overlay on banking / sensitive apps only.
 * Does NOT block the overlay when context monitoring is off.
 */
object OverlayPrivacyGuard {
  private val bankingPackages = setOf(
    "com.chase.sig.android",
    "com.bankofamerica",
    "com.wf.wellsfargomobile",
    "com.usaa.mobile.android",
    "com.capitalone.mobile",
    "com.paypal.android",
    "com.venmo",
    "com.coinbase.android",
    "com.google.android.apps.walletnfcrel",
  )

  private val pauseMonitoring = mutableSetOf<String>()

  fun shouldHideOverlay(): Boolean {
    val fg = ContextStateHolder.foregroundApp ?: return false
    if (ContextStateHolder.isPackageExcluded(fg.packageName)) return true
    if (bankingPackages.contains(fg.packageName)) return true
    if (pauseMonitoring.contains(fg.packageName)) return true
    return ContextStateHolder.isPackageSensitive(fg.packageName)
  }

  fun addPausedPackage(packageName: String) {
    pauseMonitoring.add(packageName)
  }

  fun removePausedPackage(packageName: String) {
    pauseMonitoring.remove(packageName)
  }

  fun isPrivacyPaused(): Boolean = shouldHideOverlay()
}
