import { v } from "convex/values";
import { mutation } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

/**
 * Generate recurring task instances for a given date.
 * Checks all recurring tasks for the user/profile and creates
 * instances if they don't already exist for the target date.
 * Called on daily app open.
 */
export const generateForDate = mutation({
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

    // Get target date info
    const targetDate = new Date(args.date + "T00:00:00");
    const dayOfWeek = targetDate.getDay(); // 0=Sun, 6=Sat
    const dayOfMonth = targetDate.getDate(); // 1-31

    // Find all recurring tasks for this profile
    // We look at all tasks that are recurring source templates
    const allTasks = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId)
      )
      .collect();

    const recurringTemplates = allTasks.filter(
      (t) => t.isRecurring && t.recurrence && !t.recurringSourceId
    );

    for (const template of recurringTemplates) {
      const rec = template.recurrence!;
      let shouldCreate = false;

      if (rec.mode === "weekly" && rec.daysOfWeek) {
        shouldCreate = rec.daysOfWeek.includes(dayOfWeek);
      } else if (rec.mode === "monthly" && rec.daysOfMonth) {
        shouldCreate = rec.daysOfMonth.includes(dayOfMonth);
      }

      if (!shouldCreate) continue;

      // Check if instance already exists for this date
      const existingInstances = await ctx.db
        .query("tasks")
        .withIndex("by_recurringSourceId", (q) =>
          q.eq("recurringSourceId", template._id)
        )
        .collect();

      const alreadyExists = existingInstances.some(
        (t) => t.date === args.date
      );

      if (alreadyExists) continue;

      // Determine order
      const dayTasks = await ctx.db
        .query("tasks")
        .withIndex("by_userId_and_profileId_and_date", (q) =>
          q
            .eq("userId", user._id)
            .eq("profileId", args.profileId)
            .eq("date", args.date)
        )
        .collect();

      const topLevel = dayTasks.filter((t) => !t.parentTaskId);
      const maxOrder = topLevel.reduce((max, t) => Math.max(max, t.order), -1);

      // Create the instance
      await ctx.db.insert("tasks", {
        userId: user._id,
        profileId: args.profileId,
        text: template.text,
        notes: template.notes,
        date: args.date,
        isCompleted: false,
        order: maxOrder + 1,
        isRecurring: false, // instances are not themselves recurring
        recurringSourceId: template._id,
        isPushed: false,
        createdAt: Date.now(),
      });
    }
  },
});
