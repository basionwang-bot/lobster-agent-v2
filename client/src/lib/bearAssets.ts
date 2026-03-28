/*
 * 熊 Agent 资源库 — 所有图片、段位、情绪、皮肤配置
 * 设计风格：圆润Q版探险家熊，戴探险帽+绿色书包，原创设计避免侵权
 * v3: 新增多形态图片映射、稀有度解锁机制
 */

export const BEAR_IMAGES = {
  // 三只初始主角（原创设计）
  grizzly: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-original-grizzly_e1f9952c.png",
  panda: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-original-panda_49fa199d.png",
  polar: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-original-polar_c10041d3.png",
  group: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-original-group_c3b5a5d7.png",
  groupAll8: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-group-all8-emJ7zCsEWwkXHGGqWyt7UQ.webp",

  // 五只新角色
  honey: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-honey-HxCo9ThaeZ78GmW2zryYFX.webp",
  redPanda: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-red-panda-Bi4ChWFGnqrE8PzzYnkwwb.webp",
  sun: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-sun-AQWiMdaKjPgDoCWP9mS9UE.webp",
  raccoon: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-raccoon-9HJNTE7q4M8N6uwLadWPoc.webp",
  moon: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-moon-3UC9KsEkGPfVd2noM9Mbm8.webp",

  // 背景（全新场景）
  heroBg: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/hero-forest-v2_2c75b0be.png",
  chatBg: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/chat-bg-v2_d8964945.png",
  dashboardBg: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/dashboard-bg_41e245ee.png",
  squareBg: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/square-bg_2336c5fa.png",
  adoptBg: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/adopt-bg_b5a1e544.png",

  // 7个段位熊（完整进化序列）
  bronzeTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-bronze-bear_b4ee87e6.png",
  silverTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-silver-bear_8d421daa.png",
  goldTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-gold-bear_10149f28.png",
  platinumTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-platinum-bear_f94e4747.png",
  diamondTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-diamond-bear_25eb9f23.png",
  starlightTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-starlight-bear_b5c70c45.png",
  kingTier: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/tier-king-bear_94a2b121.png",

  // 情绪状态（5种 - 通用）
  happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/emotion-happy-bear_71ffc50f.png",
  thinking: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/emotion-thinking-bear_912fe46c.png",
  tired: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/emotion-tired-bear_abeb8d80.png",
  levelUp: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/emotion-levelup-bear_cba43b18.png",
  studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/emotion-studying-bear_58ab8f78.png",
};

// ==================== 多形态图片映射 ====================

export type BearMoodState = "happy" | "studying" | "sleeping" | "hungry" | "playing";

/**
 * 每种小熊的5种形态图片
 * key: bearType, value: { mood: imageUrl }
 */
export const BEAR_STATE_IMAGES: Record<string, Record<BearMoodState, string>> = {
  grizzly: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-grizzly-happy-66JwmDPdHRzAm8ck6CjtWr.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-grizzly-studying-8hJc8rTSZYwc7FwvRMY2DE.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-grizzly-sleeping-aKbJDYpiYhNpTTWhXDhCae.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-grizzly-hungry-P5bggCQWsmn6hZSig7sCkT.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-grizzly-playing-mmUeuqdESYvwMRZEV2Epep.webp",
  },
  panda: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-panda-happy-SBauhjUKXtAaam4TuHYp2Q.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-panda-studying-MjHHwLskf8pkLYqc3MceSG.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-panda-sleeping-XFfUVm8f2HBpbUA5SHnCux.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-panda-hungry-JCXDYuKq48aDhxBPwTS3cD.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-panda-playing-i3tXgBj4PwgAz6hfMB7ft2.webp",
  },
  polar: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-polar-happy-Z8JmwqWuJSNX9D5waAVoug.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-polar-studying-C2n6gviG4DJTWaYMiUjmdj.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-polar-sleeping-8tzqYEhZvNfec3DEZSCi7n.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-polar-hungry-6LEJ7gy4RNy9xKoSkQYMk3.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-polar-playing-Tcnt2n27d36KdCpN745Zya.webp",
  },
  honey: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-honey-happy-V7ZD3iAeCAbPyZUSAP5Sy7.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-honey-studying-mpreeANr4NwrJXk2ZE2swX.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-honey-sleeping-2w7r4mJ7sx7w4TjxaqyfxT.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-honey-hungry-i5BA2LyTE7sWTpRp55SVzU.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-honey-playing-mmEhrEWQohaY6nKX8Lodcx.webp",
  },
  redPanda: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-redpanda-happy-73p24af86qhccsWrkNmFe5.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-redpanda-studying-E3ZhYkYG2sng6AiiqFmrGP.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-redpanda-sleeping-jrtpZVmMEhexjzp5b896GK.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-redpanda-hungry-4tAiRdyHEYcAdxwNHktTSW.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-redpanda-playing-ioQwxz7dP3MgN3CXwqoM6r.webp",
  },
  sun: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-sun-happy-gpovqHQNoMeYKrNyow9af3.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-sun-studying-D5zLJEoJq7Wwiy9Fz2sVrp.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-sun-sleeping-KLyNFqR9CDq5CZbQZArMAL.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-sun-hungry-UzxW4ZCkUsATmnNaNvkDsG.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-sun-playing-U5tpFzTi6XjJfqLyENZh2t.webp",
  },
  raccoon: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-raccoon-happy-JnuGRAjLmpgYV9ZcGcDLmM.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-raccoon-studying-cDzNFL9mKNfCMR96kt3WXE.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-raccoon-sleeping-jE46FhCTjVMwMqoBPtq3qG.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-raccoon-hungry-Dg4MwGrPZSGXzjdVvCdbHX.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-raccoon-playing-7kT8wa3PdwL6QBThhNneJ8.webp",
  },
  moon: {
    happy: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-moon-happy-99EkXRhQZNdhBHhVDjfote.webp",
    studying: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-moon-studying-5pZ5FhiZhfsFKJeHzwcEPv.webp",
    sleeping: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-moon-sleeping-mSCquVyoHXrahtSAzx292r.webp",
    hungry: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-moon-hungry-No9bqWGnsSL4hDLQevwYaj.webp",
    playing: "https://d2xsxph8kpxj0f.cloudfront.net/310519663363113146/4byKXnSfmNJ8D24Qt3bNEe/bear-moon-playing-573Z9q2JQcTnjCzKSkhB9g.webp",
  },
};

/** 情绪状态的中文标签 */
export const MOOD_LABELS: Record<BearMoodState, { label: string; emoji: string; description: string }> = {
  happy: { label: "开心", emoji: "😊", description: "心情愉悦，学习效率 UP" },
  studying: { label: "学习中", emoji: "📖", description: "正在认真学习知识" },
  sleeping: { label: "睡觉", emoji: "😴", description: "小熊在休息，恢复精力中" },
  hungry: { label: "饥饿", emoji: "🍔", description: "肚子咕咕叫，需要补充能量" },
  playing: { label: "玩耍", emoji: "🎮", description: "放松心情，劳逸结合" },
};

// ==================== 段位配置 ====================

export interface BearTier {
  name: string;
  rank: string;
  color: string;
  bgColor: string;
  image: string;
  minExp: number;
  description: string;
  /** 段位对应的 DB tier 值 */
  tierKey: string;
}

export const BEAR_TIERS: BearTier[] = [
  { name: "小熊崽", rank: "青铜", color: "#CD7F32", bgColor: "#FFF0DB", image: BEAR_IMAGES.bronzeTier, minExp: 0, description: "刚刚开始学习之旅的小可爱，戴着奶嘴的萌新", tierKey: "bronze" },
  { name: "学徒熊", rank: "白银", color: "#8B9DAF", bgColor: "#F0F4F8", image: BEAR_IMAGES.silverTier, minExp: 100, description: "穿上蓝色小马甲，拿起笔记本认真学习", tierKey: "silver" },
  { name: "学者熊", rank: "黄金", color: "#D4A017", bgColor: "#FFFBE6", image: BEAR_IMAGES.goldTier, minExp: 300, description: "戴上学士帽，披上金色披风，知识发光", tierKey: "gold" },
  { name: "研究熊", rank: "铂金", color: "#4ECDC4", bgColor: "#E8FFF9", image: BEAR_IMAGES.platinumTier, minExp: 600, description: "穿上实验服，戴上眼镜，像科学家一样探索", tierKey: "platinum" },
  { name: "魔法熊", rank: "钻石", color: "#5B9BD5", bgColor: "#EBF5FF", image: BEAR_IMAGES.diamondTier, minExp: 1000, description: "披上钻石法袍，手持魔杖，知识就是魔法", tierKey: "diamond" },
  { name: "星辰熊", rank: "星耀", color: "#9B59B6", bgColor: "#F5EEFF", image: BEAR_IMAGES.starlightTier, minExp: 1500, description: "身披星辰紫袍，手持星图，融会贯通", tierKey: "starlight" },
  { name: "王者熊", rank: "王者", color: "#E74C3C", bgColor: "#FFF0EE", image: BEAR_IMAGES.kingTier, minExp: 2000, description: "身穿龙袍，头戴皇冠，知识的最终王者", tierKey: "king" },
];

// ==================== 稀有度解锁机制 ====================

export type BearRarity = "common" | "rare" | "epic" | "legendary";

/** 稀有度配置 */
export const RARITY_CONFIG = {
  common: { label: "普通", color: "#8B9DAF", bgColor: "#F0F4F8", borderColor: "#C8D6E5", stars: 1 },
  rare: { label: "稀有", color: "#3498DB", bgColor: "#EBF5FF", borderColor: "#85C1E9", stars: 2 },
  epic: { label: "史诗", color: "#9B59B6", bgColor: "#F5EEFF", borderColor: "#BB8FCE", stars: 3 },
  legendary: { label: "传说", color: "#F39C12", bgColor: "#FFF8E1", borderColor: "#F7DC6F", stars: 4 },
} as const;

/**
 * 稀有度解锁条件
 * - common: 无条件，新用户可直接领养
 * - rare: 需要白银段位（100 exp）或以上
 * - epic: 需要黄金段位（300 exp）或以上
 * - legendary: 需要钻石段位（1000 exp）或以上
 */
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

/** 段位优先级，用于比较 */
const TIER_ORDER = ["bronze", "silver", "gold", "platinum", "diamond", "starlight", "king"];

/**
 * 检查用户是否满足领养某稀有度小熊的条件
 * @param rarity 小熊稀有度
 * @param userTier 用户当前段位（如 "bronze"）
 * @param userExp 用户当前经验值
 * @returns { unlocked, reason }
 */
export function checkUnlockStatus(
  rarity: BearRarity,
  userTier?: string,
  userExp?: number,
): { unlocked: boolean; reason: string } {
  const req = RARITY_UNLOCK_REQUIREMENTS[rarity];
  if (!req || req.minExp === 0) return { unlocked: true, reason: "可直接领养" };

  const currentTierIndex = TIER_ORDER.indexOf(userTier || "bronze");
  const requiredTierIndex = TIER_ORDER.indexOf(req.minTier);
  const exp = userExp ?? 0;

  if (currentTierIndex >= requiredTierIndex || exp >= req.minExp) {
    return { unlocked: true, reason: "已解锁" };
  }

  return { unlocked: false, reason: req.description };
}

// ==================== 小熊皮肤配置 ====================

export interface BearSkin {
  name: string;
  type: string;
  image: string;
  description: string;
  personality: string;
  rarity: BearRarity;
  skill: string;
  themeColor: string;
}

export const BEAR_SKINS: BearSkin[] = [
  // ── 初始三只（common）──────────────────────────────
  {
    name: "可可",
    type: "grizzly",
    image: BEAR_IMAGES.grizzly,
    description: "热情活泼的棕熊探险家，背着绿色书包去冒险",
    personality: "热情型",
    rarity: "common",
    skill: "探险加成：户外知识学习效率 +10%",
    themeColor: "#CD7F32",
  },
  {
    name: "圆圆",
    type: "panda",
    image: BEAR_IMAGES.panda,
    description: "爱看书的熊猫学霸，戴着红色围巾超可爱",
    personality: "学霸型",
    rarity: "common",
    skill: "书虫光环：阅读类任务经验 +10%",
    themeColor: "#2D2D2D",
  },
  {
    name: "冰冰",
    type: "polar",
    image: BEAR_IMAGES.polar,
    description: "酷酷的北极熊，戴着蓝色飞行员眼镜",
    personality: "冷酷型",
    rarity: "common",
    skill: "冰霜专注：连续学习不掉专注度",
    themeColor: "#78B4D0",
  },

  // ── 新角色（rare / epic / legendary）──────────────
  {
    name: "蜜蜜",
    type: "honey",
    image: BEAR_IMAGES.honey,
    description: "金色蜜糖熊，戴着蜂巢帽，手持蜂蜜棒，甜甜的笑容能治愈一切",
    personality: "治愈型",
    rarity: "rare",
    skill: "蜜糖治愈：疲劳恢复速度 +20%",
    themeColor: "#F5A623",
  },
  {
    name: "小红",
    type: "redPanda",
    image: BEAR_IMAGES.redPanda,
    description: "戴着贝雷帽的小画家，穿着沾满颜料的画衣，灵感无限",
    personality: "艺术型",
    rarity: "rare",
    skill: "灵感迸发：创意类任务经验 +15%",
    themeColor: "#D4511E",
  },
  {
    name: "阳阳",
    type: "sun",
    image: BEAR_IMAGES.sun,
    description: "戴墨镜穿花衬衫的马来熊，胸前金色月牙标记，永远充满活力",
    personality: "阳光型",
    rarity: "epic",
    skill: "阳光普照：所有好友获得心情加成",
    themeColor: "#2C3E50",
  },
  {
    name: "探探",
    type: "raccoon",
    image: BEAR_IMAGES.raccoon,
    description: "穿着侦探风衣的小浣熊，手持放大镜，没有他找不到的答案",
    personality: "侦探型",
    rarity: "epic",
    skill: "线索追踪：解题正确率 +15%",
    themeColor: "#7F8C8D",
  },
  {
    name: "月月",
    type: "moon",
    image: BEAR_IMAGES.moon,
    description: "身披星空斗篷的月熊巫师，胸前新月标记闪烁，掌握神秘的知识魔法",
    personality: "神秘型",
    rarity: "legendary",
    skill: "星辰魔法：所有经验获取 +25%",
    themeColor: "#2C3E6B",
  },
];

// ==================== 工具函数 ====================

/**
 * 根据小熊类型和当前心情获取对应的形态图片
 * @param bearType 小熊类型 (grizzly, panda, etc.)
 * @param mood 当前心情状态
 * @returns 对应的图片 URL，如果没有找到则返回默认图片
 */
export function getBearStateImage(bearType: string, mood: BearMoodState): string {
  const states = BEAR_STATE_IMAGES[bearType];
  if (states && states[mood]) return states[mood];
  // fallback: 返回默认头像
  const skin = BEAR_SKINS.find(s => s.type === bearType);
  return skin?.image || BEAR_IMAGES.grizzly;
}

/**
 * 根据数据库的 emotion 字段映射到 BearMoodState
 * DB emotion: happy | thinking | tired | levelup | studying
 * UI mood: happy | studying | sleeping | hungry | playing
 */
export function emotionToMood(emotion: string): BearMoodState {
  switch (emotion) {
    case "happy": return "happy";
    case "studying": return "studying";
    case "tired": return "sleeping";
    case "thinking": return "studying";
    case "levelup": return "playing";
    default: return "happy";
  }
}

/**
 * 获取小熊皮肤信息
 */
/**
 * 根据小熊类型获取默认头像图片（支持全部8种类型）
 * 这是所有页面获取小熊头像的统一入口
 */
export function getBearAvatar(bearType: string): string {
  const key = bearType as keyof typeof BEAR_IMAGES;
  if (BEAR_IMAGES[key]) return BEAR_IMAGES[key];
  const skin = BEAR_SKINS.find(s => s.type === bearType);
  return skin?.image || BEAR_IMAGES.grizzly;
}

export function getBearSkin(bearType: string): BearSkin | undefined {
  return BEAR_SKINS.find(s => s.type === bearType);
}

/**
 * 获取段位信息
 */
export function getTierInfo(tierKey: string): BearTier | undefined {
  return BEAR_TIERS.find(t => t.tierKey === tierKey);
}

/**
 * 根据经验值获取当前段位
 */
export function getTierByExp(exp: number): BearTier {
  for (let i = BEAR_TIERS.length - 1; i >= 0; i--) {
    if (exp >= BEAR_TIERS[i].minExp) return BEAR_TIERS[i];
  }
  return BEAR_TIERS[0];
}

export interface BearEmotion {
  name: string;
  emoji: string;
  image: string;
  trigger: string;
}

export const BEAR_EMOTIONS: BearEmotion[] = [
  { name: "开心", emoji: "😊", image: BEAR_IMAGES.happy, trigger: "完成学习任务或答对题目" },
  { name: "思考", emoji: "🤔", image: BEAR_IMAGES.thinking, trigger: "遇到难题或正在分析问题" },
  { name: "疲劳", emoji: "😴", image: BEAR_IMAGES.tired, trigger: "学习时间过长需要休息" },
  { name: "升级", emoji: "🎉", image: BEAR_IMAGES.levelUp, trigger: "经验值达到升级门槛" },
  { name: "专注", emoji: "📖", image: BEAR_IMAGES.studying, trigger: "正在认真阅读和学习中" },
];
