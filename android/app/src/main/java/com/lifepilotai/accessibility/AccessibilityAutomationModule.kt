package com.lifepilotai.accessibility

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = AccessibilityAutomationModule.NAME)
class AccessibilityAutomationModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  @ReactMethod
  fun isAutomationReady(promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.isReady())
  }

  @ReactMethod
  fun isAutomationBlocked(promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.isAutomationBlocked())
  }

  @ReactMethod
  fun dumpUiTree(promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.dumpUiTree())
  }

  @ReactMethod
  fun findClickableByText(text: String, partial: Boolean, promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.findClickableByText(text, partial))
  }

  @ReactMethod
  fun clickByText(text: String, partial: Boolean, promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.clickByText(text, partial))
  }

  @ReactMethod
  fun clickByViewId(viewId: String, promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.clickByViewId(viewId))
  }

  @ReactMethod
  fun setText(targetText: String, value: String, promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.setText(targetText, value))
  }

  @ReactMethod
  fun scrollForward(promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.scrollForward())
  }

  @ReactMethod
  fun performBack(promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.performBack())
  }

  @ReactMethod
  fun openApp(packageName: String, promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.openApp(packageName))
  }

  @ReactMethod
  fun getForegroundPackage(promise: Promise) {
    promise.resolve(AccessibilityAutomationEngine.getForegroundPackage())
  }

  companion object {
    const val NAME = "AccessibilityAutomationModule"
  }
}
