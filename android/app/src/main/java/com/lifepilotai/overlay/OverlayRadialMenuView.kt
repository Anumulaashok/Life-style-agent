package com.lifepilotai.overlay

import android.animation.ObjectAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.cos
import kotlin.math.sin

@SuppressLint("ViewConstructor")
class OverlayRadialMenuView(
  context: Context,
  private val companionSize: Int,
  private val onAction: (String) -> Unit,
  private val onDismiss: () -> Unit,
) : FrameLayout(context) {

  private val actions = listOf(
    OverlayMenuAction(OverlayActionIds.SUMMARIZE, "Sum", "📋"),
    OverlayMenuAction(OverlayActionIds.EXPLAIN, "Explain", "💡"),
    OverlayMenuAction(OverlayActionIds.REPLY, "Reply", "💬"),
    OverlayMenuAction(OverlayActionIds.TRANSLATE, "Trans", "🌐"),
    OverlayMenuAction(OverlayActionIds.QUICK_TASK, "Task", "✅"),
    OverlayMenuAction(OverlayActionIds.REMIND_LATER, "Later", "⏰"),
    OverlayMenuAction(OverlayActionIds.ROAST, "Roast", "😂"),
    OverlayMenuAction(OverlayActionIds.FOCUS, "Focus", "🎯"),
  )

  init {
    val size = companionSize * 3
    layoutParams = LayoutParams(size, size)

    val scrim = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      colors = intArrayOf(
        Color.parseColor("#990B1220"),
        Color.parseColor("#44000000"),
        Color.TRANSPARENT,
      )
      gradientType = GradientDrawable.RADIAL_GRADIENT
      gradientRadius = (size / 2).toFloat()
    }
    background = scrim
    setOnClickListener { onDismiss() }

    val radius = companionSize * 0.92f
    val center = size / 2f
    val angleStep = (2 * Math.PI / actions.size).toFloat()

    actions.forEachIndexed { index, action ->
      val angle = angleStep * index - (Math.PI / 2).toFloat()
      val x = center + radius * cos(angle) - dp(30)
      val y = center + radius * sin(angle) - dp(30)

      val chip = createActionChip(action)
      val lp = LayoutParams(dp(60), dp(60))
      lp.leftMargin = x.toInt()
      lp.topMargin = y.toInt()
      chip.layoutParams = lp
      chip.alpha = 0f
      chip.scaleX = 0.4f
      chip.scaleY = 0.4f
      addView(chip)

      chip.animate()
        .alpha(1f)
        .scaleX(1f)
        .scaleY(1f)
        .setDuration(220)
        .setStartDelay((index * 35).toLong())
        .start()
    }

    ObjectAnimator.ofFloat(this, "alpha", 0f, 1f).setDuration(180).start()
  }

  private fun createActionChip(action: OverlayMenuAction): View {
    val container = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      background = OverlayGlassStyle.glassChip(context)
      setPadding(dp(6), dp(5), dp(6), dp(5))
      elevation = dp(8).toFloat()
      setOnClickListener {
        onAction(action.id)
        onDismiss()
      }
    }

    val emoji = TextView(context).apply {
      text = action.emoji
      textSize = 17f
      gravity = Gravity.CENTER
    }
    val label = TextView(context).apply {
      text = action.label
      setTextColor(Color.parseColor(OverlayGlassStyle.TEXT_PRIMARY))
      textSize = 9f
      gravity = Gravity.CENTER
    }
    container.addView(emoji)
    container.addView(label)
    return container
  }

  private fun dp(value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
