/**
 * API Usage Monitoring Router — admin-only endpoints for viewing usage stats
 */
import { z } from "zod";
import { adminProcedure, protectedProcedure } from "./_core/trpc";
import { router } from "./_core/trpc";
import * as db from "./db";
import {
  getUsageStats,
  getUsageByProvider,
  getUsageByDay,
  getUsageByCaller,
  getRecentLogs,
  getLogCount,
} from "./usageTracker";

export const usageRouter = router({
  /** Get overall usage statistics */
  stats: adminProcedure
    .input(
      z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      const startDate = input?.startDate ? new Date(input.startDate) : undefined;
      const endDate = input?.endDate ? new Date(input.endDate) : undefined;
      return getUsageStats(startDate, endDate);
    }),

  /** Get usage grouped by provider */
  byProvider: adminProcedure
    .input(
      z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      const startDate = input?.startDate ? new Date(input.startDate) : undefined;
      const endDate = input?.endDate ? new Date(input.endDate) : undefined;
      return getUsageByProvider(startDate, endDate);
    }),

  /** Get daily usage for trend chart */
  byDay: adminProcedure
    .input(
      z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      const startDate = input?.startDate ? new Date(input.startDate) : undefined;
      const endDate = input?.endDate ? new Date(input.endDate) : undefined;
      return getUsageByDay(startDate, endDate);
    }),

  /** Get usage grouped by caller */
  byCaller: adminProcedure
    .input(
      z.object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      const startDate = input?.startDate ? new Date(input.startDate) : undefined;
      const endDate = input?.endDate ? new Date(input.endDate) : undefined;
      return getUsageByCaller(startDate, endDate);
    }),

  /** Get current user's daily quota status (user-facing) */
  myQuota: protectedProcedure.query(async ({ ctx }) => {
    const role = ctx.user.role;
    const quota = await db.getRoleQuota(role);
    const usage = await db.getUserDailyUsageSummary(ctx.user.id);

    const features = ["classroom", "exam", "chat", "course"] as const;
    const result: Record<string, { used: number; limit: number; remaining: number }> = {};

    for (const feat of features) {
      let limit = 0;
      if (quota) {
        switch (feat) {
          case "classroom": limit = quota.dailyClassroomLimit; break;
          case "exam": limit = quota.dailyExamLimit; break;
          case "chat": limit = quota.dailyChatLimit; break;
          case "course": limit = quota.dailyCourseLimit; break;
        }
      }
      const used = usage[feat] || 0;
      result[feat] = {
        used,
        limit,
        remaining: limit === -1 ? -1 : Math.max(0, limit - used),
      };
    }

    return { role, quotas: result };
  }),

  /** Get recent logs (paginated) */
  recentLogs: adminProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(200).default(50),
        offset: z.number().min(0).default(0),
      }).optional()
    )
    .query(async ({ input }) => {
      const limit = input?.limit || 50;
      const offset = input?.offset || 0;
      const [logs, total] = await Promise.all([
        getRecentLogs(limit, offset),
        getLogCount(),
      ]);
      return { logs, total };
    }),
});
