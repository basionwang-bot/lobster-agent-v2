/**
 * 稀有度解锁条件 — 前后端共享
 * 用于后端校验领养资格
 */

export type BearRarity = "common" | "rare" | "epic" | "legendary";

export const BEAR_TYPE_RARITY: Record<string, BearRarity> = {
  grizzly: "common",
  panda: "common",
  polar: "common",
  honey: "rare",
  redPanda: "rare",
  sun: "epic",
  raccoon: "epic",
  moon: "legendary",
};

export const RARITY_UNLOCK_REQUIREMENTS: Record<BearRarity, {
  minTier: string;
  minExp: number;
  description: string;
}> = {
  common: { minTier: "bronze", minExp: 0, description: "新手即可领养" },
  rare: { minTier: "silver", minExp: 100, description: "需达到白银段位（100经验）" },
  epic: { minTier: "gold", minExp: 300, description: "需达到黄金段位（300经验）" },
  legendary: { minTier: "diamond", minExp: 1000, description: "需达到钻石段位（1000经验）" },
};

const TIER_ORDER = ["bronze", "silver", "gold", "platinum", "diamond", "starlight", "king"];

/**
 * 检查用户是否满足领养某种小熊的条件
 * @param bearType 小熊类型
 * @param userTier 用户当前段位
 * @param userExp 用户当前经验值
 * @returns { allowed, reason }
 */
export function checkAdoptionEligibility(
  bearType: string,
  userTier: string = "bronze",
  userExp: number = 0,
): { allowed: boolean; reason: string } {
  const rarity = BEAR_TYPE_RARITY[bearType];
  if (!rarity) return { allowed: false, reason: "未知的小熊类型" };

  const req = RARITY_UNLOCK_REQUIREMENTS[rarity];
  if (req.minExp === 0) return { allowed: true, reason: "可直接领养" };

  const currentTierIndex = TIER_ORDER.indexOf(userTier);
  const requiredTierIndex = TIER_ORDER.indexOf(req.minTier);

  if (currentTierIndex >= requiredTierIndex || userExp >= req.minExp) {
    return { allowed: true, reason: "已解锁" };
  }

  return { allowed: false, reason: req.description };
}
