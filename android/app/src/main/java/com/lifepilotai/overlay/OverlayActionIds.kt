package com.lifepilotai.overlay

object OverlayActionIds {
  const val AI_CHAT = "ai_chat"
  const val VOICE = "voice"
  const val SUMMARIZE = "summarize"
  const val EXPLAIN = "explain"
  const val REPLY = "reply"
  const val TRANSLATE = "translate"
  const val QUICK_TASK = "quick_task"
  const val REMIND_LATER = "remind_later"
  const val ROAST = "roast"
  const val PLAN_DAY = "plan_day"
  const val FOCUS = "focus"
  const val SUMMARIZE_NOTIFICATIONS = "summarize_notifications"
  const val SCREENSHOT_ANALYZE = "screenshot_analyze"
  const val CODING = "coding"
  const val MEMORY = "memory"
  const val NOTES = "notes"
}

data class OverlayMenuAction(
  val id: String,
  val label: String,
  val emoji: String,
)
