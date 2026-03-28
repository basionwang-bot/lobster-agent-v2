import { z } from "zod";
import { router, protectedProcedure } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { calculateTier, calculateLevel } from "./chat";

export const dailyTasksRouter = router({
  /** Get daily tasks status overview */
  status: protectedProcedure.query(async ({ ctx }) => {
    return db.getDailyTasksStatus(ctx.user.id);
  }),

  /** Perform daily check-in */
  checkin: protectedProcedure.mutation(async ({ ctx }) => {
    const bear = await db.getBearByUserId(ctx.user.id);
    if (!bear) {
      throw new TRPCError({ code: "NOT_FOUND", message: "请先领养一只小熊" });
    }

    const result = await db.performCheckin(ctx.user.id);
    if (result.alreadyCheckedIn) {
      throw new TRPCError({ code: "CONFLICT", message: "今天已经签到过了" });
    }

    // Award XP to bear
    const newExp = bear.experience + result.expAwarded;
    const newTier = calculateTier(newExp);
    const newLevel = calculateLevel(newExp);
    await db.updateBear(bear.id, {
      experience: newExp,
      tier: newTier,
      level: newLevel,
    });

    return {
      expAwarded: result.expAwarded,
      streakCount: result.streakCount,
      newExperience: newExp,
      newTier,
      newLevel,
      tierChanged: newTier !== bear.tier,
    };
  }),

  /** Get check-in history */
  checkinHistory: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(90).default(30) }).optional())
    .query(async ({ ctx, input }) => {
      return db.getCheckinHistory(ctx.user.id, input?.limit ?? 30);
    }),

  /** Perform a care action (feed/play/sleep/clean) with XP reward */
  careAction: protectedProcedure
    .input(z.object({
      actionType: z.enum(["feed", "play", "sleep", "clean"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const bear = await db.getBearByUserId(ctx.user.id);
      if (!bear) {
        throw new TRPCError({ code: "NOT_FOUND", message: "请先领养一只小熊" });
      }

      // Record the care action and check limits
      const careResult = await db.recordCareAction(ctx.user.id, bear.id, input.actionType);

      if (careResult.expAwarded === 0) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `今天${input.actionType === "feed" ? "喂食" : input.actionType === "play" ? "玩耍" : input.actionType === "sleep" ? "休息" : "清洁"}次数已达上限（每日${db.CARE_ACTION_DAILY_LIMIT}次）`,
        });
      }

      // Also perform the actual care action on bear mood
      let moodResult;
      switch (input.actionType) {
        case "feed":
          moodResult = await db.feedBear(bear.id);
          break;
        case "play":
          moodResult = await db.playWithBear(bear.id);
          break;
        case "sleep":
          moodResult = await db.sleepBear(bear.id);
          break;
        case "clean":
          moodResult = await db.cleanBear(bear.id);
          break;
      }

      // Award XP to bear
      const newExp = bear.experience + careResult.expAwarded;
      const newTier = calculateTier(newExp);
      const newLevel = calculateLevel(newExp);
      await db.updateBear(bear.id, {
        experience: newExp,
        tier: newTier,
        level: newLevel,
      });

      return {
        expAwarded: careResult.expAwarded,
        remainingToday: careResult.remainingToday,
        newExperience: newExp,
        newTier,
        newLevel,
        tierChanged: newTier !== bear.tier,
        mood: moodResult,
      };
    }),
});
