/**
 * TTS 单元测试
 * 使用 mock 替代真实 API 调用，确保在 CI/沙盒环境中也能通过
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

describe("MiniMax TTS API Key Validation", () => {
  it("should have MINIMAX_API_KEY environment variable set", () => {
    const apiKey = process.env.MINIMAX_API_KEY;
    expect(apiKey).toBeDefined();
    expect(apiKey).not.toBe("");
    expect(apiKey!.length).toBeGreaterThan(10);
  });
});

describe("textToSpeech function", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return audioUrl on successful API call", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        base_resp: { status_code: 0, status_msg: "success" },
        data: { audio: "https://api.minimax.chat/audio/test-audio-123.mp3" },
      }),
    } as Response);

    const { textToSpeech } = await import("./_core/tts");
    const result = await textToSpeech({ text: "你好，世界" });

    expect("error" in result).toBe(false);
    if (!("error" in result)) {
      expect(result.audioUrl).toMatch(/^https?:\/\//);
      expect(result.contentType).toBe("audio/mpeg");
    }
  });

  it("should return error when text is too long", async () => {
    const { textToSpeech } = await import("./_core/tts");
    const longText = "a".repeat(10001);
    const result = await textToSpeech({ text: longText });

    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.code).toBe("TEXT_TOO_LONG");
    }
  });

  it("should return error when API returns non-zero status_code", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        base_resp: { status_code: 2049, status_msg: "invalid api key" },
      }),
    } as Response);

    const { textToSpeech } = await import("./_core/tts");
    const result = await textToSpeech({ text: "测试" });

    expect("error" in result).toBe(true);
    if ("error" in result) {
      expect(result.code).toBe("SERVICE_ERROR");
    }
  });

  it("should use custom voiceId and speed when provided", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        base_resp: { status_code: 0, status_msg: "success" },
        data: { audio: "https://api.minimax.chat/audio/custom-voice.mp3" },
      }),
    } as Response);

    const { textToSpeech } = await import("./_core/tts");
    const result = await textToSpeech({
      text: "测试自定义音色",
      voiceId: "male-qn-qingse",
      speed: 1.2,
    });

    expect("error" in result).toBe(false);
    if (!("error" in result)) {
      expect(result.audioUrl).toContain("custom-voice.mp3");
    }

    const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(callBody.voice_setting.voice_id).toBe("male-qn-qingse");
    expect(callBody.voice_setting.speed).toBe(1.2);
  });
});
