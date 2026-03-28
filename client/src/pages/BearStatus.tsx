/*
 * 小熊状态 — 电子宠物页面
 * 功能：查看小熊心情/饥饿/精力/清洁度，喂食/玩耍/睡觉/清洁互动
 */
import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart, Zap, Utensils, Sparkles, Moon, Gamepad2, ShowerHead,
  ArrowLeft, Trophy, Star, TrendingUp
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { BEAR_IMAGES, BEAR_TIERS, BEAR_SKINS, BEAR_EMOTIONS, BEAR_STATE_IMAGES, getBearStateImage, type BearMoodState } from "@/lib/bearAssets";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type ActionType = "feed" | "play" | "sleep" | "clean";

const actionConfig: { key: ActionType; label: string; icon: any; color: string; desc: string }[] = [
  { key: "feed", label: "喂食", icon: Utensils, color: "oklch(0.65 0.15 55)", desc: "给小熊准备美味的食物" },
  { key: "play", label: "玩耍", icon: Gamepad2, color: "oklch(0.55 0.15 150)", desc: "和小熊一起做游戏" },
  { key: "sleep", label: "睡觉", icon: Moon, color: "oklch(0.55 0.12 260)", desc: "让小熊好好休息一下" },
  { key: "clean", label: "清洁", icon: ShowerHead, color: "oklch(0.55 0.12 200)", desc: "给小熊洗个澡" },
];

const moodEmojis: Record<string, string> = {
  happy: "😊", studying: "📖", sleeping: "😴", hungry: "🍔",
  playing: "🎮", thinking: "🤔", excited: "🎉", tired: "😪",
};

const moodLabels: Record<string, string> = {
  happy: "开心", studying: "学习中", sleeping: "睡觉中", hungry: "饿了",
  playing: "玩耍中", thinking: "在想事情", excited: "兴奋", tired: "累了",
};

function StatBar({ label, value, icon: Icon, color }: { label: string; value: number; icon: any; color: string }) {
  const getBarColor = (v: number) => {
    if (v >= 70) return "oklch(0.55 0.15 150)";
    if (v >= 40) return "oklch(0.70 0.15 85)";
    return "oklch(0.60 0.20 25)";
  };

  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}15` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-semibold" style={{ color: "oklch(0.40 0.05 55)" }}>{label}</span>
          <span className="text-xs font-mono font-bold" style={{ color: getBarColor(value) }}>{value}</span>
        </div>
        <div className="h-2 rounded-full bg-secondary/50 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${value}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-full rounded-full"
            style={{ background: getBarColor(value) }}
          />
        </div>
      </div>
    </div>
  );
}

export default function BearStatus() {
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const [actionCooldown, setActionCooldown] = useState<Record<string, boolean>>({});
  const [showEffect, setShowEffect] = useState<string | null>(null);

  const bearStatus = trpc.bearMood.getStatus.useQuery(undefined, {
    refetchInterval: 60000,
  });

  const bear = trpc.social.getMyProfile.useQuery();

  const feedMut = trpc.bearMood.feed.useMutation({
    onSuccess: () => { bearStatus.refetch(); triggerEffect("feed"); },
    onError: (err) => toast.error(err.message),
  });
  const playMut = trpc.bearMood.play.useMutation({
    onSuccess: () => { bearStatus.refetch(); triggerEffect("play"); },
    onError: (err) => toast.error(err.message),
  });
  const sleepMut = trpc.bearMood.sleep.useMutation({
    onSuccess: () => { bearStatus.refetch(); triggerEffect("sleep"); },
    onError: (err) => toast.error(err.message),
  });
  const cleanMut = trpc.bearMood.clean.useMutation({
    onSuccess: () => { bearStatus.refetch(); triggerEffect("clean"); },
    onError: (err) => toast.error(err.message),
  });

  const mutations: Record<ActionType, any> = { feed: feedMut, play: playMut, sleep: sleepMut, clean: cleanMut };

  const triggerEffect = (action: string) => {
    setShowEffect(action);
    setActionCooldown(prev => ({ ...prev, [action]: true }));
    setTimeout(() => setShowEffect(null), 1500);
    setTimeout(() => setActionCooldown(prev => ({ ...prev, [action]: false })), 3000);
  };

  const handleAction = (action: ActionType) => {
    if (actionCooldown[action]) return;
    mutations[action].mutate();
  };

  const mood = bearStatus.data;
  const bearProfile = bear.data;
  const bearType = (bearProfile as any)?.bearType || "grizzly";
  const bearName = (bearProfile as any)?.bearName || "小熊";
  const bearTier = (bearProfile as any)?.tier || "bronze";
  const bearExp = (bearProfile as any)?.experience || 0;

  const currentTier = BEAR_TIERS.find(t => t.rank.toLowerCase() === bearTier) || BEAR_TIERS[0];
  const nextTier = BEAR_TIERS[BEAR_TIERS.indexOf(currentTier) + 1];

  // Map mood to BearMoodState for the specific bear type
  const mapMoodToState = (moodStr: string): BearMoodState => {
    switch (moodStr) {
      case "happy":
      case "excited":
        return "happy";
      case "studying":
      case "thinking":
        return "studying";
      case "sleeping":
      case "tired":
        return "sleeping";
      case "hungry":
        return "hungry";
      case "playing":
        return "playing";
      default:
        return "happy";
    }
  };

  // Get the emotion image based on mood AND bear type
  const moodImage = useMemo(() => {
    if (!mood) return BEAR_IMAGES[bearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly;
    const moodState = mapMoodToState(mood.mood);
    return getBearStateImage(bearType, moodState);
  }, [mood?.mood, bearType]);

  // Overall health score
  const healthScore = mood ? Math.round((mood.hunger + mood.energy + mood.happiness + mood.cleanliness) / 4) : 0;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container max-w-lg py-16 text-center">
          <p className="text-muted-foreground">请先登录</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="container max-w-lg py-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate("/")} className="p-1.5 rounded-lg hover:bg-secondary transition">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>小熊状态</h1>
            <p className="text-xs text-muted-foreground">照顾你的电子宠物小熊</p>
          </div>
        </div>

        {bearStatus.isLoading ? (
          <div className="space-y-4">
            <div className="h-64 rounded-3xl bg-white animate-pulse" />
            <div className="h-32 rounded-2xl bg-white animate-pulse" />
          </div>
        ) : !mood ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-[oklch(0.52_0.09_55/0.06)]">
            <img src={BEAR_IMAGES[bearType as keyof typeof BEAR_IMAGES] || BEAR_IMAGES.grizzly} alt="" className="w-24 h-24 mx-auto mb-4 opacity-50" />
            <p className="text-sm font-semibold text-muted-foreground mb-2">你还没有领养小熊</p>
            <Button onClick={() => navigate("/adopt")} className="text-white" style={{ background: "oklch(0.52 0.09 55)" }}>
              <Heart className="w-4 h-4 mr-1" /> 去领养
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Bear Card */}
            <div className="relative bg-white rounded-3xl border border-[oklch(0.52_0.09_55/0.06)] overflow-hidden">
              {/* Gradient background */}
              <div className="absolute inset-0 opacity-5" style={{
                background: `radial-gradient(circle at 50% 30%, ${currentTier.color}, transparent 70%)`
              }} />

              <div className="relative p-6 text-center">
                {/* Mood emoji */}
                <div className="absolute top-4 right-4 text-2xl">
                  {moodEmojis[mood.mood] || "😊"}
                </div>

                {/* Bear image with animation */}
                <div className="relative inline-block mb-4">
                  <motion.div
                    animate={
                      showEffect === "feed" ? { scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] } :
                      showEffect === "play" ? { y: [0, -20, 0], rotate: [0, 10, -10, 0] } :
                      showEffect === "sleep" ? { scale: [1, 0.95, 1], opacity: [1, 0.7, 1] } :
                      showEffect === "clean" ? { rotate: [0, -5, 5, -5, 0] } :
                      { y: [0, -5, 0] }
                    }
                    transition={
                      showEffect ? { duration: 0.6 } : { duration: 3, repeat: Infinity, ease: "easeInOut" }
                    }
                  >
                    <img
                      src={moodImage}
                      alt={bearName}
                      className="w-32 h-32 object-contain drop-shadow-lg"
                    />
                  </motion.div>

                  {/* Action effect overlay */}
                  <AnimatePresence>
                    {showEffect && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.5 }}
                        className="absolute inset-0 flex items-center justify-center"
                      >
                        <span className="text-4xl">
                          {showEffect === "feed" ? "🍖" : showEffect === "play" ? "⭐" : showEffect === "sleep" ? "💤" : "✨"}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Health ring */}
                  <div className="absolute -bottom-1 -right-1 w-10 h-10 rounded-full bg-white shadow-md flex items-center justify-center">
                    <span className="text-xs font-black" style={{
                      color: healthScore >= 70 ? "oklch(0.55 0.15 150)" : healthScore >= 40 ? "oklch(0.70 0.15 85)" : "oklch(0.60 0.20 25)"
                    }}>
                      {healthScore}
                    </span>
                  </div>
                </div>

                {/* Bear info */}
                <h2 className="text-lg font-black mb-0.5" style={{ color: "oklch(0.30 0.06 55)" }}>
                  {bearName}
                </h2>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{
                    background: `${currentTier.color}15`,
                    color: currentTier.color,
                  }}>
                    <Trophy className="w-3 h-3 inline mr-0.5" />
                    {currentTier.name} · {currentTier.rank}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {moodLabels[mood.mood] || "开心"} · 综合状态 {healthScore}%
                </p>

                {/* EXP bar */}
                {nextTier && (
                  <div className="mt-3 px-4">
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                      <span className="flex items-center gap-0.5">
                        <Star className="w-3 h-3" /> EXP {bearExp}
                      </span>
                      <span>下一级: {nextTier.minExp}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-secondary/50 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(((bearExp - currentTier.minExp) / (nextTier.minExp - currentTier.minExp)) * 100, 100)}%` }}
                        className="h-full rounded-full"
                        style={{ background: currentTier.color }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.06)] p-4 space-y-3">
              <h3 className="text-xs font-bold text-muted-foreground mb-2">状态面板</h3>
              <StatBar label="饱食度" value={mood.hunger} icon={Utensils} color="oklch(0.65 0.15 55)" />
              <StatBar label="精力值" value={mood.energy} icon={Zap} color="oklch(0.55 0.15 260)" />
              <StatBar label="快乐值" value={mood.happiness} icon={Heart} color="oklch(0.60 0.20 15)" />
              <StatBar label="清洁度" value={mood.cleanliness} icon={Sparkles} color="oklch(0.55 0.12 200)" />
            </div>

            {/* Actions */}
            <div className="grid grid-cols-2 gap-2.5">
              {actionConfig.map(action => {
                const Icon = action.icon;
                const isCooling = actionCooldown[action.key];
                const isPending = mutations[action.key].isPending;
                return (
                  <motion.button
                    key={action.key}
                    whileHover={{ scale: isCooling ? 1 : 1.02 }}
                    whileTap={{ scale: isCooling ? 1 : 0.97 }}
                    onClick={() => handleAction(action.key)}
                    disabled={isCooling || isPending}
                    className={`p-4 rounded-2xl bg-white border border-[oklch(0.52_0.09_55/0.06)] text-left transition-all ${
                      isCooling ? "opacity-50 cursor-not-allowed" : "hover:shadow-md hover:border-[oklch(0.52_0.09_55/0.12)]"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-2" style={{ background: `${action.color}12` }}>
                      <Icon className="w-5 h-5" style={{ color: action.color }} />
                    </div>
                    <p className="text-sm font-bold" style={{ color: "oklch(0.30 0.06 55)" }}>{action.label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{action.desc}</p>
                  </motion.button>
                );
              })}
            </div>

            {/* Emotion gallery */}
            <div className="bg-white rounded-2xl border border-[oklch(0.52_0.09_55/0.06)] p-4">
              <h3 className="text-xs font-bold text-muted-foreground mb-3">{bearName}的表情图鉴</h3>
              <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-hide">
                {(["happy", "studying", "sleeping", "hungry", "playing"] as BearMoodState[]).map(state => {
                  const stateLabels: Record<BearMoodState, { label: string; emoji: string }> = {
                    happy: { label: "开心", emoji: "😊" },
                    studying: { label: "学习", emoji: "📖" },
                    sleeping: { label: "睡觉", emoji: "😴" },
                    hungry: { label: "饥饿", emoji: "🍔" },
                    playing: { label: "玩耍", emoji: "🎮" },
                  };
                  const currentMoodState = mapMoodToState(mood.mood);
                  const isActive = currentMoodState === state;
                  const stateImage = getBearStateImage(bearType, state);
                  return (
                    <div key={state} className="shrink-0 text-center">
                      <div className={`w-14 h-14 rounded-xl overflow-hidden mb-1 border-2 transition-all ${
                        isActive
                          ? "border-[oklch(0.52_0.09_55)] shadow-md"
                          : "border-transparent opacity-60"
                      }`}>
                        <img src={stateImage} alt={stateLabels[state].label} className="w-full h-full object-contain p-1" />
                      </div>
                      <span className="text-[10px] font-semibold" style={{ color: "oklch(0.40 0.05 55)" }}>
                        {stateLabels[state].emoji} {stateLabels[state].label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tips */}
            <div className="bg-[oklch(0.52_0.09_55/0.04)] rounded-2xl p-4">
              <h3 className="text-xs font-bold mb-2" style={{ color: "oklch(0.52 0.09 55)" }}>小贴士</h3>
              <ul className="space-y-1.5 text-xs text-muted-foreground">
                <li>· 小熊的状态会随时间自然衰减，记得经常来看看</li>
                <li>· 和小熊聊天学习可以获得经验值，帮助小熊升级</li>
                <li>· 保持各项数值在 70 以上，小熊会更开心</li>
                <li>· 当某项数值低于 20 时，小熊的心情会变差</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
