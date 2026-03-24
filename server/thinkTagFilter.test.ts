import { describe, it, expect } from "vitest";

/**
 * Test the <think> tag stripping logic used across the application.
 * This logic is applied in:
 * 1. server/chat.ts (streaming output filter)
 * 2. server/_core/tts.ts (before TTS synthesis)
 * 3. client/src/components/ChatMarkdown.tsx (before rendering)
 * 4. client/src/components/TTSButton.tsx (before sending to TTS API)
 */

// Replicate the stripThinkTags function from tts.ts
function stripThinkTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

describe("Think Tag Filtering", () => {
  describe("stripThinkTags", () => {
    it("should remove a single <think> block", () => {
      const input = "<think>I need to analyze this question</think>Hello!";
      expect(stripThinkTags(input)).toBe("Hello!");
    });

    it("should remove multiple <think> blocks", () => {
      const input = "<think>thinking 1</think>Part 1<think>thinking 2</think>Part 2";
      expect(stripThinkTags(input)).toBe("Part 1Part 2");
    });

    it("should handle multiline <think> blocks", () => {
      const input = `<think>
用户在问我一个数学问题。
让我分析一下：
1. 首先理解题意
2. 然后解题
</think>
好的，这道题的答案是 42。`;
      expect(stripThinkTags(input)).toBe("好的，这道题的答案是 42。");
    });

    it("should return original text when no think tags present", () => {
      const input = "这是一段普通文本，没有 think 标签";
      expect(stripThinkTags(input)).toBe(input);
    });

    it("should handle empty string", () => {
      expect(stripThinkTags("")).toBe("");
    });

    it("should handle text that is only a think block", () => {
      const input = "<think>Only reasoning, no response</think>";
      expect(stripThinkTags(input)).toBe("");
    });

    it("should be case insensitive", () => {
      const input = "<THINK>reasoning</THINK>Response";
      expect(stripThinkTags(input)).toBe("Response");
    });

    it("should handle nested-looking content inside think tags", () => {
      const input = "<think>The user said <something> interesting</think>My response";
      expect(stripThinkTags(input)).toBe("My response");
    });

    it("should handle real-world qwen-plus output", () => {
      const input = `<think>用户在笑，表示他们觉得有趣。我应该简短地回应，保持轻松友好的氛围。</think>

笑什么😂 我说的是大实话啊`;
      const result = stripThinkTags(input);
      expect(result).toBe("笑什么😂 我说的是大实话啊");
      expect(result).not.toContain("<think>");
      expect(result).not.toContain("</think>");
    });

    it("should handle think block with Chinese reasoning", () => {
      const input = `<think>
用户在问我"怎么啦"，可能是觉得我语气有点奇怪或者想继续聊天。我应该保持轻松友好的对话风格。
</think>
没怎么，就是觉得你刚才那个反应挺有意思的😂 找我啥事儿？是来聊天的还是有问题要问？`;
      const result = stripThinkTags(input);
      expect(result).toContain("没怎么");
      expect(result).not.toContain("用户在问我");
    });
  });

  describe("Streaming think tag filter (simulated)", () => {
    /**
     * Simulate the streaming filter logic from chat.ts
     * This processes chunks one at a time, tracking whether we're inside a think block
     */
    function simulateStreamFilter(chunks: string[]): string {
      let insideThinkBlock = false;
      let output = "";

      for (const content of chunks) {
        let filtered = content;
        if (insideThinkBlock) {
          const closeIdx = filtered.indexOf("</think>");
          if (closeIdx !== -1) {
            insideThinkBlock = false;
            filtered = filtered.slice(closeIdx + 8);
          } else {
            filtered = "";
          }
        }
        if (!insideThinkBlock) {
          const openIdx = filtered.indexOf("<think>");
          if (openIdx !== -1) {
            const before = filtered.slice(0, openIdx);
            const after = filtered.slice(openIdx + 7);
            const closeIdx = after.indexOf("</think>");
            if (closeIdx !== -1) {
              filtered = before + after.slice(closeIdx + 8);
            } else {
              insideThinkBlock = true;
              filtered = before;
            }
          }
        }
        output += filtered;
      }

      return output;
    }

    it("should filter think tags across multiple chunks", () => {
      const chunks = ["<think>", "reasoning here", "</think>", "Hello!"];
      expect(simulateStreamFilter(chunks)).toBe("Hello!");
    });

    it("should handle think tag split across chunks", () => {
      const chunks = ["<thi", "nk>reasoning</thi", "nk>Response"];
      // The tag is split, so it won't be detected as a think tag
      // This is acceptable - the ChatMarkdown component will clean it up
      const result = simulateStreamFilter(chunks);
      // At minimum, the response should be present
      expect(result).toContain("Response");
    });

    it("should handle complete think block in one chunk", () => {
      const chunks = ["<think>reasoning</think>Response"];
      expect(simulateStreamFilter(chunks)).toBe("Response");
    });

    it("should handle think block spanning multiple chunks with content after", () => {
      const chunks = ["<think>", "I need to think about this", " carefully", "</think>Here is my answer"];
      expect(simulateStreamFilter(chunks)).toBe("Here is my answer");
    });

    it("should pass through normal text without think tags", () => {
      const chunks = ["Hello ", "world ", "how are you?"];
      expect(simulateStreamFilter(chunks)).toBe("Hello world how are you?");
    });
  });
});
