/**
 * 小熊兑换页面
 * 已有小熊的用户可以查看并兑换新小熊（需满足稀有度条件）
 */
import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeftRight, Lock, Star, Sparkles, ChevronRight, Check,
  Loader2, AlertTriangle, ArrowLeft, Info,
} from "lucide-react";
import { useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import {
  BEAR_SKINS, RARITY_CONFIG, RARITY_UNLOCK_REQUIREMENTS,
  checkUnlockStatus, getBearStateImage, BEAR_STATE_IMAGES,
  BEAR_TIERS, type BearMoodState, type BearRarity,
} from "@/lib/bearAssets";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";

type BearType = "grizzly" | "panda" | "polar" | "honey" | "redPanda" | "sun" | "raccoon" | "moon";

const TIER_INDEX: Record<string, number> = {
  bronze: 0, silver: 1, gold: 2, platinum: 3, diamond: 4, starlight: 5, king: 6,
};

export default function BearExchange() {
  const [, navigate] = useLocation();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [selectedBear, setSelectedBear] = useState<BearType | null>(null);
  const [previewMood, setPreviewMood] = useState<BearMoodState>("happy");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [step, setStep] = useState<"browse" | "confirm" | "naming">("browse");
  const [newName, setNewName] = useState("");

  const bearQuery = trpc.bear.mine.useQuery(undefined, {
    enabled: isAuthenticated,
    retry: false,
  });

  const exchangeMutation = trpc.bear.exchange.useMutation({
    onSuccess: () => {
      toast.success("兑换成功！你的新小熊已经就位了！");
      bearQuery.refetch();
      setStep("browse");
      setSelectedBear(null);
      setNewName("");
    },
    onError: (err: { message?: string }) => {
      toast.error(err.message || "兑换失败");
    },
  });

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/auth");
    }
  }, [authLoading, isAuthenticated, navigate]);

  // Redirect if no bear yet → go adopt first
  useEffect(() => {
    if (!authLoading && isAuthenticated && bearQuery.isFetched && !bearQuery.data) {
      navigate("/adopt");
    }
  }, [authLoading, isAuthenticated, bearQuery.isFetched, bearQuery.data, navigate]);

  const bear = bearQuery.data;
  const currentSkin = bear ? BEAR_SKINS.find(s => s.type === bear.bearType) : null;
  const tierIdx = bear ? (TIER_INDEX[bear.tier] ?? 0) : 0;
  const tier = BEAR_TIERS[tierIdx];

  // Cycle preview mood
  useEffect(() => {
    if (!selectedBear) return;
    const moods: BearMoodState[] = ["happy", "studying", "sleeping", "hungry", "playing"];
    let idx = 0;
    const interval = setInterval(() => {
      idx = (idx + 1) % moods.length;
      setPreviewMood(moods[idx]);
    }, 2000);
    return () => clearInterval(interval);
  }, [selectedBear]);

  const handleBearSelect = (bearType: BearType) => {
    if (!bear) return;
    // Can't exchange for same type
    if (bearType === bear.bearType) {
      toast.info("这就是你当前的小熊哦！");
      return;
    }
    const skin = BEAR_SKINS.find(b => b.type === bearType);
    if (!skin) return;
    const unlock = checkUnlockStatus(skin.rarity, bear.tier, bear.experience);
    if (!unlock.unlocked) {
      toast.error(`${skin.name} 尚未解锁：${unlock.reason}`);
      return;
    }
    setSelectedBear(bearType);
    setPreviewMood("happy");
  };

  const handleStartExchange = () => {
    if (!selectedBear) return;
    setStep("naming");
  };

  const handleConfirmExchange = () => {
    if (!selectedBear || !newName.trim()) return;
    setConfirmOpen(true);
  };

  const handleFinalExchange = () => {
    if (!selectedBear || !newName.trim()) return;
    exchangeMutation.mutate({
      newBearType: selectedBear,
      newBearName: newName.trim(),
    });
    setConfirmOpen(false);
  };

  // Available bears (exclude current)
  const availableBears = useMemo(() => {
    return BEAR_SKINS.map(skin => {
      const isCurrent = bear?.bearType === skin.type;
      const unlock = checkUnlockStatus(skin.rarity, bear?.tier, bear?.experience);
      return { ...skin, isCurrent, isLocked: !unlock.unlocked, unlockReason: unlock.reason };
    });
  }, [bear]);

  if (authLoading || bearQuery.isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: "oklch(0.52 0.09 55)" }} />
      </div>
    );
  }

  if (!bear || !currentSkin) return null;

  const selectedSkin = selectedBear ? BEAR_SKINS.find(s => s.type === selectedBear) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <div className="container py-8 max-w-5xl">
        {/* Back button */}
        <button
          onClick={() => navigate("/square")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> 返回广场
        </button>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="text-3xl font-black" style={{ color: "oklch(0.30 0.06 55)" }}>
            <ArrowLeftRight className="w-7 h-7 inline mr-2" style={{ color: "oklch(0.52 0.09 55)" }} />
            小熊兑换站
          </h1>
          <p className="text-muted-foreground mt-2">
            用你的成长经验兑换新的小熊伙伴，段位和经验值将保留
          </p>
        </motion.div>

        {/* Current Bear Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bear-card p-6 mb-8 max-w-2xl mx-auto"
        >
          <h2 className="text-sm font-bold text-muted-foreground mb-4 flex items-center gap-2">
            <Info className="w-4 h-4" /> 当前小熊
          </h2>
          <div className="flex items-center gap-5">
            <div className="relative">
              <motion.img
                src={getBearStateImage(bear.bearType, "happy")}
                alt={bear.bearName}
                className="w-24 h-24 object-contain"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
              />
              {currentSkin && (
                <span
                  className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold text-white"
                  style={{ background: RARITY_CONFIG[currentSkin.rarity].color }}
                >
                  {RARITY_CONFIG[currentSkin.rarity].label}
                </span>
              )}
            </div>
            <div className="flex-1">
              <h3 className="font-black text-xl" style={{ color: "oklch(0.30 0.06 55)" }}>{bear.bearName}</h3>
              <p className="text-sm text-muted-foreground">{currentSkin?.description}</p>
              <div className="flex items-center gap-3 mt-2">
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-bold"
                  style={{ background: tier.bgColor, color: tier.color }}
                >
                  {tier.rank}
                </span>
                <span className="text-xs text-muted-foreground">Lv.{bear.level}</span>
                <span className="text-xs font-mono" style={{ color: "oklch(0.52 0.09 55)" }}>{bear.experience} EXP</span>
              </div>
            </div>
          </div>
        </motion.div>

        {step === "browse" && (
          <>
            {/* Exchange Preview */}
            {selectedBear && selectedSkin && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="max-w-2xl mx-auto mb-8"
              >
                <div
                  className="bear-card p-6 relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${selectedSkin.themeColor}08, ${selectedSkin.themeColor}18)`,
                    border: `2px solid ${selectedSkin.themeColor}30`,
                  }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-sm" style={{ color: selectedSkin.themeColor }}>
                      <Sparkles className="w-4 h-4 inline mr-1" />
                      兑换预览：{selectedSkin.name}
                    </h3>
                    <span
                      className="px-2 py-0.5 rounded-full text-[9px] font-bold text-white"
                      style={{ background: RARITY_CONFIG[selectedSkin.rarity].color }}
                    >
                      {RARITY_CONFIG[selectedSkin.rarity].label}
                    </span>
                  </div>

                  <div className="flex items-center gap-6">
                    {/* Current → New animation */}
                    <div className="flex items-center gap-3">
                      <div className="text-center">
                        <img
                          src={getBearStateImage(bear.bearType, "happy")}
                          alt={bear.bearName}
                          className="w-16 h-16 object-contain opacity-50"
                        />
                        <p className="text-[10px] text-muted-foreground mt-1">{bear.bearName}</p>
                      </div>
                      <motion.div
                        animate={{ x: [0, 5, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      >
                        <ArrowLeftRight className="w-5 h-5 text-muted-foreground" />
                      </motion.div>
                      <div className="text-center">
                        <div className="relative w-20 h-20">
                          <AnimatePresence mode="wait">
                            <motion.img
                              key={previewMood}
                              src={BEAR_STATE_IMAGES[selectedBear]?.[previewMood] || selectedSkin.image}
                              alt={selectedSkin.name}
                              className="w-20 h-20 object-contain"
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              transition={{ duration: 0.3 }}
                            />
                          </AnimatePresence>
                        </div>
                        <p className="text-[10px] font-bold mt-1" style={{ color: selectedSkin.themeColor }}>
                          {selectedSkin.name}
                        </p>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="flex-1">
                      <p className="text-sm text-muted-foreground mb-2">{selectedSkin.description}</p>
                      <p className="text-xs" style={{ color: selectedSkin.themeColor }}>
                        <Sparkles className="w-3 h-3 inline mr-1" />
                        {selectedSkin.skill}
                      </p>

                      {/* Mood preview thumbnails */}
                      <div className="flex gap-1.5 mt-3">
                        {(["happy", "studying", "sleeping", "hungry", "playing"] as BearMoodState[]).map((mood) => (
                          <button
                            key={mood}
                            onClick={() => setPreviewMood(mood)}
                            className={`w-8 h-8 rounded-lg overflow-hidden border-2 transition-all ${
                              previewMood === mood ? "scale-110 shadow-sm" : "opacity-50 hover:opacity-100"
                            }`}
                            style={{ borderColor: previewMood === mood ? selectedSkin.themeColor : "transparent" }}
                          >
                            <img
                              src={BEAR_STATE_IMAGES[selectedBear]?.[mood] || selectedSkin.image}
                              alt={mood}
                              className="w-full h-full object-contain"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Exchange info */}
                  <div className="mt-4 pt-4 border-t border-dashed" style={{ borderColor: `${selectedSkin.themeColor}20` }}>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-green-500" />
                      <span>段位和经验值将保留（{tier.rank} · {bear.experience} EXP）</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      <span>兑换后当前小熊 <strong>{bear.bearName}</strong> 将被替换，需要重新取名</span>
                    </div>
                  </div>

                  <Button
                    className="w-full mt-4 font-bold rounded-xl"
                    style={{ background: selectedSkin.themeColor }}
                    onClick={handleStartExchange}
                  >
                    <ArrowLeftRight className="w-4 h-4 mr-2" />
                    兑换 {selectedSkin.name}
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Bear Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {availableBears.map((skin) => {
                const rConfig = RARITY_CONFIG[skin.rarity];
                const isSelected = selectedBear === skin.type;

                return (
                  <motion.div
                    key={skin.type}
                    whileHover={{ scale: skin.isLocked ? 1 : 1.03 }}
                    whileTap={{ scale: skin.isLocked ? 1 : 0.97 }}
                    onClick={() => handleBearSelect(skin.type as BearType)}
                    className={`bear-card p-4 text-center transition-all relative overflow-hidden ${
                      isSelected ? "ring-2 shadow-lg" : ""
                    } ${skin.isLocked ? "cursor-not-allowed" : skin.isCurrent ? "cursor-default" : "cursor-pointer"}`}
                    style={isSelected ? { borderColor: skin.themeColor, boxShadow: `0 0 20px ${skin.themeColor}25` } : {}}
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

                    {/* Current bear badge */}
                    {skin.isCurrent && (
                      <div className="absolute top-2 left-2 z-10">
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-500 text-white">
                          当前
                        </span>
                      </div>
                    )}

                    {/* Lock overlay */}
                    {skin.isLocked && (
                      <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] z-10 flex flex-col items-center justify-center rounded-2xl">
                        <Lock className="w-8 h-8 text-white/80 mb-2" />
                        <p className="text-white/90 text-[10px] font-bold px-3 text-center leading-tight">
                          {RARITY_UNLOCK_REQUIREMENTS[skin.rarity].description}
                        </p>
                      </div>
                    )}

                    <motion.img
                      src={skin.image}
                      alt={skin.name}
                      className={`w-24 h-24 mx-auto mb-3 object-contain ${skin.isLocked ? "grayscale" : ""}`}
                      animate={isSelected ? { y: [0, -8, 0] } : {}}
                      transition={{ duration: 2, repeat: Infinity }}
                    />

                    {/* Rarity stars */}
                    <div className="flex justify-center gap-0.5 mb-1">
                      {Array.from({ length: rConfig.stars }).map((_, i) => (
                        <Star key={i} className="w-2.5 h-2.5 fill-current" style={{ color: rConfig.color }} />
                      ))}
                    </div>

                    <h3 className="font-bold text-sm" style={{ color: "oklch(0.30 0.06 55)" }}>{skin.name}</h3>
                    <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2">{skin.description}</p>
                    <span
                      className="inline-block mt-2 px-2 py-0.5 rounded-full text-[9px] font-bold"
                      style={{ background: skin.themeColor + "12", color: skin.themeColor }}
                    >
                      {skin.personality}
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
                  const unlocked = checkUnlockStatus(r, bear.tier, bear.experience).unlocked;
                  return (
                    <div key={r} className={`flex items-center gap-2 text-[10px] ${unlocked ? "" : "opacity-50"}`}>
                      <span className="px-1.5 py-0.5 rounded-full text-white font-bold" style={{ background: rc.color, fontSize: "9px" }}>
                        {rc.label}
                      </span>
                      <span className="text-muted-foreground">
                        {unlocked ? "✓ 已解锁" : req.description}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {step === "naming" && selectedSkin && (
          <motion.div
            key="naming"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-md mx-auto"
          >
            <h2 className="text-xl font-bold text-center mb-6" style={{ color: "oklch(0.30 0.06 55)" }}>
              给新小熊取个名字
            </h2>
            <div className="text-center">
              <motion.img
                src={selectedSkin.image}
                alt={selectedSkin.name}
                className="w-32 h-32 mx-auto mb-4 object-contain"
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <p className="text-sm text-muted-foreground mb-4">
                你选择了 <strong style={{ color: selectedSkin.themeColor }}>{selectedSkin.name}</strong>
                {" "}— {selectedSkin.skill}
              </p>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="输入新小熊的名字..."
                className="w-full px-5 py-3 rounded-2xl text-center text-lg font-bold border-2 focus:outline-none transition-all"
                style={{
                  borderColor: newName ? "oklch(0.52 0.09 55)" : "oklch(0.52 0.09 55 / 0.2)",
                  background: "oklch(0.52 0.09 55 / 0.04)",
                }}
                maxLength={10}
              />
              <p className="text-xs text-muted-foreground mt-2">{newName.length}/10 个字符</p>
            </div>

            <div className="flex justify-between items-center mt-8">
              <button
                onClick={() => setStep("browse")}
                className="px-5 py-2.5 rounded-full text-sm font-bold text-muted-foreground hover:text-foreground transition"
              >
                返回选择
              </button>
              <Button
                disabled={!newName.trim() || exchangeMutation.isPending}
                className="font-bold rounded-xl px-6"
                style={{ background: selectedSkin.themeColor }}
                onClick={handleConfirmExchange}
              >
                {exchangeMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <ArrowLeftRight className="w-4 h-4 mr-2" />
                )}
                确认兑换
              </Button>
            </div>
          </motion.div>
        )}
      </div>

      {/* Confirm Dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              确认兑换
            </DialogTitle>
            <DialogDescription>
              兑换后，你的 <strong>{bear.bearName}</strong>（{currentSkin?.name}）将被替换为{" "}
              <strong>{newName}</strong>（{selectedSkin?.name}）。
              段位（{tier.rank}）和经验值（{bear.experience} EXP）将保留。
              此操作不可撤销。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              取消
            </Button>
            <Button
              onClick={handleFinalExchange}
              disabled={exchangeMutation.isPending}
              style={{ background: selectedSkin?.themeColor || "oklch(0.52 0.09 55)" }}
            >
              {exchangeMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              确认兑换
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
