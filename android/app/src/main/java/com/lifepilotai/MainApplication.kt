package com.lifepilotai

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.lifepilotai.accessibility.AccessibilityAutomationPackage
import com.lifepilotai.context.LifePilotContextPackage
import com.lifepilotai.ocr.ScreenshotOcrPackage
import com.lifepilotai.overlay.FloatingOverlayPackage

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          add(FloatingOverlayPackage())
          add(LifePilotContextPackage())
          add(ScreenshotOcrPackage())
          add(AccessibilityAutomationPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
  }
}
