import { z } from "zod";
import { router, protectedProcedure, publicProcedure } from "./_core/trpc";
import * as db from "./db";

export const blogRouter = router({
  /** Get published blog posts feed */
  feed: publicProcedure
    .input(z.object({
      limit: z.number().min(1).max(50).default(20),
      offset: z.number().min(0).default(0),
      category: z.enum(["all", "note", "daily", "bear_story", "study_tips"]).default("all"),
    }).optional())
    .query(async ({ input }) => {
      const { limit = 20, offset = 0, category = "all" } = input || {};
      const posts = await db.getPublishedBlogPosts(limit, offset, category);
      // Enrich with author info
      const enriched = [];
      for (const post of posts) {
        const author = await db.getUserById(post.userId);
        const bear = author ? await db.getBearByUserId(author.id) : null;
        enriched.push({
          ...post,
          author: author ? { id: author.id, name: author.name, displayId: (author as any).displayId } : null,
          bearType: bear?.bearType || null,
          bearName: bear?.bearName || null,
        });
      }
      return enriched;
    }),

  /** Get current user's blog posts (including drafts) */
  myPosts: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(50).default(50),
      offset: z.number().min(0).default(0),
    }).optional())
    .query(async ({ ctx, input }) => {
      const { limit = 50, offset = 0 } = input || {};
      return db.getUserBlogPosts(ctx.user.id, limit, offset);
    }),

  /** Get a single blog post by ID */
  getById: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input, ctx }) => {
      const post = await db.getBlogPostById(input.id);
      if (!post) return null;
      // Increment view count
      await db.incrementBlogViewCount(input.id);
      const author = await db.getUserById(post.userId);
      const bear = author ? await db.getBearByUserId(author.id) : null;
      // Check if current user liked it
      let isLiked = false;
      if (ctx.user) {
        isLiked = await db.hasUserLikedPost(input.id, ctx.user.id);
      }
      return {
        ...post,
        isLiked,
        author: author ? { id: author.id, name: author.name, displayId: (author as any).displayId } : null,
        bearType: bear?.bearType || null,
        bearName: bear?.bearName || null,
      };
    }),

  /** Create a new blog post */
  create: protectedProcedure
    .input(z.object({
      title: z.string().min(1).max(256),
      content: z.string().min(1),
      summary: z.string().max(512).optional(),
      coverUrl: z.string().max(1024).optional(),
      category: z.enum(["note", "daily", "bear_story", "study_tips"]).default("note"),
      tags: z.string().max(512).optional(),
      status: z.enum(["draft", "published"]).default("draft"),
    }))
    .mutation(async ({ ctx, input }) => {
      const postId = await db.createBlogPost({
        userId: ctx.user.id,
        ...input,
      });
      return { id: postId };
    }),

  /** Update a blog post */
  update: protectedProcedure
    .input(z.object({
      id: z.number(),
      title: z.string().min(1).max(256).optional(),
      content: z.string().min(1).optional(),
      summary: z.string().max(512).optional(),
      coverUrl: z.string().max(1024).optional(),
      category: z.enum(["note", "daily", "bear_story", "study_tips"]).optional(),
      tags: z.string().max(512).optional(),
      status: z.enum(["draft", "published"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const success = await db.updateBlogPost(id, ctx.user.id, data);
      if (!success) throw new Error("Post not found or unauthorized");
      return { success: true };
    }),

  /** Delete a blog post */
  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const success = await db.deleteBlogPost(input.id, ctx.user.id);
      if (!success) throw new Error("Post not found or unauthorized");
      return { success: true };
    }),

  /** Toggle like on a blog post */
  toggleLike: protectedProcedure
    .input(z.object({ postId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const isLiked = await db.toggleBlogLike(input.postId, ctx.user.id);
      return { isLiked };
    }),
});
