import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

// Helper: get today's date string in YYYY-MM-DD format
function getTodayString(): string {
  const now = new Date();
  return now.toISOString().slice(0, 10);
}

// Helper: get authenticated user or throw
async function getAuthUser(ctx: any) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");

  const user = await ctx.db
    .query("users")
    .withIndex("by_tokenIdentifier", (q: any) =>
      q.eq("tokenIdentifier", identity.tokenIdentifier)
    )
    .unique();

  if (!user) throw new Error("User not found");
  return user;
}

/**
 * Get tasks for a specific profile and date.
 * Returns top-level tasks only (parentTaskId === undefined).
 */
export const getByDate = query({
  args: {
    profileId: v.id("profiles"),
    date: v.string(),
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

    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId).eq("date", args.date)
      )
      .collect();

    // Return only top-level tasks, sorted by order
    return tasks
      .filter((t) => !t.parentTaskId)
      .sort((a, b) => a.order - b.order);
  },
});

/**
 * Get subtasks for a parent task.
 */
export const getSubtasks = query({
  args: {
    parentTaskId: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const subtasks = await ctx.db
      .query("tasks")
      .withIndex("by_parentTaskId", (q) =>
        q.eq("parentTaskId", args.parentTaskId)
      )
      .collect();

    return subtasks.sort((a, b) => a.order - b.order);
  },
});

/**
 * Get tasks for a week (7 days starting from a given date).
 * Used by WeekView.
 */
export const getForWeek = query({
  args: {
    profileId: v.id("profiles"),
    weekStartDate: v.string(), // "YYYY-MM-DD" (Monday)
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return {};

    const user = await ctx.db
      .query("users")
      .withIndex("by_tokenIdentifier", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) return {};

    // Build 7 date strings
    const startDate = new Date(args.weekStartDate + "T00:00:00");
    const result: Record<string, any[]> = {};

    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);

      const tasks = await ctx.db
        .query("tasks")
        .withIndex("by_userId_and_profileId_and_date", (q) =>
          q.eq("userId", user._id).eq("profileId", args.profileId).eq("date", dateStr)
        )
        .collect();

      result[dateStr] = tasks
        .filter((t) => !t.parentTaskId)
        .sort((a, b) => a.order - b.order);
    }

    return result;
  },
});

/**
 * Get task history for a date range (read-only).
 */
export const getHistory = query({
  args: {
    profileId: v.id("profiles"),
    startDate: v.string(),
    endDate: v.string(),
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

    // Fetch all tasks in date range for this profile
    const tasks = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId)
      )
      .collect();

    return tasks
      .filter((t) => t.date >= args.startDate && t.date <= args.endDate && !t.parentTaskId)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.order - b.order;
      });
  },
});

/**
 * Create a new task. Enforces: date must be >= today.
 */
export const create = mutation({
  args: {
    profileId: v.id("profiles"),
    text: v.string(),
    date: v.string(),
    parentTaskId: v.optional(v.id("tasks")),
    notes: v.optional(v.string()),
    isRecurring: v.optional(v.boolean()),
    recurrence: v.optional(
      v.object({
        mode: v.union(v.literal("weekly"), v.literal("monthly")),
        daysOfWeek: v.optional(v.array(v.number())),
        daysOfMonth: v.optional(v.array(v.number())),
      })
    ),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);
    const today = getTodayString();

    // Enforce: cannot create tasks in the past
    if (args.date < today) {
      throw new Error("Cannot create tasks in the past");
    }

    // Verify profile ownership
    const profile = await ctx.db.get(args.profileId);
    if (!profile || profile.userId !== user._id) {
      throw new Error("Invalid profile");
    }

    // Determine order: after last existing task
    const existing = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId).eq("date", args.date)
      )
      .collect();

    const sameParent = existing.filter(
      (t) => (t.parentTaskId ?? null) === (args.parentTaskId ?? null)
    );
    const maxOrder = sameParent.reduce((max, t) => Math.max(max, t.order), -1);

    const taskId = await ctx.db.insert("tasks", {
      userId: user._id,
      profileId: args.profileId,
      parentTaskId: args.parentTaskId,
      text: args.text,
      notes: args.notes,
      date: args.date,
      isCompleted: false,
      order: maxOrder + 1,
      isRecurring: args.isRecurring ?? false,
      recurrence: args.recurrence,
      isPushed: false,
      createdAt: Date.now(),
    });

    return taskId;
  },
});

/**
 * Update a task. Enforces: cannot edit past tasks.
 */
export const update = mutation({
  args: {
    taskId: v.id("tasks"),
    text: v.optional(v.string()),
    notes: v.optional(v.union(v.string(), v.null())),
    date: v.optional(v.string()),
    isRecurring: v.optional(v.boolean()),
    recurrence: v.optional(
      v.union(
        v.object({
          mode: v.union(v.literal("weekly"), v.literal("monthly")),
          daysOfWeek: v.optional(v.array(v.number())),
          daysOfMonth: v.optional(v.array(v.number())),
        }),
        v.null()
      )
    ),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);
    const today = getTodayString();

    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    if (task.userId !== user._id) throw new Error("Unauthorized");

    // Cannot edit tasks in the past
    if (task.date < today) {
      throw new Error("Cannot edit past tasks");
    }

    // If moving to a new date, it must be >= today
    if (args.date !== undefined && args.date < today) {
      throw new Error("Cannot move tasks to the past");
    }

    const updates: Record<string, unknown> = {};
    if (args.text !== undefined) updates.text = args.text;
    if (args.notes !== undefined) updates.notes = args.notes === null ? undefined : args.notes;
    if (args.date !== undefined) updates.date = args.date;
    if (args.isRecurring !== undefined) updates.isRecurring = args.isRecurring;
    if (args.recurrence !== undefined) {
      updates.recurrence = args.recurrence === null ? undefined : args.recurrence;
    }

    await ctx.db.patch(args.taskId, updates);
  },
});

/**
 * Toggle task completion.
 */
export const toggleComplete = mutation({
  args: {
    taskId: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);

    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    if (task.userId !== user._id) throw new Error("Unauthorized");

    const isNowComplete = !task.isCompleted;

    await ctx.db.patch(args.taskId, {
      isCompleted: isNowComplete,
      completedAt: isNowComplete ? Date.now() : undefined,
    });

    // Trigger daily log update
    await ctx.runMutation(api.dailyLogs.updateLog, {
      profileId: task.profileId,
      date: task.date,
    });
  },
});

/**
 * Push a task to the next day.
 */
export const pushToNextDay = mutation({
  args: {
    taskId: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);
    const today = getTodayString();

    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    if (task.userId !== user._id) throw new Error("Unauthorized");

    // Calculate next day
    const currentDate = new Date(task.date + "T00:00:00");
    currentDate.setDate(currentDate.getDate() + 1);
    const nextDay = currentDate.toISOString().slice(0, 10);

    await ctx.db.patch(args.taskId, {
      date: nextDay,
      isPushed: true,
      pushedFrom: task.pushedFrom ?? task.date,
    });
  },
});

/**
 * Delete a task and its subtasks.
 */
export const remove = mutation({
  args: {
    taskId: v.id("tasks"),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);

    const task = await ctx.db.get(args.taskId);
    if (!task) throw new Error("Task not found");
    if (task.userId !== user._id) throw new Error("Unauthorized");

    // Delete subtasks first
    const subtasks = await ctx.db
      .query("tasks")
      .withIndex("by_parentTaskId", (q) => q.eq("parentTaskId", args.taskId))
      .collect();

    for (const sub of subtasks) {
      await ctx.db.delete(sub._id);
    }

    await ctx.db.delete(args.taskId);
  },
});

/**
 * Reorder tasks — receives array of task IDs in desired order.
 */
export const reorder = mutation({
  args: {
    taskIds: v.array(v.id("tasks")),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);

    for (let i = 0; i < args.taskIds.length; i++) {
      const task = await ctx.db.get(args.taskIds[i]);
      if (!task || task.userId !== user._id) continue;
      await ctx.db.patch(args.taskIds[i], { order: i });
    }
  },
});

/**
 * Create multiple tasks at once (for daily input modal).
 */
export const createBatch = mutation({
  args: {
    profileId: v.id("profiles"),
    tasks: v.array(v.string()),
    date: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getAuthUser(ctx);
    const today = getTodayString();

    if (args.date < today) {
      throw new Error("Cannot create tasks in the past");
    }

    const profile = await ctx.db.get(args.profileId);
    if (!profile || profile.userId !== user._id) {
      throw new Error("Invalid profile");
    }

    // Get existing max order
    const existing = await ctx.db
      .query("tasks")
      .withIndex("by_userId_and_profileId_and_date", (q) =>
        q.eq("userId", user._id).eq("profileId", args.profileId).eq("date", args.date)
      )
      .collect();

    const topLevel = existing.filter((t) => !t.parentTaskId);
    let order = topLevel.reduce((max, t) => Math.max(max, t.order), -1) + 1;

    const ids: Id<"tasks">[] = [];
    for (const text of args.tasks) {
      if (text.trim()) {
        const id = await ctx.db.insert("tasks", {
          userId: user._id,
          profileId: args.profileId,
          text: text.trim(),
          date: args.date,
          isCompleted: false,
          order: order++,
          isRecurring: false,
          isPushed: false,
          createdAt: Date.now(),
        });
        ids.push(id);
      }
    }

    return ids;
  },
});
