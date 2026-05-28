package com.lifepilotai.overlay

import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import kotlin.math.abs

@SuppressLint("ViewConstructor")
class FloatingBubbleView(
  context: Context,
  private val windowManager: WindowManager,
  private val layoutParams: WindowManager.LayoutParams,
) : FrameLayout(context) {

  companion object {
    /** Touch target + halo (WindowManager footprint). */
    const val CONTAINER_DP = 76

    /** Visible holographic companion art. */
    const val COMPANION_DP = 56

    fun createLayoutParams(context: Context): WindowManager.LayoutParams {
      val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      } else {
        @Suppress("DEPRECATION")
        WindowManager.LayoutParams.TYPE_PHONE
      }

      val density = context.resources.displayMetrics.density
      val defaultX = (12 * density).toInt()
      val defaultY = (context.resources.displayMetrics.heightPixels * 0.62f).toInt()
      val (x, y) = OverlayPreferences.loadPosition(context, defaultX, defaultY)

      return WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        type,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
          WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
          WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
        PixelFormat.TRANSLUCENT,
      ).apply {
        gravity = Gravity.TOP or Gravity.START
        this.x = x
        this.y = y
      }
    }
  }

  private var initialX = 0
  private var initialY = 0
  private var touchX = 0f
  private var touchY = 0f
  private var isDragging = false
  private var longPressTriggered = false
  private var lastTapAt = 0L
  private val handler = Handler(Looper.getMainLooper())
  private val containerPx = dp(CONTAINER_DP)
  private val companionPx = dp(COMPANION_DP)

  private lateinit var companion: CompanionAvatarView
  private lateinit var auraRing: View

  var onTap: (() -> Unit)? = null
  var onLongPress: (() -> Unit)? = null
  var onDoubleTap: (() -> Unit)? = null
  var onDragEnd: ((Int, Int) -> Unit)? = null

  init {
    alpha = OverlayPreferences.getAlpha(context)
    clipChildren = false
    clipToPadding = false

    auraRing = View(context).apply {
      background = OverlayGlassStyle.hologramAura(context)
      alpha = 0.85f
    }
    addView(
      auraRing,
      LayoutParams(containerPx, containerPx).apply { gravity = Gravity.CENTER },
    )

    companion = CompanionAvatarView(context)
    addView(
      companion,
      LayoutParams(companionPx, companionPx).apply {
        gravity = Gravity.CENTER
        topMargin = -dp(4)
      },
    )

    elevation = dp(16).toFloat()
    setOnTouchListener { _, event -> handleTouch(event) }
  }

  fun setAvatarState(state: String) {
    companion.expression = expressionFromLegacyState(state)
    when (companion.expression) {
      CompanionExpression.LISTENING -> companion.expression = CompanionExpression.LISTENING
      CompanionExpression.THINKING -> Unit
      CompanionExpression.ALERT -> pulseAlert()
      else -> Unit
    }
  }

  fun setIntelligenceState(productivityScore: Int, mood: String) {
    companion.expression = when {
      productivityScore >= 75 -> CompanionExpression.FLOW
      productivityScore >= 55 -> CompanionExpression.HAPPY
      mood == "stressed" || productivityScore < 40 -> CompanionExpression.STRESSED
      mood == "focused" -> CompanionExpression.FOCUSED
      else -> CompanionExpression.IDLE
    }
    auraRing.alpha = when (companion.expression) {
      CompanionExpression.FOCUSED -> 0.65f
      CompanionExpression.STRESSED -> 0.92f
      CompanionExpression.FLOW -> 1f
      else -> 0.85f
    }
  }

  fun setBubbleAlpha(value: Float) {
    alpha = value.coerceIn(0.45f, 1f)
    OverlayPreferences.setAlpha(context, alpha)
  }

  fun setPanelOpenHighlight(active: Boolean) {
    elevation = if (active) dp(28).toFloat() else dp(16).toFloat()
    val stroke = if (active) dp(3) else dp(1)
    val ring = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(Color.TRANSPARENT)
      setStroke(stroke, Color.parseColor(if (active) "#F472B6" else "#5522D3EE"))
    }
    auraRing.background = if (active) ring else OverlayGlassStyle.hologramAura(context)
    scaleX = if (active) 1.06f else 1f
    scaleY = if (active) 1.06f else 1f
    companion.expression = if (active) {
      CompanionExpression.HAPPY
    } else {
      CompanionExpression.IDLE
    }
  }

  private fun pulseAlert() {
    ObjectAnimator.ofFloat(this, "scaleX", 1f, 1.12f, 1f).setDuration(320).start()
    ObjectAnimator.ofFloat(this, "scaleY", 1f, 1.12f, 1f).setDuration(320).start()
  }

  private val longPressRunnable = Runnable {
    if (!isDragging) {
      longPressTriggered = true
      companion.expression = CompanionExpression.LISTENING
      onLongPress?.invoke()
    }
  }

  private val singleTapRunnable = Runnable {
    if (!isDragging && !longPressTriggered) {
      onTap?.invoke()
    }
  }

  private fun handleTouch(event: MotionEvent): Boolean {
    when (event.action) {
      MotionEvent.ACTION_DOWN -> {
        initialX = layoutParams.x
        initialY = layoutParams.y
        touchX = event.rawX
        touchY = event.rawY
        isDragging = false
        longPressTriggered = false
        handler.removeCallbacks(singleTapRunnable)
        handler.postDelayed(longPressRunnable, 480)
        return true
      }
      MotionEvent.ACTION_MOVE -> {
        val dx = (event.rawX - touchX).toInt()
        val dy = (event.rawY - touchY).toInt()
        if (abs(dx) > 8 || abs(dy) > 8) {
          isDragging = true
          handler.removeCallbacks(longPressRunnable)
          handler.removeCallbacks(singleTapRunnable)
        }
        layoutParams.x = (initialX + dx).coerceIn(0, maxX())
        layoutParams.y = (initialY + dy).coerceIn(statusBarInset(), maxY())
        windowManager.updateViewLayout(this, layoutParams)
        return true
      }
      MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
        handler.removeCallbacks(longPressRunnable)
        if (!isDragging && !longPressTriggered) {
          val now = System.currentTimeMillis()
          if (now - lastTapAt < 320) {
            handler.removeCallbacks(singleTapRunnable)
            lastTapAt = 0
            companion.expression = CompanionExpression.THINKING
            onDoubleTap?.invoke()
          } else {
            lastTapAt = now
            handler.postDelayed(singleTapRunnable, 280)
          }
        } else if (isDragging) {
          snapToEdgeWithVelocity(event.rawX - touchX)
          onDragEnd?.invoke(layoutParams.x, layoutParams.y)
        }
        if (!longPressTriggered && companion.expression == CompanionExpression.LISTENING) {
          companion.expression = CompanionExpression.IDLE
        }
        return true
      }
    }
    return false
  }

  private fun snapToEdgeWithVelocity(velocityX: Float) {
    val display = context.resources.displayMetrics
    val mid = display.widthPixels / 2
    val snapLeft = layoutParams.x + width / 2 < mid || velocityX < -200
    layoutParams.x = if (snapLeft) dp(10) else display.widthPixels - width - dp(10)
    layoutParams.y = layoutParams.y.coerceIn(statusBarInset(), maxY())
    windowManager.updateViewLayout(this, layoutParams)
    OverlayPreferences.savePosition(context, layoutParams.x, layoutParams.y)
  }

  fun applySavedPosition() {
    val defaultX = dp(10)
    val defaultY = (context.resources.displayMetrics.heightPixels * 0.62f).toInt()
    val (x, y) = OverlayPreferences.loadPosition(context, defaultX, defaultY)
    layoutParams.x = x.coerceIn(0, maxX())
    layoutParams.y = y.coerceIn(statusBarInset(), maxY())
    try {
      windowManager.updateViewLayout(this, layoutParams)
    } catch (_: Exception) {
    }
  }

  private fun maxX(): Int {
    val w = context.resources.displayMetrics.widthPixels
    return (w - width - dp(6)).coerceAtLeast(0)
  }

  private fun maxY(): Int {
    val h = context.resources.displayMetrics.heightPixels
    return (h - height - dp(72)).coerceAtLeast(statusBarInset())
  }

  private fun statusBarInset(): Int = dp(20)

  private fun dp(value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
