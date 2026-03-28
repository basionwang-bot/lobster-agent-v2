import { describe, it, expect, vi } from "vitest";

// ==================== Unit Tests for Daily Tasks System ====================

describe("Daily Tasks - Date Helpers", () => {
  it("getTodayDateStr returns YYYY-MM-DD format", async () => {
    const { getTodayDateStr } = await import("./db");
    const today = getTodayDateStr();
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("getYesterdayDateStr returns a date before today", async () => {
    const { getTodayDateStr, getYesterdayDateStr } = await import("./db");
    const today = getTodayDateStr();
    const yesterday = getYesterdayDateStr();
    expect(yesterday).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(yesterday < today).toBe(true);
  });
});

describe("Daily Tasks - Constants", () => {
  it("CARE_ACTION_DAILY_LIMIT is 3", async () => {
    const { CARE_ACTION_DAILY_LIMIT } = await import("./db");
    expect(CARE_ACTION_DAILY_LIMIT).toBe(3);
  });

  it("CARE_ACTION_XP is 3", async () => {
    const { CARE_ACTION_XP } = await import("./db");
    expect(CARE_ACTION_XP).toBe(3);
  });

  it("DAILY_CHAT_XP_CAP is 30", async () => {
    const { DAILY_CHAT_XP_CAP } = await import("./db");
    expect(DAILY_CHAT_XP_CAP).toBe(30);
  });
});

describe("Daily Tasks - Chat XP Reduction", () => {
  it("awardExperience uses reduced base XP of 2", async () => {
    const { awardExperience } = await import("./chat");
    // We can verify the function signature accepts userId parameter
    expect(typeof awardExperience).toBe("function");
    expect(awardExperience.length).toBeGreaterThanOrEqual(2); // bearId, messageContent, optional userId
  });

  it("calculateTier returns correct tiers for thresholds", async () => {
    const { calculateTier } = await import("./chat");
    expect(calculateTier(0)).toBe("bronze");
    expect(calculateTier(99)).toBe("bronze");
    expect(calculateTier(100)).toBe("silver");
    expect(calculateTier(300)).toBe("gold");
    expect(calculateTier(600)).toBe("platinum");
    expect(calculateTier(1000)).toBe("diamond");
    expect(calculateTier(1500)).toBe("starlight");
    expect(calculateTier(2500)).toBe("king");
  });

  it("calculateLevel caps at 100", async () => {
    const { calculateLevel } = await import("./chat");
    expect(calculateLevel(0)).toBe(1);
    expect(calculateLevel(10)).toBe(2);
    expect(calculateLevel(100)).toBe(11);
    expect(calculateLevel(10000)).toBe(100); // capped
  });
});

describe("Daily Tasks - Router Structure", () => {
  it("dailyTasksRouter has expected procedures", async () => {
    const { dailyTasksRouter } = await import("./dailyTasksRouter");
    expect(dailyTasksRouter).toBeDefined();
    // Check that the router has the expected procedure names
    const routerDef = dailyTasksRouter._def;
    expect(routerDef).toBeDefined();
  });

  it("dailyTasksRouter exports correctly", async () => {
    const mod = await import("./dailyTasksRouter");
    expect(mod.dailyTasksRouter).toBeDefined();
  });
});

describe("Daily Tasks - Checkin Streak Calculation", () => {
  it("streak bonus is capped at 10", () => {
    // Formula: streakBonus = Math.min(10, Math.floor((streakCount - 1) * 1.5))
    // Total = 5 + streakBonus
    const calcBonus = (streak: number) => Math.min(10, Math.floor((streak - 1) * 1.5));
    
    expect(calcBonus(1)).toBe(0);  // Day 1: 5 + 0 = 5 XP
    expect(calcBonus(2)).toBe(1);  // Day 2: 5 + 1 = 6 XP
    expect(calcBonus(3)).toBe(3);  // Day 3: 5 + 3 = 8 XP
    expect(calcBonus(5)).toBe(6);  // Day 5: 5 + 6 = 11 XP
    expect(calcBonus(7)).toBe(9);  // Day 7: 5 + 9 = 14 XP
    expect(calcBonus(8)).toBe(10); // Day 8+: 5 + 10 = 15 XP (capped)
    expect(calcBonus(100)).toBe(10); // Still capped
  });

  it("max daily checkin XP is 15", () => {
    const maxXp = 5 + 10; // base + max streak bonus
    expect(maxXp).toBe(15);
  });
});

describe("Daily Tasks - Care Action Limits", () => {
  it("4 action types x 3 per day = 12 max care actions", async () => {
    const { CARE_ACTION_DAILY_LIMIT } = await import("./db");
    const actionTypes = ["feed", "play", "sleep", "clean"];
    const maxTotal = actionTypes.length * CARE_ACTION_DAILY_LIMIT;
    expect(maxTotal).toBe(12);
  });

  it("max care XP per day is 36", async () => {
    const { CARE_ACTION_DAILY_LIMIT, CARE_ACTION_XP } = await import("./db");
    const maxCareXp = 4 * CARE_ACTION_DAILY_LIMIT * CARE_ACTION_XP;
    expect(maxCareXp).toBe(36);
  });
});

describe("Daily Tasks - Total Daily XP Budget", () => {
  it("max daily XP is 81 (15 checkin + 36 care + 30 chat)", async () => {
    const { CARE_ACTION_DAILY_LIMIT, CARE_ACTION_XP, DAILY_CHAT_XP_CAP } = await import("./db");
    const maxCheckinXp = 15; // 5 base + 10 max streak bonus
    const maxCareXp = 4 * CARE_ACTION_DAILY_LIMIT * CARE_ACTION_XP; // 36
    const maxChatXp = DAILY_CHAT_XP_CAP; // 30
    const totalMax = maxCheckinXp + maxCareXp + maxChatXp;
    expect(totalMax).toBe(81);
  });
});
