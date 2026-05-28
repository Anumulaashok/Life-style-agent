package com.lifepilotai.overlay

import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewTreeObserver
import android.view.WindowManager
import com.lifepilotai.MainActivity
import com.lifepilotai.context.ContextStateHolder

object FloatingOverlayManager {
  private var bubbleView: FloatingBubbleView? = null
  private var radialMenu: OverlayRadialMenuView? = null
  private var miniPanel: OverlayMiniPanelView? = null
  private var voiceHud: OverlayVoiceHudView? = null
  private var widgetDock: OverlayWidgetDockView? = null
  private var windowManager: WindowManager? = null
  private var layoutParams: WindowManager.LayoutParams? = null
  private val handler = Handler(Looper.getMainLooper())
  private var privacyCheckRunnable: Runnable? = null

  var isShowing: Boolean = false
    private set

  var isRadialOpen: Boolean = false
    private set

  var isPanelOpen: Boolean = false
    private set

  private fun runOnMain(block: () -> Unit) {
    OverlayUiScheduler.run(block)
  }

  private fun safeBubble(): FloatingBubbleView? {
    val bubble = bubbleView ?: return null
    return if (bubble.isAttachedToWindow) bubble else null
  }

  private fun safeWidgetDock(): OverlayWidgetDockView? {
    val dock = widgetDock ?: return null
    return if (dock.isAttachedToWindow) dock else null
  }

  fun show(context: Context) {
    runOnMain { showOnMain(context) }
  }

  fun hide() {
    runOnMain { hideOnMain() }
  }

  fun refreshPrivacyState(context: Context) {
    runOnMain { refreshPrivacyStateOnMain(context) }
  }

  fun setMiniPanelContent(title: String, body: String, hint: String?) {
    runOnMain {
      if (!isPanelOpen) return@runOnMain
      miniPanel?.updateContent(title, body, hint)
    }
  }

  /** Opens the glass suggestion card (proactive only — not shown on companion tap). */
  fun showSuggestionPanel(title: String, body: String, hint: String?) {
    runOnMain {
      val wm = windowManager ?: return@runOnMain
      val bubble = bubbleView ?: return@runOnMain
      val params = layoutParams ?: return@runOnMain
      if (isRadialOpen) hideRadialMenu()
      showMiniPanel(bubble.context.applicationContext, wm, bubble, params)
      miniPanel?.updateContent(title, body, hint)
    }
  }

  fun dismissQuickPanel() {
    runOnMain { hideMiniPanel() }
  }

  fun dismissWidgetDock() {
    runOnMain { hideWidgetDock() }
  }

  fun setWidgetDock(
    focusMinutes: Int,
    tasksRemaining: Int,
    mode: String,
    expanded: Boolean,
  ) {
    runOnMain {
      if (!isShowing) return@runOnMain
      if (!expanded) {
        hideWidgetDock()
        return@runOnMain
      }
      val wm = windowManager ?: return@runOnMain
      val params = layoutParams ?: return@runOnMain
      if (widgetDock == null) {
        val ctx = bubbleView?.context?.applicationContext ?: return@runOnMain
        showWidgetDock(ctx, wm, params)
      }
      safeWidgetDock()?.update(focusMinutes, tasksRemaining, mode, true)
    }
  }

  fun setOverlayIntelligence(productivityScore: Int, mood: String) {
    runOnMain {
      if (!isShowing) return@runOnMain
      safeBubble()?.setIntelligenceState(productivityScore, mood)
    }
  }

  fun setBubbleAlpha(context: Context, alpha: Float) {
    runOnMain {
      OverlayPreferences.setAlpha(context, alpha)
      if (!isShowing) return@runOnMain
      safeBubble()?.setBubbleAlpha(alpha)
    }
  }

  fun showVoiceHud(context: Context) {
    runOnMain { showVoiceHudOnMain(context) }
  }

  fun hideVoiceHud() {
    runOnMain { hideVoiceHudOnMain() }
  }

  private fun showOnMain(context: Context) {
    if (isShowing || !OverlayPreferences.isOverlayEnabled(context)) return
    if (OverlayPrivacyGuard.shouldHideOverlay()) return

    val appContext = context.applicationContext
    ContextStateHolder.init(appContext)

    val wm = appContext.getSystemService(Context.WINDOW_SERVICE) as WindowManager
    val params = FloatingBubbleView.createLayoutParams(appContext)

    val bubble = FloatingBubbleView(appContext, wm, params)
    bubble.applySavedPosition()
  // Single tap → quick actions · long press → voice · double tap → instant analyze
    bubble.onTap = {
      if (isRadialOpen) {
        hideRadialMenu()
      } else if (isPanelOpen) {
        hideMiniPanel()
      } else {
        showRadialMenu(appContext, wm, bubble, params)
      }
    }
    bubble.onLongPress = {
      hideRadialMenu()
      showVoiceHudOnMain(appContext)
    }
    bubble.onDoubleTap = {
      hideRadialMenu()
      dispatchAction(appContext, OverlayActionIds.SCREENSHOT_ANALYZE)
    }
    bubble.onDragEnd = { x, y ->
      OverlayPreferences.savePosition(appContext, x, y)
    }

    wm.addView(bubble, params)
    bubbleView = bubble
    windowManager = wm
    layoutParams = params
    isShowing = true
    startPrivacyMonitor(appContext)
    OverlayEventEmitter.emitState("shown")
  }

  private fun hideOnMain() {
    stopPrivacyMonitor()
    hideRadialMenu()
    hideMiniPanel()
    hideVoiceHud()
    hideWidgetDock()
    if (!isShowing) return
    val wm = windowManager ?: return
    val bubble = bubbleView ?: return
    try {
      wm.removeView(bubble)
    } catch (_: Exception) {
      // already detached
    }
    bubbleView = null
    windowManager = null
    layoutParams = null
    isShowing = false
    OverlayEventEmitter.emitState("hidden")
  }

  private fun refreshPrivacyStateOnMain(context: Context) {
    if (!OverlayPreferences.isOverlayEnabled(context)) {
      if (isShowing) hideOnMain()
      return
    }
    if (OverlayPrivacyGuard.shouldHideOverlay()) {
      if (isShowing) hideOnMain()
      return
    }
    if (!isShowing && OverlayPreferences.isAlwaysOn(context)) {
      showOnMain(context)
    }
  }

  private fun showWidgetDock(
    context: Context,
    wm: WindowManager,
    params: WindowManager.LayoutParams,
  ) {
    hideWidgetDock()
    val dock = OverlayWidgetDockView(context.applicationContext)
    dock.onClose = { hideWidgetDock() }
    val dockParams = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      params.type,
      params.flags,
      params.format,
    ).apply {
      gravity = params.gravity
      x = (params.x - dp(context, 8)).coerceAtLeast(0)
      y = (params.y + dp(context, 72)).coerceAtLeast(dp(context, 24))
    }
    wm.addView(dock, dockParams)
    widgetDock = dock
  }

  private fun hideWidgetDock() {
    val wm = windowManager ?: return
    val dock = widgetDock ?: return
    try {
      wm.removeView(dock)
    } catch (_: Exception) {
    }
    widgetDock = null
  }

  private fun showVoiceHudOnMain(context: Context) {
    if (!isShowing) return
    val wm = windowManager ?: return
    val bubble = bubbleView ?: return
    val params = layoutParams ?: return
    hideVoiceHudOnMain()
    val hud = OverlayVoiceHudView(context.applicationContext)
    hud.startListening()
    bubble.setAvatarState("listening")
    val hudParams = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      params.type,
      params.flags,
      params.format,
    ).apply {
      gravity = params.gravity
      x = params.x
      y = params.y - dp(context, 80)
    }
    wm.addView(hud, hudParams)
    voiceHud = hud
  }

  private fun hideVoiceHudOnMain() {
    val wm = windowManager ?: return
    val hud = voiceHud ?: return
    try {
      wm.removeView(hud)
    } catch (_: Exception) {
    }
    voiceHud = null
    bubbleView?.setAvatarState("idle")
  }

  private fun showRadialMenu(
    context: Context,
    wm: WindowManager,
    bubble: FloatingBubbleView,
    params: WindowManager.LayoutParams,
  ) {
    hideRadialMenu()
    hideMiniPanel()
    hideWidgetDock()
    val size = dp(context, FloatingBubbleView.CONTAINER_DP)
    bubble.setAvatarState("happy")
    val menu = OverlayRadialMenuView(context.applicationContext, size, { actionId ->
      dispatchAction(context, actionId)
    }, {
      hideRadialMenu()
    })
    val menuParams = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      params.type,
      params.flags,
      params.format,
    ).apply {
      gravity = params.gravity
      x = (params.x - size).coerceAtLeast(0)
      y = (params.y - size).coerceAtLeast(0)
    }
    wm.addView(menu, menuParams)
    radialMenu = menu
    isRadialOpen = true
    bringBubbleAbovePanel(wm, bubble, params)
    OverlayEventEmitter.emitState("radial_open")
  }

  private fun hideRadialMenu() {
    if (!isRadialOpen) return
    val wm = windowManager ?: return
    val menu = radialMenu ?: return
    try {
      wm.removeView(menu)
    } catch (_: Exception) {
    }
    radialMenu = null
    isRadialOpen = false
    bubbleView?.setAvatarState("idle")
    OverlayEventEmitter.emitState("radial_closed")
  }

  private fun showMiniPanel(
    context: Context,
    wm: WindowManager,
    bubble: FloatingBubbleView,
    params: WindowManager.LayoutParams,
  ) {
    hideMiniPanel()
    hideWidgetDock()

    val panel = OverlayMiniPanelView(context.applicationContext)
    panel.onClose = { hideMiniPanel() }
    panel.updateContent(
      title = "✦ Suggestion",
      body = "",
      hint = "Tap companion for quick actions · long-press voice",
    )
    val panelParams = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      params.type,
      params.flags,
      params.format,
    ).apply {
      gravity = params.gravity
      x = 0
      y = 0
    }
    panel.visibility = View.INVISIBLE
    wm.addView(panel, panelParams)
    miniPanel = panel
    isPanelOpen = true
    bubble.setPanelOpenHighlight(true)
    positionMiniPanelClearOfBubble(context, wm, panel, panelParams, params, bubble)
    OverlayEventEmitter.emitState("panel_open")
  }

  /**
   * Places the quick panel on the open side of the screen (toward center), with an arrow
   * pointing at the bubble. The bubble is re-layered above the panel so it is never covered.
   */
  private fun positionMiniPanelClearOfBubble(
    context: Context,
    wm: WindowManager,
    panel: OverlayMiniPanelView,
    panelParams: WindowManager.LayoutParams,
    bubbleParams: WindowManager.LayoutParams,
    bubble: FloatingBubbleView,
  ) {
    val bubbleSize = dp(context, FloatingBubbleView.CONTAINER_DP)
    val panelWidth = dp(context, 292)
    val estimatedPanelHeight = dp(context, 200)

    fun applyPlacement() {
      val placement = OverlayPlacement.computeMiniPanelPlacement(
        context,
        bubbleParams.x,
        bubbleParams.y,
        bubbleSize,
        panelWidth,
        panel.height.coerceAtLeast(estimatedPanelHeight),
      )
      panel.setAnchorSide(placement.anchorSide)
      panelParams.x = placement.x.coerceAtLeast(0)
      panelParams.y = placement.y
      try {
        wm.updateViewLayout(panel, panelParams)
      } catch (_: Exception) {
      }
      panel.visibility = View.VISIBLE
      bringBubbleAbovePanel(wm, bubble, bubbleParams)
    }

    panel.viewTreeObserver.addOnGlobalLayoutListener(
      object : ViewTreeObserver.OnGlobalLayoutListener {
        override fun onGlobalLayout() {
          panel.viewTreeObserver.removeOnGlobalLayoutListener(this)
          applyPlacement()
        }
      },
    )
  }

  private fun bringBubbleAbovePanel(
    wm: WindowManager,
    bubble: FloatingBubbleView,
    bubbleParams: WindowManager.LayoutParams,
  ) {
    bubble.elevation = dp(bubble.context, 28).toFloat()
    try {
      wm.removeView(bubble)
      wm.addView(bubble, bubbleParams)
    } catch (_: Exception) {
      // already topmost or detached
    }
  }

  private fun restoreBubbleLayer(bubble: FloatingBubbleView?) {
    bubble?.setPanelOpenHighlight(false)
    bubble?.elevation = dp(bubble.context, 10).toFloat()
  }

  private fun hideMiniPanel() {
    if (!isPanelOpen) return
    val wm = windowManager ?: return
    val panel = miniPanel ?: return
    restoreBubbleLayer(bubbleView)
    try {
      wm.removeView(panel)
    } catch (_: Exception) {
    }
    miniPanel = null
    isPanelOpen = false
    OverlayEventEmitter.emitState("panel_closed")
  }

  private fun dispatchAction(context: Context, actionId: String) {
    OverlayEventEmitter.emitAction(actionId)
    when (actionId) {
      OverlayActionIds.VOICE -> showVoiceHudOnMain(context)
      else -> launchAppWithAction(context, actionId)
    }
  }

  private fun launchAppWithAction(context: Context, actionId: String) {
    val intent = Intent(context, MainActivity::class.java).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
      putExtra(MainActivity.EXTRA_OVERLAY_ACTION, actionId)
    }
    context.startActivity(intent)
    hideVoiceHudOnMain()
  }

  private fun startPrivacyMonitor(context: Context) {
    stopPrivacyMonitor()
    privacyCheckRunnable = object : Runnable {
      override fun run() {
        refreshPrivacyStateOnMain(context.applicationContext)
        handler.postDelayed(this, 2500)
      }
    }
    handler.postDelayed(privacyCheckRunnable!!, 3000)
  }

  private fun stopPrivacyMonitor() {
    privacyCheckRunnable?.let { handler.removeCallbacks(it) }
    privacyCheckRunnable = null
  }

  private fun dp(context: Context, value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
