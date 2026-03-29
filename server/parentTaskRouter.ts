import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";
import { nanoid } from "nanoid";

// ==================== PARENT TASK ROUTER ====================

export const parentTaskRouter = router({
  // ---- Parent-Child Binding ----

  /** Bind a child by their displayId (e.g. BEAR60055) */
  bindChild: protectedProcedure
    .input(z.object({
      childDisplayId: z.string().min(1),
      label: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Find the child user by displayId
      const child = await db.getUserByDisplayId(input.childDisplayId);
      if (!child) {
        throw new TRPCError({ code: "NOT_FOUND", message: "未找到该学生，请检查学生ID" });
      }
      if (child.id === ctx.user.id) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "不能绑定自己" });
      }
      // Check if already bound
      const existing = await db.getBindingByParentAndChild(ctx.user.id, child.id);
      if (existing && existing.status === "active") {
        throw new TRPCError({ code: "CONFLICT", message: "已经绑定了该学生" });
      }
      // Create binding (auto-active for now)
      const result = await db.createParentChildBinding({
        parentId: ctx.user.id,
        childId: child.id,
        status: "active",
        bindMethod: "invite_code",
        label: input.label || null,
      });
      return { success: true, childName: child.name || child.username, childId: child.id };
    }),

  /** Get all bound children for the current parent */
  myChildren: protectedProcedure.query(async ({ ctx }) => {
    const bindings = await db.getParentBindings(ctx.user.id);
    // Enrich with child info
    const children = await Promise.all(
      bindings.map(async (b) => {
        const child = await db.getUserById(b.childId);
        const bear = child ? await db.getBearByUserId(child.id) : null;
        return {
          bindingId: b.id,
          childId: b.childId,
          childName: child?.name || child?.username || "未知",
          childDisplayId: child?.displayId || "",
          bearName: bear?.bearName || null,
          bearType: bear?.bearType || null,
          bearTier: bear?.tier || null,
          bearLevel: bear?.level || null,
          label: b.label,
        };
      })
    );
    return children;
  }),

  /** Remove a child binding */
  unbindChild: protectedProcedure
    .input(z.object({ bindingId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      await db.updateBindingStatus(input.bindingId, "revoked");
      return { success: true };
    }),

  // ---- Task Management (Parent) ----

  /** Create a task manually */
  createTask: protectedProcedure
    .input(z.object({
      childId: z.number(),
      title: z.string().min(1).max(256),
      description: z.string().optional(),
      subject: z.string().optional(),
      difficulty: z.enum(["easy", "medium", "hard"]).optional(),
      taskType: z.enum(["homework", "reading", "review", "practice", "custom"]).optional(),
      deadline: z.string().optional(), // ISO date string
      expectedMinutes: z.number().optional(),
      xpReward: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify parent-child binding
      const binding = await db.getBindingByParentAndChild(ctx.user.id, input.childId);
      if (!binding || binding.status !== "active") {
        throw new TRPCError({ code: "FORBIDDEN", message: "您没有绑定该学生" });
      }
      const result = await db.createParentTask({
        parentId: ctx.user.id,
        childId: input.childId,
        title: input.title,
        description: input.description || null,
        subject: input.subject || null,
        difficulty: input.difficulty || "medium",
        taskType: input.taskType || "homework",
        deadline: input.deadline ? new Date(input.deadline) : null,
        expectedMinutes: input.expectedMinutes || 60,
        xpReward: input.xpReward || 50,
        status: "pending",
      });
      return { success: true, taskId: result?.id };
    }),

  /** Upload photo and parse tasks via AI */
  parsePhotoTasks: protectedProcedure
    .input(z.object({
      childId: z.number(),
      imageBase64: z.string(), // base64 encoded image
      imageType: z.string().default("image/jpeg"),
    }))
    .mutation(async ({ ctx, input }) => {
      // Verify binding
      const binding = await db.getBindingByParentAndChild(ctx.user.id, input.childId);
      if (!binding || binding.status !== "active") {
        throw new TRPCError({ code: "FORBIDDEN", message: "您没有绑定该学生" });
      }

      // Upload image to S3
      const imageBuffer = Buffer.from(input.imageBase64, "base64");
      const ext = input.imageType.includes("png") ? "png" : "jpg";
      const fileKey = `parent-tasks/${ctx.user.id}/${nanoid(8)}.${ext}`;
      const { url: imageUrl } = await storagePut(fileKey, imageBuffer, input.imageType);

      // Use LLM with vision to parse the photo
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: `你是一个作业识别助手。请仔细分析照片中的作业内容，提取出具体的任务列表。
对于每个任务，请提供：
- title: 简短的任务标题（10字以内）
- description: 详细的任务描述
- subject: 学科（数学、语文、英语、物理、化学、生物、历史、地理、政治、其他）
- difficulty: 难度（easy/medium/hard）
- taskType: 类型（homework/reading/review/practice/custom）
- expectedMinutes: 预计完成时间（分钟）

请以JSON格式返回，格式为：{ "tasks": [...], "ocrText": "识别到的原文" }`
          },
          {
            role: "user",
            content: [
              {
                type: "image_url" as const,
                image_url: { url: imageUrl, detail: "high" as const },
              },
              {
                type: "text" as const,
                text: "请识别这张照片中的作业/任务内容，并生成任务列表。",
              },
            ],
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "task_parse_result",
            strict: true,
            schema: {
              type: "object",
              properties: {
                tasks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      description: { type: "string" },
                      subject: { type: "string" },
                      difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
                      taskType: { type: "string", enum: ["homework", "reading", "review", "practice", "custom"] },
                      expectedMinutes: { type: "number" },
                    },
                    required: ["title", "description", "subject", "difficulty", "taskType", "expectedMinutes"],
                    additionalProperties: false,
                  },
                },
                ocrText: { type: "string" },
              },
              required: ["tasks", "ocrText"],
              additionalProperties: false,
            },
          },
        },
      });

      const content = typeof response.choices?.[0]?.message?.content === 'string' ? response.choices[0].message.content : '';
      let parsed: { tasks: any[]; ocrText: string } = { tasks: [], ocrText: "" };
      try {
        parsed = JSON.parse(content || "{}");
      } catch {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "AI解析失败，请重试" });
      }

      return {
        imageUrl,
        ocrText: parsed.ocrText,
        tasks: parsed.tasks,
      };
    }),

  /** Batch create tasks from parsed photo results */
  batchCreateTasks: protectedProcedure
    .input(z.object({
      childId: z.number(),
      imageUrl: z.string().optional(),
      ocrText: z.string().optional(),
      tasks: z.array(z.object({
        title: z.string(),
        description: z.string().optional(),
        subject: z.string().optional(),
        difficulty: z.enum(["easy", "medium", "hard"]).optional(),
        taskType: z.enum(["homework", "reading", "review", "practice", "custom"]).optional(),
        expectedMinutes: z.number().optional(),
        deadline: z.string().optional(),
        xpReward: z.number().optional(),
      })),
    }))
    .mutation(async ({ ctx, input }) => {
      const binding = await db.getBindingByParentAndChild(ctx.user.id, input.childId);
      if (!binding || binding.status !== "active") {
        throw new TRPCError({ code: "FORBIDDEN", message: "您没有绑定该学生" });
      }

      const createdIds: number[] = [];
      for (const task of input.tasks) {
        const result = await db.createParentTask({
          parentId: ctx.user.id,
          childId: input.childId,
          title: task.title,
          description: task.description || null,
          subject: task.subject || null,
          difficulty: task.difficulty || "medium",
          taskType: task.taskType || "homework",
          deadline: task.deadline ? new Date(task.deadline) : null,
          expectedMinutes: task.expectedMinutes || 60,
          xpReward: task.xpReward || 50,
          status: "pending",
          imageUrls: input.imageUrl ? [input.imageUrl] : null,
          ocrText: input.ocrText || null,
        });
        if (result) createdIds.push(result.id);
      }

      return { success: true, createdCount: createdIds.length, taskIds: createdIds };
    }),

  /** Get tasks created by this parent */
  myTasks: protectedProcedure
    .input(z.object({ childId: z.number().optional() }).optional())
    .query(async ({ ctx, input }) => {
      return db.getParentTasksByParent(ctx.user.id, input?.childId);
    }),

  /** Update a task */
  updateTask: protectedProcedure
    .input(z.object({
      taskId: z.number(),
      title: z.string().optional(),
      description: z.string().optional(),
      subject: z.string().optional(),
      difficulty: z.enum(["easy", "medium", "hard"]).optional(),
      taskType: z.enum(["homework", "reading", "review", "practice", "custom"]).optional(),
      deadline: z.string().nullable().optional(),
      expectedMinutes: z.number().optional(),
      xpReward: z.number().optional(),
      status: z.enum(["pending", "in_progress", "completed", "overdue", "cancelled"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const task = await db.getParentTaskById(input.taskId);
      if (!task || task.parentId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "任务不存在" });
      }
      const { taskId, ...updateData } = input;
      const cleanData: any = {};
      for (const [k, v] of Object.entries(updateData)) {
        if (v !== undefined) {
          if (k === "deadline" && v) cleanData[k] = new Date(v as string);
          else cleanData[k] = v;
        }
      }
      await db.updateParentTask(taskId, cleanData);
      return { success: true };
    }),

  /** Delete (cancel) a task */
  deleteTask: protectedProcedure
    .input(z.object({ taskId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const task = await db.getParentTaskById(input.taskId);
      if (!task || task.parentId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "任务不存在" });
      }
      await db.deleteParentTask(input.taskId);
      return { success: true };
    }),

  // ---- Student-facing endpoints ----

  /** Get tasks assigned to the current student */
  myAssignedTasks: protectedProcedure.query(async ({ ctx }) => {
    return db.getParentTasksByChild(ctx.user.id);
  }),

  /** Student starts a task */
  startTask: protectedProcedure
    .input(z.object({ taskId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const task = await db.getParentTaskById(input.taskId);
      if (!task || task.childId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "任务不存在" });
      }
      if (task.status !== "pending") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "任务状态不正确" });
      }
      await db.updateParentTask(input.taskId, {
        status: "in_progress",
        startedAt: new Date(),
      });
      return { success: true };
    }),

  /** Student completes a task */
  completeTask: protectedProcedure
    .input(z.object({
      taskId: z.number(),
      completionNotes: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const task = await db.getParentTaskById(input.taskId);
      if (!task || task.childId !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "任务不存在" });
      }
      if (task.status !== "in_progress" && task.status !== "pending") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "任务状态不正确" });
      }

      // Calculate actual time
      const startedAt = task.startedAt || task.createdAt;
      const actualMinutes = Math.round((Date.now() - new Date(startedAt).getTime()) / 60000);

      // Award XP to the bear
      const bear = await db.getBearByUserId(ctx.user.id);
      if (bear) {
        await db.updateBear(bear.id, { experience: bear.experience + task.xpReward });
      }

      await db.updateParentTask(input.taskId, {
        status: "completed",
        completedAt: new Date(),
        actualMinutes,
        completionNotes: input.completionNotes || null,
      });

      return { success: true, xpAwarded: task.xpReward, actualMinutes };
    }),

  /** Get active task count for a child (used by parent dashboard) */
  activeTaskCount: protectedProcedure
    .input(z.object({ childId: z.number() }))
    .query(async ({ ctx, input }) => {
      return db.getActiveTaskCountForChild(input.childId);
    }),
});
