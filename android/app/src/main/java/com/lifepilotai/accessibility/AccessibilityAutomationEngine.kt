package com.lifepilotai.accessibility

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.graphics.Rect
import android.os.Bundle
import android.view.accessibility.AccessibilityNodeInfo
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.lifepilotai.context.ContextStateHolder
import com.lifepilotai.context.LifePilotAccessibilityService

/**
 * Advanced accessibility automation — UI discovery and safe actions.
 */
object AccessibilityAutomationEngine {

  private const val MAX_TREE_DEPTH = 8
  private const val MAX_NODES = 120

  fun isReady(): Boolean = LifePilotAccessibilityService.instance != null

  fun getForegroundPackage(): String? =
    LifePilotAccessibilityService.instance?.let { getRoot(it)?.packageName?.toString() }

  fun isAutomationBlocked(): Boolean {
    val pkg = getForegroundPackage() ?: return false
    return ContextStateHolder.isPackageExcluded(pkg) ||
      ContextStateHolder.isPackageSensitive(pkg)
  }

  fun dumpUiTree(): WritableMap {
    val result = Arguments.createMap()
    if (!isReady()) {
      result.putBoolean("success", false)
      result.putString("error", "accessibility_not_connected")
      return result
    }
    if (isAutomationBlocked()) {
      result.putBoolean("success", false)
      result.putString("error", "blocked_sensitive_app")
      return result
    }

    val service = LifePilotAccessibilityService.instance!!
    val root = getRoot(service) ?: run {
      result.putBoolean("success", false)
      result.putString("error", "no_active_window")
      return result
    }

    val nodes = Arguments.createArray()
    var count = 0
    collectNodes(root, 0, nodes) { count++ < MAX_NODES }

    result.putBoolean("success", true)
    result.putString("packageName", root.packageName?.toString() ?: "")
    result.putArray("nodes", nodes)
    result.putInt("nodeCount", count.coerceAtMost(MAX_NODES))
    return result
  }

  fun findClickableByText(query: String, partial: Boolean = true): WritableArray {
    val matches = Arguments.createArray()
    if (!isReady() || isAutomationBlocked()) return matches

    val service = LifePilotAccessibilityService.instance!!
    val root = getRoot(service) ?: return matches
    val q = query.lowercase()
    val found = mutableListOf<AccessibilityNodeInfo>()

    traverse(root) { node ->
      val text = nodeText(node).lowercase()
      val desc = node.contentDescription?.toString()?.lowercase() ?: ""
      val hit = if (partial) {
        text.contains(q) || desc.contains(q)
      } else {
        text == q || desc == q
      }
      if (hit && node.isClickable) {
        found.add(node)
      }
    }

    found.take(12).forEach { node ->
      matches.pushMap(nodeToMap(node))
      node.recycle()
    }
    return matches
  }

  fun clickByText(text: String, partial: Boolean = true): Boolean {
    if (!isReady() || isAutomationBlocked()) return false
    val service = LifePilotAccessibilityService.instance!!
    val root = getRoot(service) ?: return false
    val q = text.lowercase()

    var target: AccessibilityNodeInfo? = null
    traverse(root) { node ->
      if (target != null) return@traverse
      val label = nodeText(node).lowercase()
      val desc = node.contentDescription?.toString()?.lowercase() ?: ""
      val hit = if (partial) label.contains(q) || desc.contains(q) else label == q || desc == q
      if (hit) {
        target = clickableTarget(node)
      }
    }

    val clickNode = target ?: return false
    val ok = performClick(clickNode)
    clickNode.recycle()
    return ok
  }

  fun clickByViewId(viewId: String): Boolean {
    if (!isReady() || isAutomationBlocked()) return false
    val service = LifePilotAccessibilityService.instance!!
    val root = getRoot(service) ?: return false
    val nodes = root.findAccessibilityNodeInfosByViewId(viewId)
    if (nodes.isNullOrEmpty()) return false
    val target = clickableTarget(nodes[0])
    val ok = performClick(target)
    nodes.forEach { it.recycle() }
    return ok
  }

  fun setText(targetText: String, value: String): Boolean {
    if (!isReady() || isAutomationBlocked()) return false
    val service = LifePilotAccessibilityService.instance!!
    val root = getRoot(service) ?: return false
    val q = targetText.lowercase()

    var field: AccessibilityNodeInfo? = null
    traverse(root) { node ->
      if (field != null) return@traverse
      val label = nodeText(node).lowercase()
      if (
        (label.contains(q) || node.viewIdResourceName?.lowercase()?.contains(q) == true) &&
        (node.isEditable || node.className?.toString()?.contains("EditText") == true)
      ) {
        field = node
      }
    }

    val edit = field ?: return false
    val args = Bundle().apply {
      putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, value)
    }
    val ok = edit.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    edit.recycle()
    return ok
  }

  fun scrollForward(): Boolean {
    if (!isReady() || isAutomationBlocked()) return false
    val service = LifePilotAccessibilityService.instance!!
    val root = getRoot(service) ?: return false

    var scrolled = false
    traverse(root) { node ->
      if (scrolled) return@traverse
      if (node.isScrollable && node.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD)) {
        scrolled = true
      }
    }
    root.recycle()
    return scrolled
  }

  fun performBack(): Boolean {
    val service = LifePilotAccessibilityService.instance ?: return false
    return service.performGlobalAction(AccessibilityService.GLOBAL_ACTION_BACK)
  }

  fun openApp(packageName: String): Boolean {
    if (ContextStateHolder.isPackageExcluded(packageName) ||
      ContextStateHolder.isPackageSensitive(packageName)
    ) {
      return false
    }
    val service = LifePilotAccessibilityService.instance ?: return false
    val intent = service.packageManager.getLaunchIntentForPackage(packageName) ?: return false
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    service.startActivity(intent)
    return true
  }

  private fun getRoot(service: LifePilotAccessibilityService): AccessibilityNodeInfo? {
    return service.rootInActiveWindow
  }

  private fun performClick(node: AccessibilityNodeInfo): Boolean {
    if (node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true
    val parent = node.parent ?: return false
    val ok = parent.performAction(AccessibilityNodeInfo.ACTION_CLICK)
    parent.recycle()
    return ok
  }

  private fun clickableTarget(node: AccessibilityNodeInfo): AccessibilityNodeInfo {
    var current: AccessibilityNodeInfo = node
    var depth = 0
    while (!current.isClickable && depth < 4) {
      val parent = current.parent ?: break
      if (current !== node) current.recycle()
      current = parent
      depth++
    }
    return current
  }

  private fun nodeText(node: AccessibilityNodeInfo): String {
    val text = node.text?.toString() ?: ""
    val desc = node.contentDescription?.toString() ?: ""
    return if (text.isNotBlank()) text else desc
  }

  private fun nodeToMap(node: AccessibilityNodeInfo): WritableMap {
    val map = Arguments.createMap()
    val bounds = Rect()
    node.getBoundsInScreen(bounds)
    map.putString("text", nodeText(node))
    map.putString("viewId", node.viewIdResourceName ?: "")
    map.putString("className", node.className?.toString() ?: "")
    map.putBoolean("clickable", node.isClickable)
    map.putBoolean("editable", node.isEditable)
    map.putBoolean("scrollable", node.isScrollable)
    map.putInt("left", bounds.left)
    map.putInt("top", bounds.top)
    map.putInt("right", bounds.right)
    map.putInt("bottom", bounds.bottom)
    return map
  }

  private fun collectNodes(
    node: AccessibilityNodeInfo,
    depth: Int,
    out: WritableArray,
    shouldContinue: () -> Boolean,
  ) {
    if (depth > MAX_TREE_DEPTH || !shouldContinue()) return

    val label = nodeText(node)
    if (label.isNotBlank() || node.isClickable || node.isEditable) {
      out.pushMap(nodeToMap(node))
    }

    for (i in 0 until node.childCount) {
      if (!shouldContinue()) break
      val child = node.getChild(i) ?: continue
      collectNodes(child, depth + 1, out, shouldContinue)
      child.recycle()
    }
  }

  private fun traverse(node: AccessibilityNodeInfo, visit: (AccessibilityNodeInfo) -> Unit) {
    visit(node)
    for (i in 0 until node.childCount) {
      val child = node.getChild(i) ?: continue
      traverse(child, visit)
      child.recycle()
    }
  }
}
