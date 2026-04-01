import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";

/**
 * Get the current authenticated user from the DB.
 * Returns null if not found.
 */
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();

    return user;
  },
});

/**
 * Get or create a user based on Clerk identity.
 * Called on first authenticated app load.
 * Returns the user document.
 */
export const getOrCreateUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Check if user already exists
    const existing = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();

    if (existing) return existing;

    // Create new user
    const userId = await ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      email: identity.email ?? "",
      name: identity.name ?? identity.email ?? "User",
      createdAt: Date.now(),
    });

    // Create default profiles
    const now = Date.now();
    await ctx.db.insert("profiles", {
      userId,
      name: "Work",
      isEnabled: true,
      order: 0,
      schedule: {
        days: [1, 2, 3, 4, 5], // Mon-Fri
        startTime: "00:00",
        endTime: "17:00",
      },
      createdAt: now,
    });
    await ctx.db.insert("profiles", {
      userId,
      name: "Personal",
      isEnabled: true,
      order: 1,
      schedule: {
        days: [0, 1, 2, 3, 4, 5, 6], // All days
        startTime: "17:00",
        endTime: "23:59",
      },
      createdAt: now,
    });

    return await ctx.db.get(userId);
  },
});
