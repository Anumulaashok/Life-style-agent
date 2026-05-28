package com.lifepilotai.overlay

import android.content.Context
import android.graphics.Rect

enum class PanelAnchorSide {
  /** Panel is to the right of the bubble; arrow on the left edge of the panel. */
  LEFT,
  /** Panel is to the left of the bubble; arrow on the right edge of the panel. */
  RIGHT,
  /** Panel is below the bubble; arrow on the top edge of the panel. */
  TOP,
  /** Panel is above the bubble; arrow on the bottom edge of the panel. */
  BOTTOM,
}

data class OverlayPanelPlacement(
  val x: Int,
  val y: Int,
  val anchorSide: PanelAnchorSide,
)

object OverlayPlacement {
  fun computeMiniPanelPlacement(
    context: Context,
    bubbleX: Int,
    bubbleY: Int,
    bubbleSizePx: Int,
    panelWidthPx: Int,
    panelHeightPx: Int,
  ): OverlayPanelPlacement {
    val dm = context.resources.displayMetrics
    val screenW = dm.widthPixels
    val screenH = dm.heightPixels
    val density = dm.density
    val gap = (12 * density).toInt()
    val margin = (8 * density).toInt()
    val minY = (24 * density).toInt()
    val maxY = screenH - panelHeightPx - (80 * density).toInt()

    val bubbleRect = Rect(
      bubbleX,
      bubbleY,
      bubbleX + bubbleSizePx,
      bubbleY + bubbleSizePx,
    )
    val bubbleCenterX = bubbleRect.centerX()
    val bubbleOnLeftHalf = bubbleCenterX < screenW / 2

    fun panelRect(x: Int, y: Int) = Rect(x, y, x + panelWidthPx, y + panelHeightPx)

    fun fits(rect: Rect): Boolean {
      if (rect.left < margin || rect.top < minY) return false
      if (rect.right > screenW - margin) return false
      if (rect.bottom > screenH - margin) return false
      return !rectsOverlapWithGap(bubbleRect, rect, gap)
    }

    fun clampY(y: Int): Int = y.coerceIn(minY, maxY.coerceAtLeast(minY))

    fun alignYBeside(): Int {
      val centered = bubbleY + bubbleSizePx / 2 - panelHeightPx / 2
      return clampY(centered)
    }

    val candidates = mutableListOf<OverlayPanelPlacement>()

    if (bubbleOnLeftHalf) {
      val x = bubbleX + bubbleSizePx + gap
      val y = alignYBeside()
      candidates.add(OverlayPanelPlacement(x, y, PanelAnchorSide.LEFT))
    } else {
      val x = bubbleX - panelWidthPx - gap
      val y = alignYBeside()
      candidates.add(OverlayPanelPlacement(x, y, PanelAnchorSide.RIGHT))
    }

    if (!bubbleOnLeftHalf) {
      val x = bubbleX + bubbleSizePx + gap
      candidates.add(OverlayPanelPlacement(x, alignYBeside(), PanelAnchorSide.LEFT))
    } else {
      val x = bubbleX - panelWidthPx - gap
      candidates.add(OverlayPanelPlacement(x, alignYBeside(), PanelAnchorSide.RIGHT))
    }

    val yAbove = bubbleY - panelHeightPx - gap
    val xAboveCentered = bubbleCenterX - panelWidthPx / 2
    candidates.add(OverlayPanelPlacement(xAboveCentered, yAbove, PanelAnchorSide.BOTTOM))

    val yBelow = bubbleY + bubbleSizePx + gap
    candidates.add(OverlayPanelPlacement(xAboveCentered, yBelow, PanelAnchorSide.TOP))

    for (placement in candidates) {
      val rect = panelRect(placement.x, placement.y)
      if (fits(rect)) {
        return placement.copy(y = clampY(placement.y))
      }
    }

    val fallbackX = if (bubbleOnLeftHalf) {
      (bubbleX + bubbleSizePx + gap).coerceAtMost(screenW - panelWidthPx - margin)
    } else {
      (bubbleX - panelWidthPx - gap).coerceAtLeast(margin)
    }
    val fallbackY = clampY(bubbleY - panelHeightPx - gap)
    val anchor =
      if (bubbleOnLeftHalf) PanelAnchorSide.LEFT
      else PanelAnchorSide.RIGHT
    return OverlayPanelPlacement(fallbackX, fallbackY, anchor)
  }

  private fun rectsOverlapWithGap(a: Rect, b: Rect, gap: Int): Boolean {
    return a.left < b.right + gap &&
      a.right + gap > b.left &&
      a.top < b.bottom + gap &&
      a.bottom + gap > b.top
  }

  fun dp(context: Context, value: Int): Int =
    (value * context.resources.displayMetrics.density).toInt()
}
