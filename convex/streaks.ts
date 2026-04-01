import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

/**
 * Recalculate streak for a user's profile.
 * Walks backward through daily logs where appOpened=true,
 * counting consecutive days with streakMaintained=true.
 */
export const recalculate = mutation({
  args: {
    profileId: v.id("profiles"),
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

    // Get all daily logs for this profile, ordered by date desc
    const logs = await ctx.db
      .query("dailyLogs")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId)
      )
      .collect();

    // Sort by date descending
    const sortedLogs = logs
      .filter((l) => l.appOpened)
      .sort((a, b) => b.date.localeCompare(a.date));

    // Count current streak: consecutive days where streakMaintained=true
    // Starting from the most recent active day
    let currentStreak = 0;
    for (const log of sortedLogs) {
      if (log.streakMaintained) {
        currentStreak++;
      } else {
        break; // Streak broken
      }
    }

    // Calculate longest streak
    let longestStreak = 0;
    let tempStreak = 0;
    // Process in chronological order for longest
    const chronological = [...sortedLogs].reverse();
    for (const log of chronological) {
      if (log.streakMaintained) {
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        tempStreak = 0;
      }
    }

    const lastActiveDate = sortedLogs.length > 0 ? sortedLogs[0].date : undefined;

    // Find or create streak record
    const existing = await ctx.db
      .query("streaks")
      .withIndex("by_userId_and_profileId", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId)
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        currentStreak,
        longestStreak: Math.max(longestStreak, existing.longestStreak),
        lastActiveDate,
      });
    } else {
      await ctx.db.insert("streaks", {
        userId: user._id,
        profileId: args.profileId,
        currentStreak,
        longestStreak,
        lastActiveDate,
      });
    }
  },
});

/**
 * Get streak for a specific profile.
 */
export const getByProfile = query({
  args: {
    profileId: v.id("profiles"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) return null;

    return await ctx.db
      .query("streaks")
      .withIndex("by_userId_and_profileId", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId)
      )
      .unique();
  },
});

/**
 * Get all streaks for the current user (for global view).
 */
export const getAllForUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) return [];

    return await ctx.db
      .query("streaks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});
