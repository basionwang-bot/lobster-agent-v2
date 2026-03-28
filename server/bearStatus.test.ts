import { describe, it, expect } from "vitest";
import { getBearStateImage, BEAR_STATE_IMAGES, emotionToMood, type BearMoodState } from "../client/src/lib/bearAssets";

describe("BearStatus - State Image Mapping", () => {
  const allBearTypes = ["grizzly", "panda", "polar", "honey", "redPanda", "sun", "raccoon", "moon"];
  const allMoods: BearMoodState[] = ["happy", "studying", "sleeping", "hungry", "playing"];

  it("BEAR_STATE_IMAGES has entries for all 8 bear types", () => {
    for (const type of allBearTypes) {
      expect(BEAR_STATE_IMAGES[type]).toBeDefined();
    }
  });

  it("each bear type has all 5 mood state images", () => {
    for (const type of allBearTypes) {
      for (const mood of allMoods) {
        expect(BEAR_STATE_IMAGES[type][mood]).toBeDefined();
        expect(BEAR_STATE_IMAGES[type][mood]).toContain("https://");
      }
    }
  });

  it("getBearStateImage returns correct image for each bear type and mood", () => {
    for (const type of allBearTypes) {
      for (const mood of allMoods) {
        const image = getBearStateImage(type, mood);
        expect(image).toBe(BEAR_STATE_IMAGES[type][mood]);
      }
    }
  });

  it("getBearStateImage returns different images for different bear types with same mood", () => {
    const grizzlyHappy = getBearStateImage("grizzly", "happy");
    const pandaHappy = getBearStateImage("panda", "happy");
    const polarHappy = getBearStateImage("polar", "happy");
    const moonHappy = getBearStateImage("moon", "happy");

    // Each bear type should have a unique happy image
    expect(grizzlyHappy).not.toBe(pandaHappy);
    expect(pandaHappy).not.toBe(polarHappy);
    expect(polarHappy).not.toBe(moonHappy);
  });

  it("getBearStateImage returns different images for same bear type with different moods", () => {
    for (const type of allBearTypes) {
      const happy = getBearStateImage(type, "happy");
      const studying = getBearStateImage(type, "studying");
      const sleeping = getBearStateImage(type, "sleeping");
      const hungry = getBearStateImage(type, "hungry");
      const playing = getBearStateImage(type, "playing");

      // All moods should have different images
      const images = [happy, studying, sleeping, hungry, playing];
      const uniqueImages = new Set(images);
      expect(uniqueImages.size).toBe(5);
    }
  });

  it("getBearStateImage falls back gracefully for unknown bear type", () => {
    const image = getBearStateImage("unknown_type", "happy");
    // Should return grizzly default as fallback
    expect(image).toBeDefined();
    expect(image).toContain("https://");
  });
});

describe("BearStatus - Emotion to Mood Mapping", () => {
  it("maps 'happy' emotion to 'happy' mood", () => {
    expect(emotionToMood("happy")).toBe("happy");
  });

  it("maps 'studying' emotion to 'studying' mood", () => {
    expect(emotionToMood("studying")).toBe("studying");
  });

  it("maps 'tired' emotion to 'sleeping' mood", () => {
    expect(emotionToMood("tired")).toBe("sleeping");
  });

  it("maps 'thinking' emotion to 'studying' mood", () => {
    expect(emotionToMood("thinking")).toBe("studying");
  });

  it("maps 'levelup' emotion to 'playing' mood", () => {
    expect(emotionToMood("levelup")).toBe("playing");
  });

  it("maps unknown emotion to 'happy' as default", () => {
    expect(emotionToMood("unknown")).toBe("happy");
    expect(emotionToMood("")).toBe("happy");
  });
});

describe("BearStatus - Mood State Coverage", () => {
  it("total state images count is 40 (8 bears x 5 moods)", () => {
    let count = 0;
    for (const type of Object.keys(BEAR_STATE_IMAGES)) {
      for (const mood of Object.keys(BEAR_STATE_IMAGES[type])) {
        count++;
      }
    }
    expect(count).toBe(40);
  });
});
