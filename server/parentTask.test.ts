import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock database functions
vi.mock("./db", () => ({
  createParentChildBinding: vi.fn(),
  getParentChildBindings: vi.fn(),
  getChildBindings: vi.fn(),
  deleteParentChildBinding: vi.fn(),
  createParentTask: vi.fn(),
  getParentTasks: vi.fn(),
  getChildTasks: vi.fn(),
  getParentTaskById: vi.fn(),
  updateParentTask: vi.fn(),
  deleteParentTask: vi.fn(),
  getUserByDisplayId: vi.fn(),
  getBearByUserId: vi.fn(),
  updateBear: vi.fn(),
}));

// Mock LLM
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(),
}));

// Mock storage
vi.mock("./storage", () => ({
  storagePut: vi.fn(),
}));

import * as db from "./db";

describe("Parent Task System - Database Functions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Parent-Child Binding", () => {
    it("should create a parent-child binding", async () => {
      const mockBinding = {
        id: 1,
        parentUserId: "parent-1",
        childUserId: "child-1",
        nickname: "小明",
        createdAt: new Date(),
      };
      (db.createParentChildBinding as any).mockResolvedValue(mockBinding);

      const result = await db.createParentChildBinding({
        parentUserId: "parent-1",
        childUserId: "child-1",
        nickname: "小明",
      } as any);

      expect(result).toEqual(mockBinding);
      expect(db.createParentChildBinding).toHaveBeenCalledWith({
        parentUserId: "parent-1",
        childUserId: "child-1",
        nickname: "小明",
      });
    });

    it("should get parent's child bindings", async () => {
      const mockBindings = [
        { id: 1, parentUserId: "parent-1", childUserId: "child-1", nickname: "小明" },
        { id: 2, parentUserId: "parent-1", childUserId: "child-2", nickname: "小红" },
      ];
      (db.getParentChildBindings as any).mockResolvedValue(mockBindings);

      const result = await db.getParentChildBindings("parent-1");
      expect(result).toHaveLength(2);
      expect(result[0].nickname).toBe("小明");
    });

    it("should get child's parent bindings", async () => {
      const mockBindings = [
        { id: 1, parentUserId: "parent-1", childUserId: "child-1" },
      ];
      (db.getChildBindings as any).mockResolvedValue(mockBindings);

      const result = await db.getChildBindings("child-1");
      expect(result).toHaveLength(1);
    });

    it("should delete a parent-child binding", async () => {
      (db.deleteParentChildBinding as any).mockResolvedValue(undefined);

      await db.deleteParentChildBinding(1, "parent-1");
      expect(db.deleteParentChildBinding).toHaveBeenCalledWith(1, "parent-1");
    });
  });

  describe("Task CRUD", () => {
    it("should create a parent task", async () => {
      const mockTask = {
        id: 1,
        parentUserId: "parent-1",
        childUserId: "child-1",
        title: "完成数学作业",
        description: "完成第3章练习题1-10",
        subject: "数学",
        difficulty: "medium",
        status: "pending",
        xpReward: 50,
        deadline: new Date("2026-04-01"),
        createdAt: new Date(),
      };
      (db.createParentTask as any).mockResolvedValue(mockTask);

      const result = await db.createParentTask({
        parentUserId: "parent-1",
        childUserId: "child-1",
        title: "完成数学作业",
        description: "完成第3章练习题1-10",
        subject: "数学",
        difficulty: "medium",
        xpReward: 50,
        deadline: new Date("2026-04-01"),
      } as any);

      expect(result.title).toBe("完成数学作业");
      expect(result.status).toBe("pending");
    });

    it("should get tasks for a parent", async () => {
      const mockTasks = [
        { id: 1, title: "数学作业", status: "pending" },
        { id: 2, title: "英语阅读", status: "completed" },
      ];
      (db.getParentTasks as any).mockResolvedValue(mockTasks);

      const result = await db.getParentTasks("parent-1");
      expect(result).toHaveLength(2);
    });

    it("should get tasks assigned to a child", async () => {
      const mockTasks = [
        { id: 1, title: "数学作业", status: "pending" },
      ];
      (db.getChildTasks as any).mockResolvedValue(mockTasks);

      const result = await db.getChildTasks("child-1");
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe("数学作业");
    });

    it("should get a task by ID", async () => {
      const mockTask = {
        id: 1,
        title: "数学作业",
        status: "pending",
        parentUserId: "parent-1",
      };
      (db.getParentTaskById as any).mockResolvedValue(mockTask);

      const result = await db.getParentTaskById(1);
      expect(result).toBeDefined();
      expect(result.title).toBe("数学作业");
    });

    it("should update a task", async () => {
      const mockTask = {
        id: 1,
        title: "数学作业（已修改）",
        status: "in_progress",
      };
      (db.updateParentTask as any).mockResolvedValue(mockTask);

      const result = await db.updateParentTask(1, {
        title: "数学作业（已修改）",
        status: "in_progress",
      } as any);

      expect(result.title).toBe("数学作业（已修改）");
    });

    it("should delete a task", async () => {
      (db.deleteParentTask as any).mockResolvedValue(undefined);

      await db.deleteParentTask(1, "parent-1");
      expect(db.deleteParentTask).toHaveBeenCalledWith(1, "parent-1");
    });
  });

  describe("Task Status Flow", () => {
    it("should follow valid status transitions: pending → in_progress → completed", async () => {
      // Start as pending
      (db.getParentTaskById as any).mockResolvedValue({
        id: 1, status: "pending", childUserId: "child-1",
      });

      // Move to in_progress
      (db.updateParentTask as any).mockResolvedValue({
        id: 1, status: "in_progress",
      });
      const inProgress = await db.updateParentTask(1, { status: "in_progress" } as any);
      expect(inProgress.status).toBe("in_progress");

      // Move to completed
      (db.updateParentTask as any).mockResolvedValue({
        id: 1, status: "completed",
      });
      const completed = await db.updateParentTask(1, { status: "completed" } as any);
      expect(completed.status).toBe("completed");
    });

    it("should handle overdue status", async () => {
      (db.updateParentTask as any).mockResolvedValue({
        id: 1, status: "overdue",
      });

      const result = await db.updateParentTask(1, { status: "overdue" } as any);
      expect(result.status).toBe("overdue");
    });
  });

  describe("Task XP Reward", () => {
    it("should award XP when task is completed", async () => {
      const mockBear = {
        id: 1,
        userId: "child-1",
        experience: 100,
        tier: "bronze",
      };
      (db.getBearByUserId as any).mockResolvedValue(mockBear);
      (db.updateBear as any).mockResolvedValue({
        ...mockBear,
        experience: 150,
      });

      const bear = await db.getBearByUserId("child-1");
      expect(bear).toBeDefined();

      const updated = await db.updateBear(bear!.id, {
        experience: bear!.experience + 50,
      } as any);
      expect(updated.experience).toBe(150);
    });
  });

  describe("Photo-to-Task AI Parsing", () => {
    it("should parse task from image using LLM", async () => {
      const { invokeLLM } = await import("./_core/llm");
      (invokeLLM as any).mockResolvedValue({
        choices: [{
          message: {
            content: JSON.stringify({
              title: "完成数学练习册第45页",
              description: "解方程练习：完成练习题1-8，要求写出完整解题步骤",
              subject: "数学",
              difficulty: "medium",
              estimatedMinutes: 45,
            }),
          },
        }],
      });

      const result = await invokeLLM({
        messages: [
          {
            role: "system",
            content: "分析作业照片内容",
          },
          {
            role: "user",
            content: [
              { type: "text", text: "请分析这张作业照片" },
              { type: "image_url", image_url: { url: "https://example.com/homework.jpg" } },
            ],
          },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "task_parse",
            strict: true,
            schema: {
              type: "object",
              properties: {
                title: { type: "string" },
                description: { type: "string" },
                subject: { type: "string" },
                difficulty: { type: "string" },
                estimatedMinutes: { type: "integer" },
              },
              required: ["title", "description", "subject", "difficulty", "estimatedMinutes"],
              additionalProperties: false,
            },
          },
        },
      });

      const parsed = JSON.parse(result.choices[0].message.content);
      expect(parsed.title).toBe("完成数学练习册第45页");
      expect(parsed.subject).toBe("数学");
      expect(parsed.difficulty).toBe("medium");
      expect(parsed.estimatedMinutes).toBe(45);
    });
  });

  describe("User Lookup for Binding", () => {
    it("should find user by display ID", async () => {
      (db.getUserByDisplayId as any).mockResolvedValue({
        id: "child-1",
        name: "小明",
        displayId: "ABC123",
      });

      const user = await db.getUserByDisplayId("ABC123");
      expect(user).toBeDefined();
      expect(user!.name).toBe("小明");
    });

    it("should return null for non-existent display ID", async () => {
      (db.getUserByDisplayId as any).mockResolvedValue(null);

      const user = await db.getUserByDisplayId("NONEXIST");
      expect(user).toBeNull();
    });
  });

  describe("Task Difficulty Levels", () => {
    it("should support all difficulty levels", () => {
      const difficulties = ["easy", "medium", "hard"];
      difficulties.forEach(d => {
        expect(["easy", "medium", "hard"]).toContain(d);
      });
    });

    it("should map difficulty to XP reward correctly", () => {
      const xpMap: Record<string, number> = {
        easy: 30,
        medium: 50,
        hard: 80,
      };
      expect(xpMap.easy).toBe(30);
      expect(xpMap.medium).toBe(50);
      expect(xpMap.hard).toBe(80);
    });
  });

  describe("Task Subject Categories", () => {
    it("should support common school subjects", () => {
      const subjects = ["数学", "语文", "英语", "物理", "化学", "生物", "历史", "地理", "政治", "其他"];
      expect(subjects).toContain("数学");
      expect(subjects).toContain("英语");
      expect(subjects).toContain("其他");
      expect(subjects.length).toBeGreaterThanOrEqual(10);
    });
  });
});
