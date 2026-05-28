package com.lifepilotai.overlay

import android.content.Context
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.LayerDrawable

object OverlayGlassStyle {
  const val CYAN = "#22D3EE"
  const val PURPLE = "#8B5CF6"
  const val PINK = "#F472B6"
  const val GLASS_FILL = "#FF0F172A"
  const val GLASS_FILL_DARK = "#E6050B14"
  const val TEXT_PRIMARY = "#F1F5F9"
  const val TEXT_MUTED = "#94A3B8"

  fun glassCard(context: Context, cornerDp: Int = 20, dark: Boolean = false): GradientDrawable {
    return GradientDrawable().apply {
      cornerRadius = dp(context, cornerDp).toFloat()
      setColor(Color.parseColor(if (dark) GLASS_FILL_DARK else GLASS_FILL))
      setStroke(dp(context, 1), Color.parseColor("#66A78BFA"))
    }
  }

  fun glassChip(context: Context): GradientDrawable {
    return GradientDrawable().apply {
      cornerRadius = dp(context, 14).toFloat()
      setColor(Color.parseColor("#CC0B1220"))
      setStroke(dp(context, 1), Color.parseColor("#8822D3EE"))
    }
  }

  fun hologramAura(context: Context): LayerDrawable {
    val outer = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      colors = intArrayOf(
        Color.parseColor("#0022D3EE"),
        Color.parseColor("#448B5CF6"),
        Color.parseColor("#0022D3EE"),
      )
      gradientType = GradientDrawable.RADIAL_GRADIENT
      gradientRadius = dp(context, 42).toFloat()
    }
    val inner = GradientDrawable().apply {
      shape = GradientDrawable.OVAL
      setColor(Color.parseColor("#00000000"))
      setStroke(dp(context, 1), Color.parseColor("#5522D3EE"))
    }
    return LayerDrawable(arrayOf(outer, inner))
  }

  fun dp(context: Context, value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
