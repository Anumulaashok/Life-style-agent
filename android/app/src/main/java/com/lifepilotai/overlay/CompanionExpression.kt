package com.lifepilotai.overlay

enum class CompanionExpression {
  IDLE,
  HAPPY,
  THINKING,
  FOCUSED,
  FUNNY,
  SLEEPY,
  ALERT,
  LISTENING,
  FLOW,
  STRESSED,
}

fun expressionFromLegacyState(state: String): CompanionExpression =
  when (state) {
    "listening" -> CompanionExpression.LISTENING
    "thinking" -> CompanionExpression.THINKING
    "alert" -> CompanionExpression.ALERT
    "focused" -> CompanionExpression.FOCUSED
    "flow" -> CompanionExpression.FLOW
    "stressed" -> CompanionExpression.STRESSED
    "happy" -> CompanionExpression.HAPPY
    "funny" -> CompanionExpression.FUNNY
    "sleepy" -> CompanionExpression.SLEEPY
    else -> CompanionExpression.IDLE
  }
