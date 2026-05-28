package com.lifepilotai.overlay

import android.animation.ObjectAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.widget.FrameLayout
import android.widget.TextView

@SuppressLint("ViewConstructor")
class OverlayVoiceHudView(context: Context) : FrameLayout(context) {

  private val label: TextView
  private var pulseAnimator: ObjectAnimator? = null

  init {
    val bg = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(Color.parseColor("#E00EA5E9"))
      setStroke(dp(2), Color.WHITE)
    }
    background = bg
    layoutParams = LayoutParams(dp(72), dp(72))

    label = TextView(context).apply {
      text = "🎙"
      textSize = 28f
      gravity = Gravity.CENTER
    }
    addView(label, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  fun startListening() {
    label.text = "●"
    pulseAnimator?.cancel()
    pulseAnimator = ObjectAnimator.ofFloat(this, "scaleX", 1f, 1.15f, 1f).apply {
      duration = 900
      repeatCount = ObjectAnimator.INFINITE
      start()
    }
    ObjectAnimator.ofFloat(this, "scaleY", 1f, 1.15f, 1f).apply {
      duration = 900
      repeatCount = ObjectAnimator.INFINITE
      start()
    }
  }

  fun stopListening() {
    pulseAnimator?.cancel()
    scaleX = 1f
    scaleY = 1f
    label.text = "🎙"
  }

  private fun dp(value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
