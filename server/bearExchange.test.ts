import { describe, it, expect } from "vitest";
import { checkAdoptionEligibility, BEAR_TYPE_RARITY, RARITY_UNLOCK_REQUIREMENTS } from "@shared/bearUnlock";

describe("Bear Exchange Logic", () => {
  describe("checkAdoptionEligibility for exchange scenarios", () => {
    it("should allow exchanging to common bears regardless of tier", () => {
      const result = checkAdoptionEligibility("grizzly", "bronze", 0);
      expect(result.allowed).toBe(true);
    });

    it("should allow exchanging to common bears from any tier", () => {
      const result = checkAdoptionEligibility("panda", "gold", 500);
      expect(result.allowed).toBe(true);
    });

    it("should block rare bears for bronze tier users", () => {
      const result = checkAdoptionEligibility("honey", "bronze", 50);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("白银");
    });

    it("should allow rare bears for silver tier users", () => {
      const result = checkAdoptionEligibility("honey", "silver", 100);
      expect(result.allowed).toBe(true);
    });

    it("should allow rare bears when experience is sufficient even if tier is lower", () => {
      const result = checkAdoptionEligibility("redPanda", "bronze", 100);
      expect(result.allowed).toBe(true);
    });

    it("should block epic bears for silver tier users with low exp", () => {
      const result = checkAdoptionEligibility("sun", "silver", 200);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("黄金");
    });

    it("should allow epic bears for gold tier users", () => {
      const result = checkAdoptionEligibility("raccoon", "gold", 300);
      expect(result.allowed).toBe(true);
    });

    it("should block legendary bears for gold tier users", () => {
      const result = checkAdoptionEligibility("moon", "gold", 500);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("钻石");
    });

    it("should allow legendary bears for diamond tier users", () => {
      const result = checkAdoptionEligibility("moon", "diamond", 1000);
      expect(result.allowed).toBe(true);
    });

    it("should allow legendary bears when experience alone is sufficient", () => {
      const result = checkAdoptionEligibility("moon", "bronze", 1000);
      expect(result.allowed).toBe(true);
    });

    it("should return false for unknown bear types", () => {
      const result = checkAdoptionEligibility("unknown_type", "bronze", 0);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("未知");
    });
  });

  describe("BEAR_TYPE_RARITY mapping", () => {
    it("should have all 8 bear types mapped", () => {
      const types = ["grizzly", "panda", "polar", "honey", "redPanda", "sun", "raccoon", "moon"];
      types.forEach(t => {
        expect(BEAR_TYPE_RARITY[t]).toBeDefined();
      });
    });

    it("should have correct rarity for common bears", () => {
      expect(BEAR_TYPE_RARITY["grizzly"]).toBe("common");
      expect(BEAR_TYPE_RARITY["panda"]).toBe("common");
      expect(BEAR_TYPE_RARITY["polar"]).toBe("common");
    });

    it("should have correct rarity for rare bears", () => {
      expect(BEAR_TYPE_RARITY["honey"]).toBe("rare");
      expect(BEAR_TYPE_RARITY["redPanda"]).toBe("rare");
    });

    it("should have correct rarity for epic bears", () => {
      expect(BEAR_TYPE_RARITY["sun"]).toBe("epic");
      expect(BEAR_TYPE_RARITY["raccoon"]).toBe("epic");
    });

    it("should have correct rarity for legendary bears", () => {
      expect(BEAR_TYPE_RARITY["moon"]).toBe("legendary");
    });
  });

  describe("RARITY_UNLOCK_REQUIREMENTS", () => {
    it("common bears should require no minimum", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.common.minExp).toBe(0);
      expect(RARITY_UNLOCK_REQUIREMENTS.common.minTier).toBe("bronze");
    });

    it("rare bears should require silver/100 exp", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.rare.minTier).toBe("silver");
      expect(RARITY_UNLOCK_REQUIREMENTS.rare.minExp).toBe(100);
    });

    it("epic bears should require gold/300 exp", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.epic.minTier).toBe("gold");
      expect(RARITY_UNLOCK_REQUIREMENTS.epic.minExp).toBe(300);
    });

    it("legendary bears should require diamond/1000 exp", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.legendary.minTier).toBe("diamond");
      expect(RARITY_UNLOCK_REQUIREMENTS.legendary.minExp).toBe(1000);
    });
  });

  describe("Exchange edge cases", () => {
    it("should handle king tier users accessing all bears", () => {
      const types = ["grizzly", "panda", "polar", "honey", "redPanda", "sun", "raccoon", "moon"];
      types.forEach(t => {
        const result = checkAdoptionEligibility(t, "king", 5000);
        expect(result.allowed).toBe(true);
      });
    });

    it("should handle platinum tier users accessing up to epic", () => {
      // Platinum is above gold, so epic should be unlocked
      const epicResult = checkAdoptionEligibility("sun", "platinum", 300);
      expect(epicResult.allowed).toBe(true);

      // But legendary needs diamond
      const legendaryResult = checkAdoptionEligibility("moon", "platinum", 500);
      expect(legendaryResult.allowed).toBe(false);
    });
  });
});
