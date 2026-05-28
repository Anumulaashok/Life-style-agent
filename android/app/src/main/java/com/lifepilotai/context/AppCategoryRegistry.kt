package com.lifepilotai.context

object AppCategoryRegistry {
  private val workPackages = setOf(
    "com.google.android.apps.docs",
    "com.microsoft.office.outlook",
    "com.slack",
    "com.todoist",
    "com.notion.id",
    "com.google.android.gm",
    "us.zoom.videomeetings",
    "com.android.chrome",
    "com.google.android.apps.chrome",
    "org.mozilla.firefox",
    "com.termux",
    "com.android.vending",
  )

  private val distractionPackages = setOf(
    "com.google.android.youtube",
    "com.instagram.android",
    "com.twitter.android",
    "com.facebook.katana",
    "com.zhiliaoapp.musically",
    "com.snapchat.android",
    "com.reddit.frontpage",
    "com.netflix.mediaclient",
  )

  private val healthPackages = setOf(
    "com.google.android.apps.fitness",
    "com.strava",
  )

  private val communicationPackages = setOf(
    "com.whatsapp",
    "com.google.android.apps.messaging",
    "com.android.messaging",
    "org.telegram.messenger",
    "com.discord",
  )

  private val devPackages = setOf(
    "com.android.shell",
    "com.termux",
    "com.github.android",
  )

  fun categorize(packageName: String): String {
    return when {
      packageName.contains("lifepilot") -> "productivity"
      workPackages.any { packageName.startsWith(it) || packageName == it } -> "work"
      distractionPackages.any { packageName.startsWith(it) || packageName == it } -> "distraction"
      healthPackages.any { packageName.startsWith(it) || packageName == it } -> "health"
      communicationPackages.any { packageName.startsWith(it) || packageName == it } -> "communication"
      devPackages.any { packageName.contains("studio") || packageName.contains("git") } -> "development"
      packageName.contains("youtube") -> "distraction"
      packageName.contains("slack") -> "work"
      packageName.contains("code") || packageName.contains("studio") -> "development"
      else -> "other"
    }
  }

  fun isDistraction(packageName: String): Boolean =
    categorize(packageName) == "distraction"

  fun isWork(packageName: String): Boolean {
    val cat = categorize(packageName)
    return cat == "work" || cat == "development" || cat == "productivity"
  }
}
