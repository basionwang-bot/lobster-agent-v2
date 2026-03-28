import { describe, it, expect } from "vitest";

/**
 * Tests for <think> tag filtering logic used in both:
 * 1. Server-side streaming (chat.ts) - filters during SSE stream
 * 2. Client-side rendering (ChatMarkdown.tsx) - strips before markdown render
 */

// Replicate the client-side stripThinkTags function for testing
function stripThinkTags(content: string): string {
  let cleaned = content.replace(/<think>[\s\S]*?<\/think>/gi, "");
  cleaned = cleaned.replace(/<think>[\s\S]*$/gi, "");
  return cleaned.trim();
}

// Replicate the server-side streaming filter logic for testing
function simulateStreamFilter(chunks: string[]): string {
  let insideThinkBlock = false;
  let thinkFilterBuffer = "";
  let output = "";

  for (const content of chunks) {
    thinkFilterBuffer += content;

    while (thinkFilterBuffer.length > 0) {
      if (insideThinkBlock) {
        const closeIdx = thinkFilterBuffer.indexOf("</think>");
        if (closeIdx !== -1) {
          insideThinkBlock = false;
          thinkFilterBuffer = thinkFilterBuffer.slice(closeIdx + 8);
        } else {
          const partialClose = "</think>";
          let hasPartial = false;
          for (let i = 1; i < partialClose.length; i++) {
            if (thinkFilterBuffer.endsWith(partialClose.slice(0, i))) {
              hasPartial = true;
              break;
            }
          }
          if (hasPartial) {
            break;
          }
          thinkFilterBuffer = "";
          break;
        }
      } else {
        const openIdx = thinkFilterBuffer.indexOf("<think>");
        if (openIdx !== -1) {
          output += thinkFilterBuffer.slice(0, openIdx);
          insideThinkBlock = true;
          thinkFilterBuffer = thinkFilterBuffer.slice(openIdx + 7);
        } else {
          const partialOpen = "<think>";
          let partialLen = 0;
          for (let i = 1; i < partialOpen.length; i++) {
            if (thinkFilterBuffer.endsWith(partialOpen.slice(0, i))) {
              partialLen = i;
            }
          }
          if (partialLen > 0) {
            output += thinkFilterBuffer.slice(0, -partialLen);
            thinkFilterBuffer = thinkFilterBuffer.slice(-partialLen);
          } else {
            output += thinkFilterBuffer;
            thinkFilterBuffer = "";
          }
          break;
        }
      }
    }
  }

  // Flush remaining buffer
  if (thinkFilterBuffer && !insideThinkBlock) {
    output += thinkFilterBuffer;
  }

  return output;
}

describe("Client-side stripThinkTags", () => {
  it("should strip complete think blocks", () => {
    const input = "Hello <think>reasoning here</think> World";
    expect(stripThinkTags(input)).toBe("Hello  World");
  });

  it("should strip multiple think blocks", () => {
    const input = "<think>first</think>Hello<think>second</think> World";
    expect(stripThinkTags(input)).toBe("Hello World");
  });

  it("should strip multiline think blocks", () => {
    const input = "Hello <think>\nline1\nline2\nline3\n</think> World";
    expect(stripThinkTags(input)).toBe("Hello  World");
  });

  it("should strip incomplete think block at end (streaming)", () => {
    const input = "Hello World <think>partial reasoning...";
    expect(stripThinkTags(input)).toBe("Hello World");
  });

  it("should handle content with no think tags", () => {
    const input = "Just normal content here";
    expect(stripThinkTags(input)).toBe("Just normal content here");
  });

  it("should handle empty string", () => {
    expect(stripThinkTags("")).toBe("");
  });

  it("should handle think block at the start", () => {
    const input = "<think>reasoning</think>The actual answer";
    expect(stripThinkTags(input)).toBe("The actual answer");
  });

  it("should be case insensitive", () => {
    const input = "Hello <THINK>reasoning</THINK> World";
    expect(stripThinkTags(input)).toBe("Hello  World");
  });
});

describe("Server-side streaming think filter", () => {
  it("should filter think block in a single chunk", () => {
    const result = simulateStreamFilter(["<think>reasoning</think>Hello World"]);
    expect(result).toBe("Hello World");
  });

  it("should filter think block split across chunks", () => {
    const result = simulateStreamFilter([
      "<think>reas",
      "oning here",
      "</think>Hello",
      " World",
    ]);
    expect(result).toBe("Hello World");
  });

  it("should handle think tag split across chunk boundary", () => {
    const result = simulateStreamFilter([
      "Hello <thi",
      "nk>reasoning</think> World",
    ]);
    expect(result).toBe("Hello  World");
  });

  it("should handle closing tag split across chunk boundary", () => {
    const result = simulateStreamFilter([
      "<think>reasoning</thi",
      "nk> World",
    ]);
    expect(result).toBe(" World");
  });

  it("should pass through content without think tags", () => {
    const result = simulateStreamFilter(["Hello", " ", "World"]);
    expect(result).toBe("Hello World");
  });

  it("should handle think block followed by content in same chunk", () => {
    const result = simulateStreamFilter([
      "<think>I need to think about this carefully</think>The answer is 42",
    ]);
    expect(result).toBe("The answer is 42");
  });

  it("should handle multiple think blocks across chunks", () => {
    const result = simulateStreamFilter([
      "<think>first</think>Hello ",
      "<think>second</think>World",
    ]);
    expect(result).toBe("Hello World");
  });

  it("should handle content before think block", () => {
    const result = simulateStreamFilter([
      "Before ",
      "<think>reasoning</think>",
      " After",
    ]);
    expect(result).toBe("Before  After");
  });
});
