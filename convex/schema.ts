import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // ── Users ──────────────────────────────────────────────────────────
  // Linked to Clerk via tokenIdentifier. One row per authenticated user.
  users: defineTable({
    tokenIdentifier: v.string(),
    email: v.string(),
    name: v.string(),
    createdAt: v.number(),
  }).index("by_tokenIdentifier", ["tokenIdentifier"]),

  // ── Profiles ───────────────────────────────────────────────────────
  // Multiple per user. "Work" and "Personal" created by default.
  // Optional schedule for time-based auto-switching.
  profiles: defineTable({
    userId: v.id("users"),
    name: v.string(),
    isEnabled: v.boolean(),
    order: v.number(),
    // Schedule for auto-switching. If set, profile activates on these days/times.
    // days: 0=Sun, 1=Mon, ..., 6=Sat
    // startTime/endTime: "HH:mm" in 24h format
    schedule: v.optional(
      v.object({
        days: v.array(v.number()),
        startTime: v.string(),
        endTime: v.string(),
      })
    ),
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),

  // ── Tasks ──────────────────────────────────────────────────────────
  // Top-level tasks and subtasks (via parentTaskId).
  // Supports recurrence, push-to-next-day, and reordering.
  tasks: defineTable({
    userId: v.id("users"),
    profileId: v.id("profiles"),
    parentTaskId: v.optional(v.id("tasks")),
    text: v.string(),
    notes: v.optional(v.string()),
    date: v.string(), // "YYYY-MM-DD"
    isCompleted: v.boolean(),
    completedAt: v.optional(v.number()),
    order: v.number(),
    isRecurring: v.boolean(),
    recurrence: v.optional(
      v.object({
        mode: v.union(v.literal("weekly"), v.literal("monthly")),
        daysOfWeek: v.optional(v.array(v.number())), // 0-6 for weekly
        daysOfMonth: v.optional(v.array(v.number())), // 1-31 for monthly
      })
    ),
    recurringSourceId: v.optional(v.id("tasks")),
    isPushed: v.boolean(),
    pushedFrom: v.optional(v.string()), // original date "YYYY-MM-DD"
    createdAt: v.number(),
  })
    .index("by_userId_and_profileId_and_date", ["userId", "profileId", "date"])
    .index("by_parentTaskId", ["parentTaskId"])
    .index("by_userId_and_date", ["userId", "date"])
    .index("by_recurringSourceId", ["recurringSourceId"]),

  // ── Daily Logs ─────────────────────────────────────────────────────
  // One per user/profile/day. Powers the heatmap and streak logic.
  dailyLogs: defineTable({
    userId: v.id("users"),
    profileId: v.id("profiles"),
    date: v.string(), // "YYYY-MM-DD"
    tasksCompleted: v.number(),
    totalTasks: v.number(),
    appOpened: v.boolean(),
    streakMaintained: v.boolean(), // true if completed >= 3
    createdAt: v.number(),
  })
    .index("by_userId_and_profileId_and_date", [
      "userId",
      "profileId",
      "date",
    ])
    .index("by_userId_and_date", ["userId", "date"]),

  // ── Streaks ────────────────────────────────────────────────────────
  // Per-profile streak tracking. One row per user per profile.
  streaks: defineTable({
    userId: v.id("users"),
    profileId: v.id("profiles"),
    currentStreak: v.number(),
    longestStreak: v.number(),
    lastActiveDate: v.optional(v.string()), // "YYYY-MM-DD"
  })
    .index("by_userId_and_profileId", ["userId", "profileId"])
    .index("by_userId", ["userId"]),
});
