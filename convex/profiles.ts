import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

/**
 * List all profiles for the current user.
 */
export const list = query({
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

    const profiles = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    return profiles.sort((a, b) => a.order - b.order);
  },
});

/**
 * Update a profile (rename, toggle enabled, set schedule).
 */
export const update = mutation({
  args: {
    profileId: v.id("profiles"),
    name: v.optional(v.string()),
    isEnabled: v.optional(v.boolean()),
    order: v.optional(v.number()),
    schedule: v.optional(
      v.union(
        v.object({
          days: v.array(v.number()),
          startTime: v.string(),
          endTime: v.string(),
        }),
        v.null()
      )
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const profile = await ctx.db.get(args.profileId);
    if (!profile) throw new Error("Profile not found");

    // Verify ownership
    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user || profile.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    const updates: Record<string, unknown> = {};
    if (args.name !== undefined) updates.name = args.name;
    if (args.isEnabled !== undefined) updates.isEnabled = args.isEnabled;
    if (args.order !== undefined) updates.order = args.order;
    if (args.schedule !== undefined) {
      updates.schedule = args.schedule === null ? undefined : args.schedule;
    }

    await ctx.db.patch(args.profileId, updates);
  },
});

/**
 * Create a new profile.
 */
export const create = mutation({
  args: {
    name: v.string(),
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

    // Get max order
    const profiles = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const maxOrder = profiles.reduce((max, p) => Math.max(max, p.order), -1);

    const profileId = await ctx.db.insert("profiles", {
      userId: user._id,
      name: args.name,
      isEnabled: true,
      order: maxOrder + 1,
      createdAt: Date.now(),
    });

    return profileId;
  },
});

/**
 * Delete a profile. Cannot delete the last one.
 */
export const remove = mutation({
  args: {
    profileId: v.id("profiles"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const profile = await ctx.db.get(args.profileId);
    if (!profile) throw new Error("Profile not found");

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user || profile.userId !== user._id) {
      throw new Error("Unauthorized");
    }

    // Count remaining profiles
    const allProfiles = await ctx.db
      .query("profiles")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    if (allProfiles.length <= 1) {
      throw new Error("Cannot delete the last profile");
    }

    await ctx.db.delete(args.profileId);
  },
});
