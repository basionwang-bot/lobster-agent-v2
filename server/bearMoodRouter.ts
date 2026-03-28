import { z } from "zod";
import { router, protectedProcedure } from "./_core/trpc";
import * as db from "./db";

export const bearMoodRouter = router({
  /** Get the current bear's mood/status (with decay applied) */
  getStatus: protectedProcedure.query(async ({ ctx }) => {
    const bear = await db.getBearByUserId(ctx.user.id);
    if (!bear) return null;

    // Apply time-based decay
    const mood = await db.decayBearStats(bear.id);
    return mood;
  }),

  /** Feed the bear */
  feed: protectedProcedure.mutation(async ({ ctx }) => {
    const bear = await db.getBearByUserId(ctx.user.id);
    if (!bear) throw new Error("你还没有领养小熊");
    const mood = await db.feedBear(bear.id);
    return mood;
  }),

  /** Play with the bear */
  play: protectedProcedure.mutation(async ({ ctx }) => {
    const bear = await db.getBearByUserId(ctx.user.id);
    if (!bear) throw new Error("你还没有领养小熊");
    const mood = await db.playWithBear(bear.id);
    return mood;
  }),

  /** Put the bear to sleep */
  sleep: protectedProcedure.mutation(async ({ ctx }) => {
    const bear = await db.getBearByUserId(ctx.user.id);
    if (!bear) throw new Error("你还没有领养小熊");
    const mood = await db.sleepBear(bear.id);
    return mood;
  }),

  /** Clean the bear */
  clean: protectedProcedure.mutation(async ({ ctx }) => {
    const bear = await db.getBearByUserId(ctx.user.id);
    if (!bear) throw new Error("你还没有领养小熊");
    const mood = await db.cleanBear(bear.id);
    return mood;
  }),
});
