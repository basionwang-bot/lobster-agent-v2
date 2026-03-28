import { describe, it, expect, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { BEAR_SKINS, BEAR_TIERS, BEAR_EMOTIONS, RARITY_CONFIG } from "../client/src/lib/bearAssets";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId: number = 1, name: string = "Test User"): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `user-${userId}`,
    email: `user${userId}@example.com`,
    name,
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

// ─── Bear Gallery Data Tests ─────────────────────────────────────────

describe("bear gallery data integrity", () => {
  describe("BEAR_SKINS", () => {
    it("has exactly 8 bear skins", () => {
      expect(BEAR_SKINS).toHaveLength(8);
    });

    it("includes all expected bear types", () => {
      const types = BEAR_SKINS.map(s => s.type);
      expect(types).toContain("grizzly");
      expect(types).toContain("panda");
      expect(types).toContain("polar");
      expect(types).toContain("honey");
      expect(types).toContain("redPanda");
      expect(types).toContain("sun");
      expect(types).toContain("raccoon");
      expect(types).toContain("moon");
    });

    it("each skin has all required fields", () => {
      for (const skin of BEAR_SKINS) {
        expect(skin.name).toBeTruthy();
        expect(skin.type).toBeTruthy();
        expect(skin.image).toBeTruthy();
        expect(skin.description).toBeTruthy();
        expect(skin.personality).toBeTruthy();
        expect(skin.rarity).toBeTruthy();
        expect(skin.skill).toBeTruthy();
        expect(skin.themeColor).toBeTruthy();
      }
    });

    it("each skin has a valid rarity", () => {
      const validRarities = ["common", "rare", "epic", "legendary"];
      for (const skin of BEAR_SKINS) {
        expect(validRarities).toContain(skin.rarity);
      }
    });

    it("has correct rarity distribution (3 common, 2 rare, 2 epic, 1 legendary)", () => {
      const counts = { common: 0, rare: 0, epic: 0, legendary: 0 };
      for (const skin of BEAR_SKINS) {
        counts[skin.rarity]++;
      }
      expect(counts.common).toBe(3);
      expect(counts.rare).toBe(2);
      expect(counts.epic).toBe(2);
      expect(counts.legendary).toBe(1);
    });

    it("each skin image URL is a valid URL", () => {
      for (const skin of BEAR_SKINS) {
        expect(skin.image).toMatch(/^https?:\/\//);
      }
    });
  });

  describe("RARITY_CONFIG", () => {
    it("has all 4 rarity levels", () => {
      expect(RARITY_CONFIG).toHaveProperty("common");
      expect(RARITY_CONFIG).toHaveProperty("rare");
      expect(RARITY_CONFIG).toHaveProperty("epic");
      expect(RARITY_CONFIG).toHaveProperty("legendary");
    });

    it("each rarity has increasing star count", () => {
      expect(RARITY_CONFIG.common.stars).toBe(1);
      expect(RARITY_CONFIG.rare.stars).toBe(2);
      expect(RARITY_CONFIG.epic.stars).toBe(3);
      expect(RARITY_CONFIG.legendary.stars).toBe(4);
    });

    it("each rarity has label, color, bgColor, borderColor", () => {
      for (const key of ["common", "rare", "epic", "legendary"] as const) {
        const config = RARITY_CONFIG[key];
        expect(config.label).toBeTruthy();
        expect(config.color).toBeTruthy();
        expect(config.bgColor).toBeTruthy();
        expect(config.borderColor).toBeTruthy();
      }
    });
  });

  describe("BEAR_TIERS", () => {
    it("has 7 tiers", () => {
      expect(BEAR_TIERS).toHaveLength(7);
    });

    it("tiers are in ascending minExp order", () => {
      for (let i = 1; i < BEAR_TIERS.length; i++) {
        expect(BEAR_TIERS[i].minExp).toBeGreaterThan(BEAR_TIERS[i - 1].minExp);
      }
    });
  });

  describe("BEAR_EMOTIONS", () => {
    it("has 5 emotions", () => {
      expect(BEAR_EMOTIONS).toHaveLength(5);
    });

    it("each emotion has name, emoji, image, trigger", () => {
      for (const e of BEAR_EMOTIONS) {
        expect(e.name).toBeTruthy();
        expect(e.emoji).toBeTruthy();
        expect(e.image).toMatch(/^https?:\/\//);
        expect(e.trigger).toBeTruthy();
      }
    });
  });
});

// ─── Bear Adopt Router Tests ─────────────────────────────────────────

describe("bear adopt router", () => {
  it("accepts new bear type 'honey' in the adopt input schema", async () => {
    const ctx = createAuthContext(9901, "Tester_honey");
    const caller = appRouter.createCaller(ctx);

    try {
      const result = await caller.bear.adopt({
        bearName: "Test_honey",
        bearType: "honey",
        personality: "friend",
      });
      expect(result.bearType).toBe("honey");
    } catch (err: any) {
      // CONFLICT is acceptable, BAD_REQUEST means schema rejected the type
      expect(err.code).not.toBe("BAD_REQUEST");
    }
  }, 10000);

  it("accepts new bear type 'moon' (legendary) in the adopt input schema", async () => {
    const ctx = createAuthContext(9902, "Tester_moon");
    const caller = appRouter.createCaller(ctx);

    try {
      const result = await caller.bear.adopt({
        bearName: "Test_moon",
        bearType: "moon",
        personality: "friend",
      });
      expect(result.bearType).toBe("moon");
    } catch (err: any) {
      expect(err.code).not.toBe("BAD_REQUEST");
    }
  }, 10000);
});
