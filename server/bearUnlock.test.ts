import { describe, it, expect } from "vitest";
import { checkAdoptionEligibility, BEAR_TYPE_RARITY, RARITY_UNLOCK_REQUIREMENTS } from "@shared/bearUnlock";

describe("Bear Unlock Mechanism", () => {
  describe("BEAR_TYPE_RARITY mapping", () => {
    it("should have rarity for all 8 bear types", () => {
      const expectedTypes = ["grizzly", "panda", "polar", "honey", "redPanda", "sun", "raccoon", "moon"];
      for (const type of expectedTypes) {
        expect(BEAR_TYPE_RARITY[type]).toBeDefined();
      }
    });

    it("should have correct rarity assignments", () => {
      // Common bears
      expect(BEAR_TYPE_RARITY.grizzly).toBe("common");
      expect(BEAR_TYPE_RARITY.panda).toBe("common");
      expect(BEAR_TYPE_RARITY.polar).toBe("common");
      // Rare bears
      expect(BEAR_TYPE_RARITY.honey).toBe("rare");
      expect(BEAR_TYPE_RARITY.redPanda).toBe("rare");
      // Epic bears
      expect(BEAR_TYPE_RARITY.sun).toBe("epic");
      expect(BEAR_TYPE_RARITY.raccoon).toBe("epic");
      // Legendary bears
      expect(BEAR_TYPE_RARITY.moon).toBe("legendary");
    });
  });

  describe("RARITY_UNLOCK_REQUIREMENTS", () => {
    it("should have requirements for all rarity levels", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.common).toBeDefined();
      expect(RARITY_UNLOCK_REQUIREMENTS.rare).toBeDefined();
      expect(RARITY_UNLOCK_REQUIREMENTS.epic).toBeDefined();
      expect(RARITY_UNLOCK_REQUIREMENTS.legendary).toBeDefined();
    });

    it("common should require 0 exp", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.common.minExp).toBe(0);
    });

    it("rare should require silver tier (100 exp)", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.rare.minExp).toBe(100);
      expect(RARITY_UNLOCK_REQUIREMENTS.rare.minTier).toBe("silver");
    });

    it("epic should require gold tier (300 exp)", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.epic.minExp).toBe(300);
      expect(RARITY_UNLOCK_REQUIREMENTS.epic.minTier).toBe("gold");
    });

    it("legendary should require diamond tier (1000 exp)", () => {
      expect(RARITY_UNLOCK_REQUIREMENTS.legendary.minExp).toBe(1000);
      expect(RARITY_UNLOCK_REQUIREMENTS.legendary.minTier).toBe("diamond");
    });
  });

  describe("checkAdoptionEligibility", () => {
    // Common bears - always allowed
    it("should allow common bears for new users", () => {
      const result = checkAdoptionEligibility("grizzly", "bronze", 0);
      expect(result.allowed).toBe(true);
    });

    it("should allow common bears for any tier", () => {
      const result = checkAdoptionEligibility("panda", "king", 5000);
      expect(result.allowed).toBe(true);
    });

    // Rare bears - need silver/100 exp
    it("should deny rare bears for bronze users with 0 exp", () => {
      const result = checkAdoptionEligibility("honey", "bronze", 0);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("白银");
    });

    it("should allow rare bears for silver tier users", () => {
      const result = checkAdoptionEligibility("honey", "silver", 100);
      expect(result.allowed).toBe(true);
    });

    it("should allow rare bears for users with enough exp even if tier is bronze", () => {
      const result = checkAdoptionEligibility("redPanda", "bronze", 150);
      expect(result.allowed).toBe(true);
    });

    // Epic bears - need gold/300 exp
    it("should deny epic bears for silver users with low exp", () => {
      const result = checkAdoptionEligibility("sun", "silver", 200);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("黄金");
    });

    it("should allow epic bears for gold tier users", () => {
      const result = checkAdoptionEligibility("raccoon", "gold", 300);
      expect(result.allowed).toBe(true);
    });

    it("should allow epic bears for users with 300+ exp", () => {
      const result = checkAdoptionEligibility("sun", "bronze", 350);
      expect(result.allowed).toBe(true);
    });

    // Legendary bears - need diamond/1000 exp
    it("should deny legendary bears for gold users", () => {
      const result = checkAdoptionEligibility("moon", "gold", 500);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("钻石");
    });

    it("should allow legendary bears for diamond tier users", () => {
      const result = checkAdoptionEligibility("moon", "diamond", 1000);
      expect(result.allowed).toBe(true);
    });

    it("should allow legendary bears for king tier users", () => {
      const result = checkAdoptionEligibility("moon", "king", 2000);
      expect(result.allowed).toBe(true);
    });

    // Edge cases
    it("should return not allowed for unknown bear type", () => {
      const result = checkAdoptionEligibility("unicorn", "king", 9999);
      expect(result.allowed).toBe(false);
      expect(result.reason).toContain("未知");
    });

    it("should handle missing tier gracefully (defaults to bronze)", () => {
      const result = checkAdoptionEligibility("grizzly");
      expect(result.allowed).toBe(true);
    });

    it("should handle higher tiers unlocking lower rarity requirements", () => {
      // Platinum should unlock epic (needs gold)
      const result = checkAdoptionEligibility("raccoon", "platinum", 600);
      expect(result.allowed).toBe(true);
    });
  });
});
