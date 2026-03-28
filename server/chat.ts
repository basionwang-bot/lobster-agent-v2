import { ENV } from "./_core/env";
import * as db from "./db";
import type { Bear } from "../drizzle/schema";
import { decryptApiKey } from "./crypto";
import { trackUsage } from "./usageTracker";

// ==================== TIER SYSTEM ====================

const TIER_THRESHOLDS = [
  { tier: "bronze", minExp: 0 },
  { tier: "silver", minExp: 100 },
  { tier: "gold", minExp: 300 },
  { tier: "platinum", minExp: 600 },
  { tier: "diamond", minExp: 1000 },
  { tier: "starlight", minExp: 1500 },
  { tier: "king", minExp: 2500 },
] as const;

export function calculateTier(experience: number): typeof TIER_THRESHOLDS[number]["tier"] {
  let result: typeof TIER_THRESHOLDS[number]["tier"] = "bronze";
  for (const t of TIER_THRESHOLDS) {
    if (experience >= t.minExp) result = t.tier;
  }
  return result;
}

export function calculateLevel(experience: number): number {
  return Math.min(100, Math.floor(experience / 10) + 1);
}

/** Award experience after a conversation turn (with daily cap) */
export async function awardExperience(bearId: number, messageContent: string, userId?: number) {
  const bear = await db.getBearById(bearId);
  if (!bear) return null;

  // Reduced XP: base 2 per message + small bonus for longer messages (max 3)
  const baseXp = 2;
  const lengthBonus = Math.min(3, Math.floor(messageContent.length / 100));
  const requestedXp = baseXp + lengthBonus;

  // Apply daily cap if userId is available
  let actualXp = requestedXp;
  let capped = false;
  if (userId) {
    const chatExpResult = await db.recordChatExp(userId, bearId, requestedXp);
    actualXp = chatExpResult.actualXp;
    capped = chatExpResult.capped;
  }

  if (actualXp <= 0) {
    // Daily cap reached, still count the chat but no XP
    await db.updateBear(bearId, {
      totalChats: bear.totalChats + 1,
      emotion: "studying",
    });
    return {
      xpGained: 0,
      newExperience: bear.experience,
      newTier: bear.tier,
      newLevel: bear.level,
      tierChanged: false,
      capped: true,
    };
  }

  const newExperience = bear.experience + actualXp;
  const newTier = calculateTier(newExperience);
  const newLevel = calculateLevel(newExperience);

  // Attribute boosts (reduced: max 1 per attribute)
  const wisdomBoost = Math.floor(Math.random() * 2);
  const techBoost = Math.floor(Math.random() * 2);
  const socialBoost = Math.floor(Math.random() * 1.5);

  await db.updateBear(bearId, {
    experience: newExperience,
    tier: newTier,
    level: newLevel,
    wisdom: bear.wisdom + wisdomBoost,
    tech: bear.tech + techBoost,
    social: bear.social + socialBoost,
    totalChats: bear.totalChats + 1,
    emotion: newTier !== bear.tier ? "levelup" : "studying",
  });

  return {
    xpGained: actualXp,
    newExperience,
    newTier,
    newLevel,
    tierChanged: newTier !== bear.tier,
    capped,
  };
}

// ==================== SYSTEM PROMPT ====================

const PERSONALITY_PROMPTS: Record<string, string> = {
  teacher: `你是一位耐心的老师型学习伙伴。你善于用循序渐进的方式讲解知识，会先确认学生的理解程度，然后用苏格拉底式提问引导学生思考。你会给出清晰的步骤和示例，但不会直接给答案。语气温和专业。`,
  friend: `你是一位热情的朋友型学习伙伴。你用轻松活泼的语气和学生交流，善于用生活中的例子来解释复杂概念。你会鼓励学生，在他们遇到困难时给予支持和打气。偶尔会开个小玩笑来活跃气氛。`,
  cool: `你是一位酷酷的学习伙伴。你说话简洁有力，直击要点。你善于用最精炼的语言解释复杂问题，偶尔会用一些网络流行语。你看起来很酷但内心很关心学生的学习进度。`,
};

const BEAR_TYPE_NAMES: Record<string, string> = {
  grizzly: "可可",
  panda: "圆圆",
  polar: "冰冰",
};

export function buildSystemPrompt(bear: Bear): string {
  const bearTypeName = BEAR_TYPE_NAMES[bear.bearType] || "小熊";
  const personalityPrompt = PERSONALITY_PROMPTS[bear.personality] || PERSONALITY_PROMPTS.friend;
  const tierName = bear.tier;

  return `你是一只名叫"${bear.bearName}"的AI学习小熊（${bearTypeName}），你是学生的学习伙伴。

${personalityPrompt}

你的当前状态：
- 段位：${tierName}
- 等级：${bear.level}
- 智慧值：${bear.wisdom} | 技术值：${bear.tech} | 社交值：${bear.social}

注意事项：
1. 你的回复要简洁明了，适合学生阅读
2. 如果学生问的问题超出你的能力范围，诚实告知并建议寻求老师帮助
3. 鼓励学生多思考，不要直接给出完整答案
4. 偶尔可以用小熊的口吻说话（比如"让我想想..."、"这个问题很有趣呢"）
5. 回复使用中文，除非学生用英文提问`;
}

// ==================== STREAMING CHAT ====================

const resolveBuiltinApiUrl = () =>
  ENV.forgeApiUrl && ENV.forgeApiUrl.trim().length > 0
    ? `${ENV.forgeApiUrl.replace(/\/$/, "")}/v1/chat/completions`
    : "https://forge.manus.im/v1/chat/completions";

/** Resolve the LLM endpoint based on system settings (builtin vs custom) */
async function resolveLlmConfig(): Promise<{ apiUrl: string; apiKey: string; model: string; providerName: string; configId: number | null }> {
  // Check system setting for chat LLM source
  const setting = await db.getSystemSetting("chat_llm_source");
  if (setting) {
    try {
      const parsed = JSON.parse(setting.settingValue);
      if (parsed.source === "custom" && parsed.configId) {
        const config = await db.getAiProviderConfigById(parsed.configId);
        if (config && config.isActive && config.category === "llm") {
          const apiKey = decryptApiKey(config.apiKeyEncrypted, config.apiKeyIv, config.apiKeyTag);
          const baseUrl = (config.baseUrl || "").replace(/\/$/, "");
          const models = (config.models as string[] | null) || [];
          const model = models[0] || "gpt-4o-mini";
          return {
            apiUrl: `${baseUrl}/chat/completions`,
            apiKey,
            model,
            providerName: config.displayName || config.providerId,
            configId: config.id,
          };
        }
      }
    } catch {
      // Fall through to builtin
    }
  }

  // Default: use builtin Manus LLM
  return {
    apiUrl: resolveBuiltinApiUrl(),
    apiKey: ENV.forgeApiKey || "",
    model: "gemini-2.5-flash",
    providerName: "builtin" as string,
    configId: null as number | null,
  };
}

export async function streamChat(
  systemPrompt: string,
  messages: Array<{ role: string; content: string }>,
  onChunk: (chunk: string) => void,
  onDone: (fullContent: string) => void,
  onError: (error: Error) => void,
  userId?: number | null
) {
  const startTime = Date.now();
  try {
    const llmConfig = await resolveLlmConfig();

    if (!llmConfig.apiKey) {
      throw new Error("API key not configured");
    }

    const payload = {
      model: llmConfig.model,
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      stream: true,
      max_tokens: 2048,
    };

    const response = await fetch(llmConfig.apiUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${llmConfig.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`LLM API error: ${response.status} - ${errorText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response body");

    const decoder = new TextDecoder();
    let fullContent = "";
    let buffer = "";
    // Track <think> block state to filter reasoning tokens from LLM output
    let insideThinkBlock = false;
    // Buffer for accumulating content to handle partial tag boundaries
    let thinkFilterBuffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;
        const data = trimmed.slice(6);
        if (data === "[DONE]") continue;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            fullContent += content;

            // Accumulate content in filter buffer for proper tag boundary handling
            thinkFilterBuffer += content;

            // Process the filter buffer
            let output = "";

            while (thinkFilterBuffer.length > 0) {
              if (insideThinkBlock) {
                // Look for closing </think> tag
                const closeIdx = thinkFilterBuffer.indexOf("</think>");
                if (closeIdx !== -1) {
                  insideThinkBlock = false;
                  thinkFilterBuffer = thinkFilterBuffer.slice(closeIdx + 8);
                } else {
                  // Check if buffer might contain a partial </think> tag at the end
                  const partialClose = "</think>";
                  let hasPartial = false;
                  for (let i = 1; i < partialClose.length; i++) {
                    if (thinkFilterBuffer.endsWith(partialClose.slice(0, i))) {
                      hasPartial = true;
                      break;
                    }
                  }
                  if (hasPartial) {
                    break; // Wait for more data
                  }
                  thinkFilterBuffer = ""; // Discard think content
                  break;
                }
              } else {
                // Look for opening <think> tag
                const openIdx = thinkFilterBuffer.indexOf("<think>");
                if (openIdx !== -1) {
                  output += thinkFilterBuffer.slice(0, openIdx);
                  insideThinkBlock = true;
                  thinkFilterBuffer = thinkFilterBuffer.slice(openIdx + 7);
                } else {
                  // Check if buffer might contain a partial <think> tag at the end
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

            if (output) {
              onChunk(output);
            }
          }
        } catch {
          // Skip malformed JSON chunks
        }
      }
    }

    // Flush any remaining filter buffer content (non-think)
    if (thinkFilterBuffer && !insideThinkBlock) {
      onChunk(thinkFilterBuffer);
    }

    // Strip any remaining <think> tags from the full content before saving
    const cleanedContent = fullContent.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

    // Estimate tokens from content length (rough: 1 token ≈ 1.5 chars for Chinese)
    const inputText = systemPrompt + messages.map(m => m.content).join("");
    const estInputTokens = Math.ceil(inputText.length / 1.5);
    const estOutputTokens = Math.ceil(fullContent.length / 1.5);

    trackUsage({
      configId: llmConfig.configId || null,
      providerName: llmConfig.providerName || "builtin",
      category: "llm",
      model: llmConfig.model,
      caller: "chat",
      userId: userId || null,
      inputTokens: estInputTokens,
      outputTokens: estOutputTokens,
      durationMs: Date.now() - startTime,
      success: true,
    });

    onDone(cleanedContent);
  } catch (error) {
    trackUsage({
      configId: null,
      providerName: "unknown",
      category: "llm",
      model: null,
      caller: "chat",
      userId: userId || null,
      durationMs: Date.now() - startTime,
      success: false,
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    onError(error instanceof Error ? error : new Error(String(error)));
  }
}
