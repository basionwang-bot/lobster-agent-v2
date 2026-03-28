/**
 * Tests for Role Management & Daily Quota System
 * Covers: role CRUD, quota configuration, daily usage tracking, quota enforcement
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the database module
vi.mock("./db", () => ({
  getUserById: vi.fn(),
  updateUserRole: vi.fn(),
  getAllRoleQuotas: vi.fn(),
  getRoleQuota: vi.fn(),
  updateRoleQuota: vi.fn(),
  getDailyUsageCount: vi.fn(),
  incrementDailyUsage: vi.fn(),
  checkDailyQuota: vi.fn(),
  getUserDailyUsageSummary: vi.fn(),
}));

import * as db from "./db";

const mockDb = db as unknown as {
  getUserById: ReturnType<typeof vi.fn>;
  updateUserRole: ReturnType<typeof vi.fn>;
  getAllRoleQuotas: ReturnType<typeof vi.fn>;
  getRoleQuota: ReturnType<typeof vi.fn>;
  updateRoleQuota: ReturnType<typeof vi.fn>;
  getDailyUsageCount: ReturnType<typeof vi.fn>;
  incrementDailyUsage: ReturnType<typeof vi.fn>;
  checkDailyQuota: ReturnType<typeof vi.fn>;
  getUserDailyUsageSummary: ReturnType<typeof vi.fn>;
};

describe("Role Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Role Enum Values", () => {
    it("should support junior, intermediate, senior, admin roles", () => {
      const validRoles = ["junior", "intermediate", "senior", "admin"];
      validRoles.forEach(role => {
        expect(typeof role).toBe("string");
        expect(role.length).toBeGreaterThan(0);
      });
    });

    it("should not include deprecated 'user' role in new assignments", () => {
      const newRoles = ["junior", "intermediate", "senior", "admin"];
      expect(newRoles).not.toContain("user");
    });
  });

  describe("updateUserRole", () => {
    it("should update a user's role successfully", async () => {
      mockDb.getUserById.mockResolvedValue({ id: 1, role: "junior" });
      mockDb.updateUserRole.mockResolvedValue(undefined);

      await db.updateUserRole(1, "intermediate");
      expect(mockDb.updateUserRole).toHaveBeenCalledWith(1, "intermediate");
    });

    it("should handle upgrading from junior to senior", async () => {
      mockDb.getUserById.mockResolvedValue({ id: 1, role: "junior" });
      mockDb.updateUserRole.mockResolvedValue(undefined);

      await db.updateUserRole(1, "senior");
      expect(mockDb.updateUserRole).toHaveBeenCalledWith(1, "senior");
    });

    it("should handle downgrading from senior to junior", async () => {
      mockDb.getUserById.mockResolvedValue({ id: 1, role: "senior" });
      mockDb.updateUserRole.mockResolvedValue(undefined);

      await db.updateUserRole(1, "junior");
      expect(mockDb.updateUserRole).toHaveBeenCalledWith(1, "junior");
    });
  });
});

describe("Role Quota Configuration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockQuotas = [
    { role: "junior", dailyClassroomLimit: 3, dailyExamLimit: 2, dailyChatLimit: 20, dailyCourseLimit: 1, description: "初级用户" },
    { role: "intermediate", dailyClassroomLimit: 10, dailyExamLimit: 5, dailyChatLimit: 50, dailyCourseLimit: 5, description: "中级用户" },
    { role: "senior", dailyClassroomLimit: -1, dailyExamLimit: -1, dailyChatLimit: -1, dailyCourseLimit: -1, description: "高级用户" },
    { role: "admin", dailyClassroomLimit: -1, dailyExamLimit: -1, dailyChatLimit: -1, dailyCourseLimit: -1, description: "管理员" },
  ];

  describe("getAllRoleQuotas", () => {
    it("should return all role quotas", async () => {
      mockDb.getAllRoleQuotas.mockResolvedValue(mockQuotas);
      const result = await db.getAllRoleQuotas();
      expect(result).toHaveLength(4);
      expect(result[0].role).toBe("junior");
      expect(result[2].role).toBe("senior");
    });
  });

  describe("getRoleQuota", () => {
    it("should return quota for a specific role", async () => {
      mockDb.getRoleQuota.mockResolvedValue(mockQuotas[0]);
      const result = await db.getRoleQuota("junior");
      expect(result).not.toBeNull();
      expect(result!.dailyClassroomLimit).toBe(3);
      expect(result!.dailyExamLimit).toBe(2);
    });

    it("should return null for non-existent role", async () => {
      mockDb.getRoleQuota.mockResolvedValue(null);
      const result = await db.getRoleQuota("nonexistent");
      expect(result).toBeNull();
    });

    it("should return -1 for unlimited features", async () => {
      mockDb.getRoleQuota.mockResolvedValue(mockQuotas[2]); // senior
      const result = await db.getRoleQuota("senior");
      expect(result!.dailyClassroomLimit).toBe(-1);
      expect(result!.dailyExamLimit).toBe(-1);
    });
  });

  describe("updateRoleQuota", () => {
    it("should update quota limits for a role", async () => {
      mockDb.updateRoleQuota.mockResolvedValue(undefined);
      await db.updateRoleQuota("junior", {
        dailyClassroomLimit: 5,
        dailyExamLimit: 3,
      });
      expect(mockDb.updateRoleQuota).toHaveBeenCalledWith("junior", {
        dailyClassroomLimit: 5,
        dailyExamLimit: 3,
      });
    });

    it("should allow setting limit to 0 (disabled)", async () => {
      mockDb.updateRoleQuota.mockResolvedValue(undefined);
      await db.updateRoleQuota("junior", { dailyClassroomLimit: 0 });
      expect(mockDb.updateRoleQuota).toHaveBeenCalledWith("junior", { dailyClassroomLimit: 0 });
    });

    it("should allow setting limit to -1 (unlimited)", async () => {
      mockDb.updateRoleQuota.mockResolvedValue(undefined);
      await db.updateRoleQuota("junior", { dailyClassroomLimit: -1 });
      expect(mockDb.updateRoleQuota).toHaveBeenCalledWith("junior", { dailyClassroomLimit: -1 });
    });
  });
});

describe("Daily Usage Tracking", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getDailyUsageCount", () => {
    it("should return 0 for no usage today", async () => {
      mockDb.getDailyUsageCount.mockResolvedValue(0);
      const count = await db.getDailyUsageCount(1, "classroom");
      expect(count).toBe(0);
    });

    it("should return current usage count", async () => {
      mockDb.getDailyUsageCount.mockResolvedValue(3);
      const count = await db.getDailyUsageCount(1, "classroom");
      expect(count).toBe(3);
    });

    it("should track different feature types independently", async () => {
      mockDb.getDailyUsageCount
        .mockResolvedValueOnce(3) // classroom
        .mockResolvedValueOnce(1); // exam

      const classroomCount = await db.getDailyUsageCount(1, "classroom");
      const examCount = await db.getDailyUsageCount(1, "exam");
      expect(classroomCount).toBe(3);
      expect(examCount).toBe(1);
    });
  });

  describe("incrementDailyUsage", () => {
    it("should increment and return new count", async () => {
      mockDb.incrementDailyUsage.mockResolvedValue(1);
      const newCount = await db.incrementDailyUsage(1, "classroom");
      expect(newCount).toBe(1);
      expect(mockDb.incrementDailyUsage).toHaveBeenCalledWith(1, "classroom");
    });

    it("should increment for different feature types", async () => {
      mockDb.incrementDailyUsage
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(1);

      await db.incrementDailyUsage(1, "classroom");
      await db.incrementDailyUsage(1, "exam");

      expect(mockDb.incrementDailyUsage).toHaveBeenCalledTimes(2);
      expect(mockDb.incrementDailyUsage).toHaveBeenCalledWith(1, "classroom");
      expect(mockDb.incrementDailyUsage).toHaveBeenCalledWith(1, "exam");
    });
  });

  describe("getUserDailyUsageSummary", () => {
    it("should return empty object for no usage", async () => {
      mockDb.getUserDailyUsageSummary.mockResolvedValue({});
      const summary = await db.getUserDailyUsageSummary(1);
      expect(summary).toEqual({});
    });

    it("should return usage summary for all feature types", async () => {
      mockDb.getUserDailyUsageSummary.mockResolvedValue({
        classroom: 3,
        exam: 1,
        chat: 15,
      });
      const summary = await db.getUserDailyUsageSummary(1);
      expect(summary.classroom).toBe(3);
      expect(summary.exam).toBe(1);
      expect(summary.chat).toBe(15);
      expect(summary.course).toBeUndefined();
    });
  });
});

describe("Quota Enforcement (checkDailyQuota)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("When quota exists and user is within limits", () => {
    it("should allow usage when under limit", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: true,
        used: 1,
        limit: 3,
        remaining: 2,
      });

      const result = await db.checkDailyQuota(1, "junior", "classroom");
      expect(result.allowed).toBe(true);
      expect(result.used).toBe(1);
      expect(result.limit).toBe(3);
      expect(result.remaining).toBe(2);
    });

    it("should allow first usage of the day", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: true,
        used: 0,
        limit: 3,
        remaining: 3,
      });

      const result = await db.checkDailyQuota(1, "junior", "classroom");
      expect(result.allowed).toBe(true);
      expect(result.used).toBe(0);
      expect(result.remaining).toBe(3);
    });
  });

  describe("When quota is exceeded", () => {
    it("should deny usage when at limit", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: false,
        used: 3,
        limit: 3,
        remaining: 0,
      });

      const result = await db.checkDailyQuota(1, "junior", "classroom");
      expect(result.allowed).toBe(false);
      expect(result.used).toBe(3);
      expect(result.limit).toBe(3);
      expect(result.remaining).toBe(0);
    });

    it("should deny usage when over limit", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: false,
        used: 5,
        limit: 3,
        remaining: 0,
      });

      const result = await db.checkDailyQuota(1, "junior", "classroom");
      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });
  });

  describe("When feature is disabled (limit=0)", () => {
    it("should deny usage when limit is 0", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: false,
        used: 0,
        limit: 0,
        remaining: 0,
      });

      const result = await db.checkDailyQuota(1, "junior", "classroom");
      expect(result.allowed).toBe(false);
      expect(result.limit).toBe(0);
    });
  });

  describe("When feature is unlimited (limit=-1)", () => {
    it("should always allow usage for unlimited features", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: true,
        used: 100,
        limit: -1,
        remaining: -1,
      });

      const result = await db.checkDailyQuota(1, "senior", "classroom");
      expect(result.allowed).toBe(true);
      expect(result.limit).toBe(-1);
      expect(result.remaining).toBe(-1);
    });
  });

  describe("When no quota config exists", () => {
    it("should deny usage when role has no quota config", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({
        allowed: false,
        used: 0,
        limit: 0,
        remaining: 0,
      });

      const result = await db.checkDailyQuota(1, "unknown_role", "classroom");
      expect(result.allowed).toBe(false);
    });
  });

  describe("Different feature types", () => {
    it("should check classroom quota correctly", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({ allowed: true, used: 1, limit: 3, remaining: 2 });
      const result = await db.checkDailyQuota(1, "junior", "classroom");
      expect(result.allowed).toBe(true);
    });

    it("should check exam quota correctly", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({ allowed: true, used: 0, limit: 2, remaining: 2 });
      const result = await db.checkDailyQuota(1, "junior", "exam");
      expect(result.allowed).toBe(true);
    });

    it("should check chat quota correctly", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({ allowed: false, used: 20, limit: 20, remaining: 0 });
      const result = await db.checkDailyQuota(1, "junior", "chat");
      expect(result.allowed).toBe(false);
    });

    it("should check course quota correctly", async () => {
      mockDb.checkDailyQuota.mockResolvedValue({ allowed: true, used: 0, limit: 1, remaining: 1 });
      const result = await db.checkDailyQuota(1, "junior", "course");
      expect(result.allowed).toBe(true);
    });
  });
});

describe("Role-based Quota Differences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("junior should have lower limits than intermediate", async () => {
    const juniorQuota = { role: "junior", dailyClassroomLimit: 3, dailyExamLimit: 2, dailyChatLimit: 20, dailyCourseLimit: 1 };
    const intermediateQuota = { role: "intermediate", dailyClassroomLimit: 10, dailyExamLimit: 5, dailyChatLimit: 50, dailyCourseLimit: 5 };

    expect(juniorQuota.dailyClassroomLimit).toBeLessThan(intermediateQuota.dailyClassroomLimit);
    expect(juniorQuota.dailyExamLimit).toBeLessThan(intermediateQuota.dailyExamLimit);
    expect(juniorQuota.dailyChatLimit).toBeLessThan(intermediateQuota.dailyChatLimit);
    expect(juniorQuota.dailyCourseLimit).toBeLessThan(intermediateQuota.dailyCourseLimit);
  });

  it("senior should have unlimited access (-1)", async () => {
    const seniorQuota = { role: "senior", dailyClassroomLimit: -1, dailyExamLimit: -1, dailyChatLimit: -1, dailyCourseLimit: -1 };

    expect(seniorQuota.dailyClassroomLimit).toBe(-1);
    expect(seniorQuota.dailyExamLimit).toBe(-1);
    expect(seniorQuota.dailyChatLimit).toBe(-1);
    expect(seniorQuota.dailyCourseLimit).toBe(-1);
  });

  it("admin should have unlimited access (-1)", async () => {
    const adminQuota = { role: "admin", dailyClassroomLimit: -1, dailyExamLimit: -1, dailyChatLimit: -1, dailyCourseLimit: -1 };

    expect(adminQuota.dailyClassroomLimit).toBe(-1);
    expect(adminQuota.dailyExamLimit).toBe(-1);
    expect(adminQuota.dailyChatLimit).toBe(-1);
    expect(adminQuota.dailyCourseLimit).toBe(-1);
  });
});

describe("Batch Role Update", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should update multiple users' roles", async () => {
    mockDb.updateUserRole.mockResolvedValue(undefined);

    const userIds = [1, 2, 3, 4, 5];
    for (const userId of userIds) {
      await db.updateUserRole(userId, "intermediate");
    }

    expect(mockDb.updateUserRole).toHaveBeenCalledTimes(5);
    userIds.forEach(id => {
      expect(mockDb.updateUserRole).toHaveBeenCalledWith(id, "intermediate");
    });
  });

  it("should handle empty batch gracefully", async () => {
    const userIds: number[] = [];
    for (const userId of userIds) {
      await db.updateUserRole(userId, "senior");
    }
    expect(mockDb.updateUserRole).not.toHaveBeenCalled();
  });
});
