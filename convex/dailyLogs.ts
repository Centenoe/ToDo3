import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { api } from "./_generated/api";

/**
 * Log that the app was opened for a given profile/date.
 * Creates or updates the daily log entry.
 */
export const logAppOpened = mutation({
  args: {
    profileId: v.id("profiles"),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) throw new Error("User not found");

    // Check if log already exists
    const existing = await ctx.db
      .query("dailyLogs")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q
          .eq("userId", user._id)
          .eq("profileId", args.profileId)
          .eq("date", args.date)
      )
      .unique();

    if (existing) {
      // Already logged
      return existing._id;
    }

    // Count current tasks for this profile/date
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q
          .eq("userId", user._id)
          .eq("profileId", args.profileId)
          .eq("date", args.date)
      )
      .collect();

    const topLevel = tasks.filter((t) => !t.parentTaskId);
    const completed = topLevel.filter((t) => t.isCompleted).length;

    const logId = await ctx.db.insert("dailyLogs", {
      userId: user._id,
      profileId: args.profileId,
      date: args.date,
      tasksCompleted: completed,
      totalTasks: topLevel.length,
      appOpened: true,
      streakMaintained: completed >= 3,
      createdAt: Date.now(),
    });

    return logId;
  },
});

/**
 * Recalculate daily log from actual task data.
 * Called after task completion changes.
 */
export const updateLog = mutation({
  args: {
    profileId: v.id("profiles"),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) return;

    // Count tasks
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q
          .eq("userId", user._id)
          .eq("profileId", args.profileId)
          .eq("date", args.date)
      )
      .collect();

    const topLevel = tasks.filter((t) => !t.parentTaskId);
    const completed = topLevel.filter((t) => t.isCompleted).length;
    const maintained = completed >= 3;

    // Find or create log
    const existing = await ctx.db
      .query("dailyLogs")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q
          .eq("userId", user._id)
          .eq("profileId", args.profileId)
          .eq("date", args.date)
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        tasksCompleted: completed,
        totalTasks: topLevel.length,
        streakMaintained: maintained,
      });
    } else {
      await ctx.db.insert("dailyLogs", {
        userId: user._id,
        profileId: args.profileId,
        date: args.date,
        tasksCompleted: completed,
        totalTasks: topLevel.length,
        appOpened: true,
        streakMaintained: maintained,
        createdAt: Date.now(),
      });
    }

    // Recalculate streak
    await ctx.runMutation(api.streaks.recalculate, {
      profileId: args.profileId,
    });
  },
});

/**
 * Get daily logs for a date range (for heatmap).
 * Optionally filter by profile.
 */
export const getLogs = query({
  args: {
    startDate: v.string(),
    endDate: v.string(),
    profileId: v.optional(v.id("profiles")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) return [];

    let logs;
    if (args.profileId) {
      logs = await ctx.db
        .query("dailyLogs")
        .withIndex("by_userId_and_profileId_and_date", (q) =>
          q.eq("userId", user._id).eq("profileId", args.profileId!)
        )
        .collect();
    } else {
      logs = await ctx.db
        .query("dailyLogs")
        .withIndex("by_userId_and_date", (q) => q.eq("userId", user._id))
        .collect();
    }

    return logs.filter(
      (l) => l.date >= args.startDate && l.date <= args.endDate
    );
  },
});

/**
 * Check if the user has already opened the app today for a given profile.
 */
export const hasOpenedToday = query({
  args: {
    profileId: v.id("profiles"),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) return false;

    const log = await ctx.db
      .query("dailyLogs")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q
          .eq("userId", user._id)
          .eq("profileId", args.profileId)
          .eq("date", args.date)
      )
      .unique();

    return log !== null;
  },
});
