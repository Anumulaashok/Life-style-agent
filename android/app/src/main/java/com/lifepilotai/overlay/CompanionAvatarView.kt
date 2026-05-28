package com.lifepilotai.overlay

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.view.View
import kotlin.math.cos
import kotlin.math.sin

/**
 * Holographic anime-inspired AI companion drawn with Canvas (no external assets).
 */
@SuppressLint("ViewConstructor")
class CompanionAvatarView(context: Context) : View(context) {

  var expression: CompanionExpression = CompanionExpression.IDLE
    set(value) {
      field = value
      updateAnimators()
      invalidate()
    }

  private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeWidth = dp(2).toFloat()
    color = Color.parseColor("#8822D3EE")
  }
  private val headPaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val hairPaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val eyePaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val pupilPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.parseColor("#0F172A")
  }
  private val highlightPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.parseColor("#E0F2FE")
  }
  private val mouthPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    style = Paint.Style.STROKE
    strokeWidth = dp(1.5f).toFloat()
    strokeCap = Paint.Cap.ROUND
    color = Color.parseColor("#C4B5FD")
  }
  private val particlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
    color = Color.parseColor("#AA22D3EE")
  }

  private var glowPhase = 0f
  private var ringAngle = 0f
  private var floatOffset = 0f
  private var breathScale = 1f
  private var glowAnimator: ValueAnimator? = null
  private var ringAnimator: ValueAnimator? = null
  private var floatAnimator: ValueAnimator? = null
  private var breathAnimator: ValueAnimator? = null

  init {
    setLayerType(LAYER_TYPE_SOFTWARE, null)
    startIdleMotion()
  }

  fun setGlowPhase(phase: Float) {
    glowPhase = phase
    invalidate()
  }

  private fun startIdleMotion() {
    glowAnimator?.cancel()
    glowAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
      duration = 2400
      repeatCount = ValueAnimator.INFINITE
      repeatMode = ValueAnimator.REVERSE
      addUpdateListener {
        glowPhase = it.animatedValue as Float
        invalidate()
      }
      start()
    }
    floatAnimator?.cancel()
    floatAnimator = ValueAnimator.ofFloat(-dp(3).toFloat(), dp(3).toFloat()).apply {
      duration = 3200
      repeatCount = ValueAnimator.INFINITE
      repeatMode = ValueAnimator.REVERSE
      addUpdateListener {
        floatOffset = it.animatedValue as Float
        invalidate()
      }
      start()
    }
    breathAnimator?.cancel()
    breathAnimator = ValueAnimator.ofFloat(1f, 1.045f, 1f).apply {
      duration = 2800
      repeatCount = ValueAnimator.INFINITE
      addUpdateListener {
        breathScale = it.animatedValue as Float
        invalidate()
      }
      start()
    }
  }

  private fun updateAnimators() {
    val thinking = expression == CompanionExpression.THINKING ||
      expression == CompanionExpression.LISTENING
    if (thinking && ringAnimator == null) {
      ringAnimator = ValueAnimator.ofFloat(0f, 360f).apply {
        duration = 4000
        repeatCount = ValueAnimator.INFINITE
        addUpdateListener {
          ringAngle = it.animatedValue as Float
          invalidate()
        }
        start()
      }
    } else if (!thinking) {
      ringAnimator?.cancel()
      ringAnimator = null
      ringAngle = 0f
    }
  }

  override fun onDraw(canvas: Canvas) {
    val w = width.toFloat()
    val h = height.toFloat()
    val cx = w / 2f
    val cy = h / 2f + floatOffset
    val scale = breathScale

    canvas.save()
    canvas.scale(scale, scale, cx, cy)

    val glowPulse = 0.55f + glowPhase * 0.25f
    glowPaint.shader = RadialGradient(
      cx,
      cy,
      dp(38).toFloat(),
      intArrayOf(
        Color.argb((80 * glowPulse).toInt(), 34, 211, 238),
        Color.argb((40 * glowPulse).toInt(), 139, 92, 246),
        Color.TRANSPARENT,
      ),
      floatArrayOf(0f, 0.55f, 1f),
      Shader.TileMode.CLAMP,
    )
    canvas.drawCircle(cx, cy, dp(36).toFloat(), glowPaint)

    if (expression == CompanionExpression.THINKING ||
      expression == CompanionExpression.LISTENING
    ) {
      drawHoloRings(canvas, cx, cy)
      drawParticles(canvas, cx, cy)
    }

    val headW = dp(34).toFloat()
    val headH = dp(38).toFloat()
    val headRect = RectF(cx - headW / 2, cy - headH / 2 - dp(2), cx + headW / 2, cy + headH / 2 - dp(2))

    headPaint.shader = LinearGradient(
      headRect.left,
      headRect.top,
      headRect.right,
      headRect.bottom,
      intArrayOf(
        Color.parseColor("#99E0F2FE"),
        Color.parseColor("#66C4B5FD"),
        Color.parseColor("#448B5CF6"),
      ),
      null,
      Shader.TileMode.CLAMP,
    )
    canvas.drawOval(headRect, headPaint)

    hairPaint.shader = LinearGradient(
      headRect.left,
      headRect.top,
      headRect.right,
      headRect.top + dp(14),
      intArrayOf(
        Color.parseColor("#AA22D3EE"),
        Color.parseColor("#008B5CF6"),
      ),
      null,
      Shader.TileMode.CLAMP,
    )
    val hairPath = Path().apply {
      arcTo(
        RectF(headRect.left, headRect.top - dp(4), headRect.right, headRect.top + dp(16)),
        200f,
        140f,
        false,
      )
    }
    canvas.drawPath(hairPath, hairPaint)

    drawEyes(canvas, cx, cy - dp(2))
    drawMouth(canvas, cx, cy + dp(10))

    canvas.restore()
  }

  private fun drawHoloRings(canvas: Canvas, cx: Float, cy: Float) {
    val r = dp(30).toFloat()
    canvas.save()
    canvas.rotate(ringAngle, cx, cy)
    ringPaint.color = Color.parseColor("#6622D3EE")
    canvas.drawCircle(cx, cy, r, ringPaint)
    ringPaint.color = Color.parseColor("#88F472B6")
    canvas.rotate(60f, cx, cy)
    canvas.drawCircle(cx, cy, r - dp(4), ringPaint)
    canvas.restore()
  }

  private fun drawParticles(canvas: Canvas, cx: Float, cy: Float) {
    val count = 6
    for (i in 0 until count) {
      val a = Math.toRadians((ringAngle + i * 60).toDouble())
      val pr = dp(26).toFloat()
      val px = cx + pr * cos(a).toFloat()
      val py = cy + pr * sin(a).toFloat()
      canvas.drawCircle(px, py, dp(2).toFloat(), particlePaint)
    }
  }

  private fun drawEyes(canvas: Canvas, cx: Float, cy: Float) {
    val eyeY = cy
    val spacing = dp(9).toFloat()
    when (expression) {
      CompanionExpression.SLEEPY -> {
        drawClosedEye(canvas, cx - spacing, eyeY)
        drawClosedEye(canvas, cx + spacing, eyeY)
      }
      CompanionExpression.FUNNY -> {
        drawEye(canvas, cx - spacing, eyeY - dp(2), wide = true)
        drawWink(canvas, cx + spacing, eyeY)
      }
      CompanionExpression.THINKING -> {
        drawEye(canvas, cx - spacing, eyeY, lookUp = true)
        drawEye(canvas, cx + spacing, eyeY, lookUp = true)
      }
      CompanionExpression.FOCUSED, CompanionExpression.ALERT -> {
        drawEye(canvas, cx - spacing, eyeY, sharp = true)
        drawEye(canvas, cx + spacing, eyeY, sharp = true)
      }
      else -> {
        drawEye(canvas, cx - spacing, eyeY)
        drawEye(canvas, cx + spacing, eyeY)
      }
    }
  }

  private fun drawEye(
    canvas: Canvas,
    cx: Float,
    cy: Float,
    wide: Boolean = false,
    sharp: Boolean = false,
    lookUp: Boolean = false,
  ) {
    val ew = if (wide) dp(9f) else if (sharp) dp(7f) else dp(8f)
    val eh = if (wide) dp(10f) else if (sharp) dp(8f) else dp(9f)
    eyePaint.color = Color.parseColor("#F8FAFC")
    canvas.drawOval(RectF(cx - ew, cy - eh, cx + ew, cy + eh), eyePaint)
    val py = if (lookUp) cy - dp(2) else cy + dp(1)
    canvas.drawCircle(cx, py, dp(2.5f), pupilPaint)
    canvas.drawCircle(cx - dp(1.5f), py - dp(1.5f), dp(1.2f), highlightPaint)
  }

  private fun drawWink(canvas: Canvas, cx: Float, cy: Float) {
    mouthPaint.strokeWidth = dp(2f)
    canvas.drawLine(cx - dp(5), cy, cx + dp(5), cy, mouthPaint)
    mouthPaint.strokeWidth = dp(1.5f)
  }

  private fun drawClosedEye(canvas: Canvas, cx: Float, cy: Float) {
    mouthPaint.color = Color.parseColor("#E2E8F0")
    canvas.drawLine(cx - dp(5), cy, cx + dp(5), cy, mouthPaint)
    mouthPaint.color = Color.parseColor("#C4B5FD")
  }

  private fun drawMouth(canvas: Canvas, cx: Float, cy: Float) {
    val path = Path()
    when (expression) {
      CompanionExpression.HAPPY, CompanionExpression.FLOW -> {
        path.addArc(RectF(cx - dp(6), cy - dp(3), cx + dp(6), cy + dp(5)), 10f, 160f)
      }
      CompanionExpression.FUNNY -> {
        path.moveTo(cx - dp(5), cy)
        path.quadTo(cx, cy + dp(5), cx + dp(5), cy - dp(1))
      }
      CompanionExpression.FOCUSED, CompanionExpression.ALERT -> {
        canvas.drawLine(cx - dp(4), cy, cx + dp(4), cy, mouthPaint)
        return
      }
      CompanionExpression.SLEEPY -> {
        path.addArc(RectF(cx - dp(4), cy, cx + dp(4), cy + dp(4)), 200f, 140f)
      }
      CompanionExpression.THINKING -> {
        val dot = Paint(Paint.ANTI_ALIAS_FLAG).apply {
          color = Color.parseColor("#C4B5FD")
          style = Paint.Style.FILL
        }
        canvas.drawCircle(cx, cy, dp(2f), dot)
        return
      }
      CompanionExpression.STRESSED -> {
        path.moveTo(cx - dp(4), cy + dp(2))
        path.lineTo(cx + dp(4), cy - dp(1))
      }
      else -> {
        path.addArc(RectF(cx - dp(5), cy - dp(2), cx + dp(5), cy + dp(4)), 15f, 150f)
      }
    }
    canvas.drawPath(path, mouthPaint)
  }

  override fun onDetachedFromWindow() {
    glowAnimator?.cancel()
    ringAnimator?.cancel()
    floatAnimator?.cancel()
    breathAnimator?.cancel()
    super.onDetachedFromWindow()
  }

  private fun dp(value: Int): Int =
    (value * resources.displayMetrics.density).toInt()

  private fun dp(value: Float): Float =
    value * resources.displayMetrics.density
}
