package com.lifepilotai.overlay

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

@SuppressLint("ViewConstructor")
class OverlayMiniPanelView(context: Context) : FrameLayout(context) {

  private var titleView: TextView
  private var bodyView: TextView
  private var hintView: TextView
  private var badgeView: TextView
  private var anchorArrow: TextView
  private var panelWidthPx: Int
  private var contentRoot: LinearLayout

  var onClose: (() -> Unit)? = null

  init {
    panelWidthPx = dp(292)
    layoutParams = LayoutParams(panelWidthPx, LayoutParams.WRAP_CONTENT)

    background = OverlayGlassStyle.glassCard(context, 22).apply {
      setColor(android.graphics.Color.parseColor("#FF0F172A"))
    }
    elevation = dp(14).toFloat()

    contentRoot = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(16), dp(14), dp(16), dp(14))
    }

    badgeView = TextView(context).apply {
      text = "✦ AI SUGGESTION"
      setTextColor(Color.parseColor(OverlayGlassStyle.PINK))
      textSize = 9f
      letterSpacing = 0.12f
      setTypeface(typeface, android.graphics.Typeface.BOLD)
    }
    contentRoot.addView(badgeView)

    val header = LinearLayout(context).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(0, dp(6), 0, 0)
    }

    titleView = TextView(context).apply {
      text = "LifePilot"
      setTextColor(Color.parseColor(OverlayGlassStyle.CYAN))
      textSize = 15f
      setTypeface(typeface, android.graphics.Typeface.BOLD)
      layoutParams = LinearLayout.LayoutParams(0, LayoutParams.WRAP_CONTENT, 1f)
    }

    val closeBtn = TextView(context).apply {
      text = "✕"
      setTextColor(Color.parseColor(OverlayGlassStyle.TEXT_MUTED))
      textSize = 18f
      setPadding(dp(10), 0, 0, 0)
      contentDescription = "Close panel"
      setOnClickListener { onClose?.invoke() }
    }

    header.addView(titleView)
    header.addView(closeBtn)
    contentRoot.addView(header)

    val scroll = ScrollView(context)
    val column = LinearLayout(context).apply {
      orientation = LinearLayout.VERTICAL
    }

    bodyView = TextView(context).apply {
      setTextColor(Color.parseColor(OverlayGlassStyle.TEXT_PRIMARY))
      textSize = 13f
      setLineSpacing(0f, 1.25f)
      text = "Context-aware suggestion from your holographic co-pilot."
      setPadding(0, dp(10), 0, 0)
    }
    hintView = TextView(context).apply {
      setTextColor(Color.parseColor(OverlayGlassStyle.TEXT_MUTED))
      textSize = 10f
      text = "Tap companion · long-press voice · double-tap analyze"
      setPadding(0, dp(10), 0, 0)
    }

    column.addView(bodyView)
    column.addView(hintView)
    scroll.addView(column)
    contentRoot.addView(scroll, LinearLayout.LayoutParams(panelWidthPx - dp(32), dp(148)))

    addView(contentRoot, LayoutParams(panelWidthPx, LayoutParams.WRAP_CONTENT))

    anchorArrow = TextView(context).apply {
      text = "◀"
      setTextColor(Color.parseColor(OverlayGlassStyle.PURPLE))
      textSize = 14f
      visibility = View.GONE
    }
    addView(
      anchorArrow,
      LayoutParams(LayoutParams.WRAP_CONTENT, LayoutParams.WRAP_CONTENT),
    )
  }

  fun setAnchorSide(side: PanelAnchorSide) {
    anchorArrow.visibility = View.VISIBLE
    val lp = anchorArrow.layoutParams as LayoutParams
    val pad = dp(6)
    when (side) {
      PanelAnchorSide.LEFT -> {
        anchorArrow.text = "◀"
        lp.gravity = Gravity.CENTER_VERTICAL or Gravity.START
        lp.leftMargin = -dp(10)
        contentRoot.setPadding(dp(16) + pad, dp(14), dp(16), dp(14))
      }
      PanelAnchorSide.RIGHT -> {
        anchorArrow.text = "▶"
        lp.gravity = Gravity.CENTER_VERTICAL or Gravity.END
        lp.rightMargin = -dp(10)
        contentRoot.setPadding(dp(16), dp(14), dp(16) + pad, dp(14))
      }
      PanelAnchorSide.TOP -> {
        anchorArrow.text = "▲"
        lp.gravity = Gravity.CENTER_HORIZONTAL or Gravity.TOP
        lp.topMargin = -dp(8)
        contentRoot.setPadding(dp(16), dp(14) + pad, dp(16), dp(14))
      }
      PanelAnchorSide.BOTTOM -> {
        anchorArrow.text = "▼"
        lp.gravity = Gravity.CENTER_HORIZONTAL or Gravity.BOTTOM
        lp.bottomMargin = -dp(8)
        contentRoot.setPadding(dp(16), dp(14), dp(16), dp(14) + pad)
      }
    }
    anchorArrow.layoutParams = lp
    anchorArrow.bringToFront()
  }

  fun updateContent(title: String, body: String, hint: String? = null) {
    titleView.text = title
    bodyView.text = body
    if (hint != null) hintView.text = hint
  }

  private fun dp(value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
