/*
 * 熊 Agent — 领养小熊
 * 选择你的小熊伙伴：8种角色可选（含稀有度标识 + 解锁机制）
 * 接入真实 tRPC API
 */
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ChevronRight, Check, Loader2, Star, Lock, Sparkles } from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import Navbar from "@/components/Navbar";
import { BEAR_IMAGES, BEAR_SKINS, RARITY_CONFIG, checkUnlockStatus, RARITY_UNLOCK_REQUIREMENTS, BEAR_STATE_IMAGES, type BearMoodState } from "@/lib/bearAssets";
import { toast } from "sonner";

type BearType = "grizzly" | "panda" | "polar" | "honey" | "redPanda" | "sun" | "raccoon" | "moon";

const personalities = [
  { id: "teacher" as const, label: "老师型", desc: "严谨认真，循序渐进" },
  { id: "friend" as const, label: "朋友型", desc: "轻松幽默，平等交流" },
  { id: "cool" as const, label: "酷酷型", desc: "简洁有力，直击要点" },
];

export default function Adopt() {
  const [step, setStep] = useState(0);
  const [selectedBear, setSelectedBear] = useState<BearType | null>(null);
  const [selectedPersonality, setSelectedPersonality] = useState<"teacher" | "friend" | "cool" | null>(null);
  const [bearName, setBearName] = useState("");
  const [previewMood, setPreviewMood] = useState<BearMoodState>("happy");
  const [, navigate] = useLocation();
  const { isAuthenticated, loading: authLoading } = useAuth();

  // Check if user already has a bear
  const bearQuery = trpc.bear.mine.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const adoptMutation = trpc.bear.adopt.useMutation({
    onSuccess: () => {
      toast.success("领养成功！你的小熊已经迫不及待想和你学习了！");
      navigate("/chat");
    },
    onError: (err) => {
      if (err.message === "你已经领养了一只小熊") {
        toast.info("你已经有一只小熊了，去和它聊天吧！");
        navigate("/chat");
      } else {
        toast.error(err.message || "领养失败");
      }
    },
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast.error("请先登录");
      navigate("/auth");
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Redirect if already has a bear
  useEffect(() => {
    if (bearQuery.data) {
      toast.info("你已经有一只小熊了！");
      navigate("/chat");
    }
  }, [bearQuery.data, navigate]);

  // Cycle preview mood for selected bear
  useEffect(() => {
    if (!selectedBear || step !== 0) return;
    const moods: BearMoodState[] = ["happy", "studying", "sleeping", "hungry", "playing"];
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % moods.length;
      setPreviewMood(moods[idx]);
    }, 2000);
    return () => clearInterval(interval);
  }, [selectedBear, step]);

  // User's current tier/exp for unlock checking (new users = bronze/0)
  const userTier = "bronze";
  const userExp = 0;

  const canNext =
    (step === 0 && selectedBear) ||
    (step === 1 && selectedPersonality) ||
    (step === 2 && bearName.trim());

  const handleBearSelect = (bearType: BearType) => {
    const skin = BEAR_SKINS.find(b => b.type === bearType);
    if (!skin) return;
    const unlock = checkUnlockStatus(skin.rarity, userTier, userExp);
    if (!unlock.unlocked) {
      toast.error(`${skin.name} 尚未解锁：${unlock.reason}`);
      return;
    }
    setSelectedBear(bearType);
  };

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
    } else {
      if (!selectedBear || !selectedPersonality || !bearName.trim()) return;
      adoptMutation.mutate({
        bearName: bearName.trim(),
        bearType: selectedBear,
        personality: selectedPersonality,
      });
    }
  };

  const stepLabels = ["选择小熊", "设定性格", "取个名字"];
  const selectedBearSkin = BEAR_SKINS.find(b => b.type === selectedBear);
  const selectedBearImage = selectedBearSkin?.image || BEAR_IMAGES.grizzly;

  if (authLoading || bearQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container py-8 max-w-5xl">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
          <h1 className="text-3xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>领养你的学习小熊</h1>
          <p className="text-muted-foreground mt-2">选择一只小熊，它将成为你的专属 AI 学习伙伴</p>
        </motion.div>

        {/* Progress */}
        <div className="flex items-center justify-center gap-2 mb-10">
          {stepLabels.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all"
                style={{
                  background: i <= step ? "oklch(0.52 0.09 55)" : "oklch(0.52 0.09 55 / 0.1)",
                  color: i <= step ? "white" : "oklch(0.60 0.02 55)",
                }}
              >
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-xs hidden sm:inline ${i <= step ? "font-bold" : "text-muted-foreground"}`} style={i <= step ? { color: "oklch(0.42 0.09 55)" } : {}}>
                {s}
              </span>
              {i < stepLabels.length - 1 && (
                <div className="w-8 h-0.5 mx-1" style={{ background: i < step ? "oklch(0.52 0.09 55)" : "oklch(0.52 0.09 55 / 0.15)" }} />
              )}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className="text-xl font-bold text-center mb-6" style={{ color: "oklch(0.30 0.06 55)" }}>选择你的小熊伙伴</h2>

              {/* Selected bear preview with mood states */}
              {selectedBear && selectedBearSkin && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mb-8 p-6 rounded-3xl text-center max-w-md mx-auto"
                  style={{
                    background: `linear-gradient(135deg, ${selectedBearSkin.themeColor}08, ${selectedBearSkin.themeColor}15)`,
                    border: `2px solid ${selectedBearSkin.themeColor}30`,
                  }}
                >
                  <div className="relative w-32 h-32 mx-auto mb-3">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={previewMood}
                        src={BEAR_STATE_IMAGES[selectedBear]?.[previewMood] || selectedBearSkin.image}
                        alt={`${selectedBearSkin.name} - ${previewMood}`}
                        className="w-32 h-32 object-contain"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ duration: 0.3 }}
                      />
                    </AnimatePresence>
                  </div>
                  <p className="text-sm font-bold mb-2" style={{ color: selectedBearSkin.themeColor }}>
                    {selectedBearSkin.name} 的多种形态
                  </p>
                  <div className="flex justify-center gap-2">
                    {(["happy", "studying", "sleeping", "hungry", "playing"] as BearMoodState[]).map((mood) => (
                      <button
                        key={mood}
                        onClick={() => setPreviewMood(mood)}
                        className={`w-10 h-10 rounded-xl overflow-hidden border-2 transition-all ${previewMood === mood ? "scale-110 shadow-md" : "opacity-60 hover:opacity-100"}`}
                        style={{ borderColor: previewMood === mood ? selectedBearSkin.themeColor : "transparent" }}
                      >
                        <img
                          src={BEAR_STATE_IMAGES[selectedBear]?.[mood] || selectedBearSkin.image}
                          alt={mood}
                          className="w-full h-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    <Sparkles className="w-3 h-3 inline mr-1" />
                    {selectedBearSkin.skill}
                  </p>
                </motion.div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {BEAR_SKINS.map((bear) => {
                  const rConfig = RARITY_CONFIG[bear.rarity];
                  const isSelected = selectedBear === bear.type;
                  const unlock = checkUnlockStatus(bear.rarity, userTier, userExp);
                  const isLocked = !unlock.unlocked;

                  return (
                    <motion.div
                      key={bear.type}
                      whileHover={{ scale: isLocked ? 1 : 1.03 }}
                      whileTap={{ scale: isLocked ? 1 : 0.97 }}
                      onClick={() => handleBearSelect(bear.type as BearType)}
                      className={`bear-card p-4 text-center transition-all relative overflow-hidden ${
                        isSelected ? "ring-2 shadow-lg" : ""
                      } ${isLocked ? "cursor-not-allowed" : "cursor-pointer"}`}
                      style={isSelected ? { borderColor: bear.themeColor, boxShadow: `0 0 20px ${bear.themeColor}25` } : {}}
                    >
                      {/* Rarity badge */}
                      <div className="absolute top-2 right-2 z-10">
                        <span
                          className="px-2 py-0.5 rounded-full text-[9px] font-bold text-white"
                          style={{ background: rConfig.color }}
                        >
                          {rConfig.label}
                        </span>
                      </div>

                      {/* Lock overlay */}
                      {isLocked && (
                        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-2xl">
                          <Lock className="w-8 h-8 text-white/80 mb-2" />
                          <p className="text-white/90 text-[10px] font-bold px-3 text-center leading-tight">
                            {RARITY_UNLOCK_REQUIREMENTS[bear.rarity].description}
                          </p>
                        </div>
                      )}

                      <motion.img
                        src={bear.image}
                        alt={bear.name}
                        className={`w-24 h-24 mx-auto mb-3 object-contain ${isLocked ? "grayscale" : ""}`}
                        animate={isSelected ? { y: [0, -8, 0] } : {}}
                        transition={{ duration: 2, repeat: Infinity }}
                      />

                      {/* Rarity stars */}
                      <div className="flex justify-center gap-0.5 mb-1">
                        {Array.from({ length: rConfig.stars }).map((_, i) => (
                          <Star key={i} className="w-2.5 h-2.5 fill-current" style={{ color: rConfig.color }} />
                        ))}
                      </div>

                      <h3 className="font-bold text-sm" style={{ color: "oklch(0.30 0.06 55)" }}>{bear.name}</h3>
                      <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{bear.description}</p>
                      <span
                        className="inline-block mt-2 px-2 py-0.5 rounded-full text-[9px] font-bold"
                        style={{ background: bear.themeColor + "12", color: bear.themeColor }}
                      >
                        {bear.personality}
                      </span>
                    </motion.div>
                  );
                })}
              </div>

              {/* Unlock legend */}
              <div className="mt-6 p-4 rounded-2xl bg-muted/30 max-w-2xl mx-auto">
                <p className="text-xs font-bold text-muted-foreground mb-2">解锁条件说明</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(["common", "rare", "epic", "legendary"] as const).map((r) => {
                    const rc = RARITY_CONFIG[r];
                    const req = RARITY_UNLOCK_REQUIREMENTS[r];
                    return (
                      <div key={r} className="flex items-center gap-2 text-[10px]">
                        <span className="px-1.5 py-0.5 rounded-full text-white font-bold" style={{ background: rc.color, fontSize: "9px" }}>
                          {rc.label}
                        </span>
                        <span className="text-muted-foreground">{req.description}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className="text-xl font-bold text-center mb-6" style={{ color: "oklch(0.30 0.06 55)" }}>设定教学风格</h2>
              <div className="space-y-3 max-w-md mx-auto">
                {personalities.map((p) => (
                  <motion.div
                    key={p.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedPersonality(p.id)}
                    className={`bear-card p-5 cursor-pointer flex items-center gap-4 transition-all ${
                      selectedPersonality === p.id ? "ring-2" : ""
                    }`}
                    style={selectedPersonality === p.id ? { borderColor: "oklch(0.52 0.09 55)", boxShadow: "0 0 20px oklch(0.52 0.09 55 / 0.15)" } : {}}
                  >
                    <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center" style={{ borderColor: "oklch(0.52 0.09 55)" }}>
                      {selectedPersonality === p.id && <div className="w-2.5 h-2.5 rounded-full" style={{ background: "oklch(0.52 0.09 55)" }} />}
                    </div>
                    <div>
                      <h3 className="font-bold" style={{ color: "oklch(0.30 0.06 55)" }}>{p.label}</h3>
                      <p className="text-sm text-muted-foreground">{p.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
              <h2 className="text-xl font-bold text-center mb-6" style={{ color: "oklch(0.30 0.06 55)" }}>给你的小熊取个名字</h2>
              <div className="max-w-sm mx-auto text-center">
                <motion.img
                  src={selectedBearImage}
                  alt="你的小熊"
                  className="w-32 h-32 mx-auto mb-6 object-contain"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                {selectedBearSkin && (
                  <p className="text-sm text-muted-foreground mb-4">
                    你选择了 <strong style={{ color: selectedBearSkin.themeColor }}>{selectedBearSkin.name}</strong>
                    {" "}— {selectedBearSkin.skill}
                  </p>
                )}
                <input
                  type="text"
                  value={bearName}
                  onChange={(e) => setBearName(e.target.value)}
                  placeholder="输入小熊的名字..."
                  className="w-full px-5 py-3 rounded-2xl text-center text-lg font-bold border-2 focus:outline-none transition-all"
                  style={{
                    borderColor: bearName ? "oklch(0.52 0.09 55)" : "oklch(0.52 0.09 55 / 0.2)",
                    background: "oklch(0.52 0.09 55 / 0.04)",
                  }}
                  maxLength={10}
                />
                <p className="text-xs text-muted-foreground mt-2">{bearName.length}/10 个字符</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between items-center mt-10 max-w-md mx-auto">
          {step > 0 ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setStep(step - 1)}
              className="px-5 py-2.5 rounded-full text-sm font-bold text-muted-foreground hover:text-foreground transition"
            >
              上一步
            </motion.button>
          ) : (
            <div />
          )}
          <motion.button
            whileHover={{ scale: canNext ? 1.05 : 1 }}
            whileTap={{ scale: canNext ? 0.95 : 1 }}
            onClick={handleNext}
            disabled={!canNext || adoptMutation.isPending}
            className={`flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-white transition-all ${canNext && !adoptMutation.isPending ? "shadow-lg" : "opacity-40"}`}
            style={{ background: "oklch(0.52 0.09 55)" }}
          >
            {adoptMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : step === 2 ? (
              <><Heart className="w-4 h-4" /> 完成领养</>
            ) : (
              <>下一步 <ChevronRight className="w-4 h-4" /></>
            )}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
