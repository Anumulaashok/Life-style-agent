package com.lifepilotai.overlay

import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.widget.LinearLayout
import android.widget.TextView

/**
 * Collapsible mini widgets dock attached near the floating bubble.
 */
class OverlayWidgetDockView(context: Context) : LinearLayout(context) {

  private val focusLabel = TextView(context)
  private val tasksLabel = TextView(context)
  private val modeLabel = TextView(context)
  private val bodyColumn = LinearLayout(context)

  var onClose: (() -> Unit)? = null

  init {
    orientation = VERTICAL
    val bg = GradientDrawable().apply {
      cornerRadius = dp(14).toFloat()
      setColor(Color.parseColor("#E6121829"))
      setStroke(dp(1), Color.parseColor("#5533E5FF"))
    }
    background = bg
    setPadding(dp(10), dp(8), dp(10), dp(8))

    val header = LinearLayout(context).apply {
      orientation = HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
    }

    val title = TextView(context).apply {
      text = "Widgets"
      setTextColor(Color.parseColor("#22D3EE"))
      textSize = 10f
      layoutParams = LayoutParams(0, LayoutParams.WRAP_CONTENT, 1f)
    }

    val closeBtn = TextView(context).apply {
      text = "✕"
      setTextColor(Color.parseColor("#94A3B8"))
      textSize = 14f
      setPadding(dp(6), 0, 0, 0)
      contentDescription = "Hide widgets"
      setOnClickListener { onClose?.invoke() }
    }

    header.addView(title)
    header.addView(closeBtn)

    bodyColumn.orientation = VERTICAL
    listOf(focusLabel, tasksLabel, modeLabel).forEach { tv ->
      tv.setTextColor(Color.parseColor("#CCFFFFFF"))
      tv.textSize = 11f
      bodyColumn.addView(tv)
    }

    addView(header)
    addView(bodyColumn)
    update(focusMinutes = 0, tasksRemaining = 0, mode = "idle", expanded = true)
  }

  fun update(
    focusMinutes: Int,
    tasksRemaining: Int,
    mode: String,
    expanded: Boolean,
  ) {
    visibility = if (expanded) VISIBLE else GONE
    focusLabel.text = if (focusMinutes > 0) "⏱ Focus ${focusMinutes}m" else "⏱ Focus ready"
    tasksLabel.text = "✓ $tasksRemaining tasks"
    modeLabel.text = when (mode) {
      "coding" -> "💻 Coding mode"
      "meeting" -> "📅 Meeting mode"
      "focus" -> "🎯 Focus mode"
      else -> "🤖 LifePilot"
    }
  }

  private fun dp(value: Int): Int =
    (value * resources.displayMetrics.density).toInt()
}
